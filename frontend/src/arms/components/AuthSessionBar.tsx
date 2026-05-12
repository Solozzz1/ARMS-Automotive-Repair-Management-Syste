import { useState } from 'react'
import { changeOwnPassword } from '../authApi'
import { showArmsDevAuthNotes } from '../devUi'
import type { ArmsAppViewModel } from '../useArmsApp'
import { Field } from '../ui/Field'
import { InlineAlert } from '../ui/InlineAlert'
import { formatZodError } from '../validation/helpers'
import { changePasswordSchema } from '../validation/authForms'

type Props = { vm: ArmsAppViewModel }

function DevConnectionHint() {
  return (
    <p className="hint">
      JWT session from sign-in is preferred. Legacy API key + RBAC headers apply only when{' '}
      <code>VITE_ARMS_USE_LEGACY_API_KEY_HEADERS=true</code>, <code>VITE_ARMS_API_KEY</code> is set,
      and no bearer token is active. For local API routing, use <code>VITE_API_BASE_URL</code> or
      Vite proxy target <code>VITE_DEV_PROXY_TARGET</code>.
    </p>
  )
}

export function AuthSessionBar({ vm }: Props) {
  const jwtSignedIn = Boolean(vm.accessToken.trim())
  const legacyOnly = vm.canUseAuthenticatedApi && !jwtSignedIn
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwdBusy, setPwdBusy] = useState(false)
  const [pwdErr, setPwdErr] = useState<string | null>(null)
  const [pwdMsg, setPwdMsg] = useState<string | null>(null)

  async function submitChangePassword() {
    setPwdErr(null)
    setPwdMsg(null)
    const parsed = changePasswordSchema.safeParse({
      currentPassword: currentPw,
      newPassword: newPw,
      confirmNewPassword: confirmPw,
    })
    if (!parsed.success) {
      setPwdErr(formatZodError(parsed.error))
      return
    }
    setPwdBusy(true)
    try {
      await changeOwnPassword(vm.authHeaders, parsed.data.currentPassword, parsed.data.newPassword)
      setPwdMsg('Password updated. Existing sessions stay valid until tokens expire.')
      setCurrentPw('')
      setNewPw('')
      setConfirmPw('')
    } catch (e) {
      setPwdErr(e instanceof Error ? e.message : 'Password change failed')
    } finally {
      setPwdBusy(false)
    }
  }

  const heading = jwtSignedIn ? 'Your account' : legacyOnly ? 'Your connection' : 'Sign in'
  const showDevHint = showArmsDevAuthNotes()

  return (
    <section className="intake dashboard-panel" aria-label="Authentication">
      <h2>{heading}</h2>
      {legacyOnly && (
        <p className="hint">
          You are connected using API key authentication from the SPA environment. Sign in below for
          a password-based session (recommended).
        </p>
      )}
      {!jwtSignedIn && !legacyOnly && (
        <p className="hint">Sign in to use your account and unlock role-based features.</p>
      )}
      {showDevHint && !jwtSignedIn && !legacyOnly && <DevConnectionHint />}
      {jwtSignedIn && showDevHint && (
        <details className="auth-dev-details">
          <summary>Developer: connection and env notes</summary>
          <DevConnectionHint />
        </details>
      )}
      {jwtSignedIn && vm.sessionUser && (
        <p className="hint">
          Signed in as <strong>{vm.sessionUser.userId}</strong> ({vm.sessionUser.role}, branch{' '}
          {vm.sessionUser.branchId}).
        </p>
      )}
      {!jwtSignedIn && (
        <fieldset>
          <legend>Credentials</legend>
          <div className="grid">
            <Field id="arms-dash-login-id" label="Login id">
              <input
                id="arms-dash-login-id"
                value={vm.loginIdInput}
                onChange={(e) => vm.setLoginIdInput(e.target.value)}
                autoComplete="username"
                aria-invalid={Boolean(vm.authErr)}
              />
            </Field>
            <Field id="arms-dash-login-pw" label="Password">
              <input
                id="arms-dash-login-pw"
                type="password"
                value={vm.loginPasswordInput}
                onChange={(e) => vm.setLoginPasswordInput(e.target.value)}
                autoComplete="current-password"
                aria-invalid={Boolean(vm.authErr)}
              />
            </Field>
          </div>
          <div className="actions">
            <button
              type="button"
              disabled={vm.authBusy}
              onClick={() => void vm.loginWithPassword(vm.loginIdInput, vm.loginPasswordInput)}
            >
              {vm.authBusy ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        </fieldset>
      )}
      {legacyOnly && showDevHint && (
        <details className="auth-dev-details">
          <summary>Developer: API key / proxy configuration</summary>
          <DevConnectionHint />
        </details>
      )}
      {jwtSignedIn && (
        <>
          <fieldset>
            <legend>Change password (self-service)</legend>
            <p className="hint">
              Enter your current password and a new one (minimum 8 characters). You stay signed in
              after a successful change.
            </p>
            <div className="grid">
              <Field id="arms-dash-cur-pw" label="Current password">
                <input
                  id="arms-dash-cur-pw"
                  type="password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  autoComplete="current-password"
                  aria-invalid={Boolean(pwdErr)}
                />
              </Field>
              <Field id="arms-dash-new-pw" label="New password">
                <input
                  id="arms-dash-new-pw"
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  autoComplete="new-password"
                  aria-invalid={Boolean(pwdErr)}
                />
              </Field>
              <Field id="arms-dash-confirm-pw" label="Confirm new password">
                <input
                  id="arms-dash-confirm-pw"
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  autoComplete="new-password"
                  aria-invalid={Boolean(pwdErr)}
                />
              </Field>
            </div>
            <div className="actions">
              <button type="button" disabled={pwdBusy} onClick={() => void submitChangePassword()}>
                {pwdBusy ? 'Updating…' : 'Update password'}
              </button>
            </div>
          </fieldset>
          <div className="actions">
            <button type="button" onClick={() => vm.logout()}>
              Sign out
            </button>
          </div>
        </>
      )}
      {legacyOnly && (
        <div className="actions">
          <button type="button" onClick={() => vm.logout()}>
            Leave session
          </button>
        </div>
      )}
      {pwdErr ? <InlineAlert kind="error">{pwdErr}</InlineAlert> : null}
      {pwdMsg ? <InlineAlert kind="success">{pwdMsg}</InlineAlert> : null}
      {vm.authErr ? <InlineAlert kind="error">{vm.authErr}</InlineAlert> : null}
    </section>
  )
}
