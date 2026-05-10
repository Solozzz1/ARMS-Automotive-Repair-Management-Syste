import { useState } from 'react'
import { changeOwnPassword } from '../authApi'
import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

export function AuthSessionBar({ vm }: Props) {
  const signedIn = Boolean(vm.accessToken.trim())
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwdBusy, setPwdBusy] = useState(false)
  const [pwdErr, setPwdErr] = useState<string | null>(null)
  const [pwdMsg, setPwdMsg] = useState<string | null>(null)

  async function submitChangePassword() {
    setPwdErr(null)
    setPwdMsg(null)
    if (newPw.length < 8) {
      setPwdErr('New password must be at least 8 characters.')
      return
    }
    if (newPw !== confirmPw) {
      setPwdErr('New password and confirmation do not match.')
      return
    }
    setPwdBusy(true)
    try {
      await changeOwnPassword(vm.authHeaders, currentPw, newPw)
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

  return (
    <section className="intake" aria-label="Authentication">
      <h2>Sign in</h2>
      <p className="hint">
        JWT session from sign-in is preferred. Legacy API key + RBAC headers apply only when{' '}
        <code>VITE_ARMS_USE_LEGACY_API_KEY_HEADERS=true</code>, <code>VITE_ARMS_API_KEY</code> is set,
        and no bearer token is active. For local API routing, use <code>VITE_API_BASE_URL</code> or
        Vite proxy target <code>VITE_DEV_PROXY_TARGET</code>.
      </p>
      {signedIn && vm.sessionUser && (
        <p className="hint">
          Signed in as <strong>{vm.sessionUser.userId}</strong> ({vm.sessionUser.role}, branch{' '}
          {vm.sessionUser.branchId}).
        </p>
      )}
      {!signedIn && (
        <fieldset>
          <legend>Credentials</legend>
          <div className="grid">
            <label>
              Login id
              <input
                value={vm.loginIdInput}
                onChange={(e) => vm.setLoginIdInput(e.target.value)}
                autoComplete="username"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={vm.loginPasswordInput}
                onChange={(e) => vm.setLoginPasswordInput(e.target.value)}
                autoComplete="current-password"
              />
            </label>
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
      {signedIn && (
        <>
          <fieldset>
            <legend>Change password (self-service)</legend>
            <p className="hint">
              For any staff role: enter your current password and a new one (min 8 characters). This does not
              sign you out.
            </p>
            <div className="grid">
              <label>
                Current password
                <input
                  type="password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  autoComplete="current-password"
                />
              </label>
              <label>
                New password
                <input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  autoComplete="new-password"
                />
              </label>
              <label>
                Confirm new password
                <input
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  autoComplete="new-password"
                />
              </label>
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
      {pwdErr && (
        <p className="msg error" role="alert">
          {pwdErr}
        </p>
      )}
      {pwdMsg && <p className="msg">{pwdMsg}</p>}
      {vm.authErr && (
        <p className="msg error" role="alert">
          {vm.authErr}
        </p>
      )}
    </section>
  )
}
