import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { completePasswordResetWithToken } from '../arms/authApi'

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
    if (password !== confirm) {
      setErr('New password and confirmation do not match.')
      return
    }
    if (password.length < 8) {
      setErr('Password must be at least 8 characters.')
      return
    }
    setBusy(true)
    try {
      await completePasswordResetWithToken(token, password)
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
          <p className="msg error" role="alert">
            No reset token in the URL. Request a new link from the forgot-password page or your administrator.
          </p>
        ) : null}
        <form onSubmit={(e) => void onSubmit(e)}>
          <fieldset>
            <legend>Password</legend>
            <label className="field">
              New password (min 8 characters)
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
                minLength={8}
              />
            </label>
            <label className="field">
              Confirm new password
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                required
                minLength={8}
              />
            </label>
            <div className="actions">
              <button type="submit" disabled={busy || !token}>
                {busy ? 'Saving…' : 'Update password'}
              </button>
            </div>
          </fieldset>
        </form>
        {msg ? (
          <p className="msg" role="status">
            {msg}
          </p>
        ) : null}
        {err ? (
          <p className="msg error" role="alert">
            {err}
          </p>
        ) : null}
        <p className="hint">
          <Link to="/login">← Sign in</Link>
          {' · '}
          <Link to="/forgot-password">Forgot password</Link>
        </p>
      </section>
    </main>
  )
}
