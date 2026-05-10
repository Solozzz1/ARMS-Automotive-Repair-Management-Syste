import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { requestPasswordReset } from '../arms/authApi'

export default function ForgotPasswordPage() {
  const [loginId, setLoginId] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    setMsg(null)
    setBusy(true)
    try {
      const { message } = await requestPasswordReset(loginId)
      setMsg(message)
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Request failed')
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
          <h1>Reset your password</h1>
          <p className="subtitle">
            Enter your login id. If your account has a recovery email and outbound mail is configured, you will
            receive a link to choose a new password. Otherwise contact an administrator.
          </p>
        </div>
      </header>

      <section className="intake" aria-label="Forgot password form">
        <h2>Request link</h2>
        <form onSubmit={(e) => void onSubmit(e)}>
          <fieldset>
            <legend>Account</legend>
            <label className="field">
              Login id
              <input
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                autoComplete="username"
                required
              />
            </label>
            <div className="actions">
              <button type="submit" disabled={busy}>
                {busy ? 'Sending…' : 'Send reset link'}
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
          <Link to="/login">← Back to sign in</Link>
          {' · '}
          <Link to="/">Home</Link>
        </p>
      </section>
    </main>
  )
}
