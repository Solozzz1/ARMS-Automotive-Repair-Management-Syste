import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginArms } from '../arms/authApi'
import { LOGIN_API_UNREACHABLE_HINT } from '../arms/apiErrors'
import { ApiStatusBanner } from '../arms/components/ApiStatusBanner'
import { ARMS_TOKEN_KEY } from '../arms/constants'
import { decodeJwtSession } from '../arms/armsSession'
import { showArmsDevAuthNotes } from '../arms/devUi'
import { useApiHealth } from '../arms/useApiHealth'
import { Field } from '../arms/ui/Field'
import { InlineAlert } from '../arms/ui/InlineAlert'
import { formatZodError } from '../arms/validation/helpers'
import { loginCredentialsSchema } from '../arms/validation/authForms'

export default function LoginPage() {
  const navigate = useNavigate()
  const { apiHealth, base } = useApiHealth()
  const [loginId, setLoginId] = useState(import.meta.env.VITE_ARMS_LOGIN_ID ?? '')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const apiDown = apiHealth === 'error'
  const apiChecking = apiHealth === 'loading'

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    const parsed = loginCredentialsSchema.safeParse({ loginId, password })
    if (!parsed.success) {
      setErr(formatZodError(parsed.error))
      return
    }
    setBusy(true)
    try {
      const data = await loginArms(parsed.data.loginId, parsed.data.password)
      const nextToken = data.access_token.trim()
      if (!decodeJwtSession(nextToken)) {
        throw new Error('Login token was invalid or expired. Please try again.')
      }
      sessionStorage.setItem(ARMS_TOKEN_KEY, nextToken)
      navigate('/dashboard', { replace: true })
    } catch (e2) {
      const msg =
        e2 instanceof Error && e2.message.trim()
          ? e2.message.trim()
          : 'Sign-in failed. Please try again.'
      setErr(msg)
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
        <ApiStatusBanner apiHealth={apiHealth} base={base} />
        {apiDown ? (
          <InlineAlert kind="error">{LOGIN_API_UNREACHABLE_HINT}</InlineAlert>
        ) : null}
        {showArmsDevAuthNotes() ? (
          <details className="auth-dev-details">
            <summary>Local development connection (optional)</summary>
            <p className="hint">
              Authenticates against <code>POST /api/v1/auth/login</code>. For local API-key
              development only, set <code>VITE_ARMS_USE_LEGACY_API_KEY_HEADERS=true</code> and{' '}
              <code>VITE_ARMS_API_KEY</code>, then open the dashboard directly (not recommended for
              production). If you see a network error, confirm the backend is running and{' '}
              <code>VITE_API_BASE_URL</code> or <code>VITE_DEV_PROXY_TARGET</code> matches the active API
              port.
            </p>
          </details>
        ) : null}
        <form onSubmit={(e) => void onSubmit(e)}>
          <fieldset>
            <legend>Account</legend>
            <div className="grid">
              <Field id="arms-login-id" label="Login id">
                <input
                  id="arms-login-id"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  autoComplete="username"
                  aria-invalid={Boolean(err)}
                  required
                />
              </Field>
              <Field id="arms-login-password" label="Password">
                <input
                  id="arms-login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  aria-invalid={Boolean(err)}
                  required
                />
              </Field>
            </div>
            <div className="actions">
              <button type="submit" disabled={busy || apiDown || apiChecking}>
                {busy ? 'Signing in…' : apiChecking ? 'Checking API…' : 'Sign in'}
              </button>
            </div>
            <p className="hint">
              <Link to="/forgot-password">Forgot password?</Link>
            </p>
          </fieldset>
        </form>
        {err ? <InlineAlert kind="error">{err}</InlineAlert> : null}
        <p className="hint">
          <Link to="/">← Back to home</Link>
        </p>
      </section>
    </main>
  )
}
