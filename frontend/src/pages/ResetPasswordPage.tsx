import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { completePasswordResetWithToken } from '../arms/authApi'
import { Field } from '../arms/ui/Field'
import { InlineAlert } from '../arms/ui/InlineAlert'
import { formatZodError } from '../arms/validation/helpers'
import { resetPasswordFormSchema } from '../arms/validation/authForms'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = useMemo(() => (searchParams.get('token') ?? '').trim(), [searchParams])
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    setMsg(null)
    if (!token) {
      setErr('This link is missing a token. Open the full link from your email.')
      return
    }
    const parsed = resetPasswordFormSchema.safeParse({
      token,
      newPassword: password,
      confirmPassword: confirm,
    })
    if (!parsed.success) {
      setErr(formatZodError(parsed.error))
      return
    }
    setBusy(true)
    try {
      await completePasswordResetWithToken(parsed.data.token, parsed.data.newPassword)
      setMsg('Your password was updated. You can sign in with the new password.')
      setPassword('')
      setConfirm('')
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Reset failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="arms-shell">
      <header className="hero">
        <div className="hero-overlay">
          <img className="hero-logo" src="/logo01.png" alt="Croco Motors logo" />
          <p className="hero-kicker">Staff access</p>
          <h1>Choose a new password</h1>
          <p className="subtitle">Use a strong password you have not used elsewhere for this system.</p>
        </div>
      </header>

      <section className="intake" aria-label="Reset password form">
        <h2>New credentials</h2>
        {!token ? (
          <InlineAlert kind="error">
            No reset token in the URL. Request a new link from the forgot-password page or your administrator.
          </InlineAlert>
        ) : null}
        <form onSubmit={(e) => void onSubmit(e)}>
          <fieldset>
            <legend>Password</legend>
            <div className="grid">
              <Field id="arms-reset-pw" label="New password (min 8 characters)">
              <input
                id="arms-reset-pw"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(err)}
                required
                minLength={8}
              />
            </Field>
            <Field id="arms-reset-pw2" label="Confirm new password">
              <input
                id="arms-reset-pw2"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(err)}
                required
                minLength={8}
              />
            </Field>
            </div>
            <div className="actions">
              <button type="submit" disabled={busy || !token}>
                {busy ? 'Saving…' : 'Update password'}
              </button>
            </div>
          </fieldset>
        </form>
        {msg ? <InlineAlert kind="success">{msg}</InlineAlert> : null}
        {err ? <InlineAlert kind="error">{err}</InlineAlert> : null}
        <p className="hint">
          <Link to="/login">← Sign in</Link>
          {' · '}
          <Link to="/forgot-password">Forgot password</Link>
        </p>
      </section>
    </main>
  )
}
