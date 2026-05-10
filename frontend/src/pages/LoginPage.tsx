import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginArms } from '../arms/authApi'
import { ARMS_TOKEN_KEY } from '../arms/constants'
import { decodeJwtSession } from '../arms/armsSession'

export default function LoginPage() {
  const navigate = useNavigate()
  const [loginId, setLoginId] = useState(import.meta.env.VITE_ARMS_LOGIN_ID ?? '')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    setBusy(true)
    try {
      const data = await loginArms(loginId.trim(), password)
      const nextToken = data.access_token.trim()
      if (!decodeJwtSession(nextToken)) {
        throw new Error('Login token was invalid or expired. Please try again.')
      }
      sessionStorage.setItem(ARMS_TOKEN_KEY, nextToken)
      navigate('/dashboard', { replace: true })
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Login failed')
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
          <h1>Sign in to ARMS</h1>
          <p className="subtitle">
            Use your assigned login id and password. After sign-in you will be taken to the dashboard
            for your role, where you can change your password from the authentication panel.
          </p>
        </div>
      </header>

      <section className="intake" aria-label="Login form">
        <h2>Credentials</h2>
        <p className="hint">
          Authenticates against <code>POST /api/v1/auth/login</code>. For local API-key development
          only, set <code>VITE_ARMS_USE_LEGACY_API_KEY_HEADERS=true</code> and{' '}
          <code>VITE_ARMS_API_KEY</code>, then open the dashboard directly (not recommended for
          production). If you see a network error, confirm backend is running and{' '}
          <code>VITE_API_BASE_URL</code> or <code>VITE_DEV_PROXY_TARGET</code> matches the active API
          port.
        </p>
        <form onSubmit={(e) => void onSubmit(e)}>
          <fieldset>
            <legend>Account</legend>
            <div className="grid">
              <label>
                Login id
                <input
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  autoComplete="username"
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>
            </div>
            <div className="actions">
              <button type="submit" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </div>
            <p className="hint">
              <Link to="/forgot-password">Forgot password?</Link>
            </p>
          </fieldset>
        </form>
        {err && (
          <p className="msg error" role="alert">
            {err}
          </p>
        )}
        <p className="hint">
          <Link to="/">← Back to home</Link>
        </p>
      </section>
    </main>
  )
}
