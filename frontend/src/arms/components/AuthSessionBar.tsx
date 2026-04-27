import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

export function AuthSessionBar({ vm }: Props) {
  const signedIn = Boolean(vm.accessToken.trim())

  return (
    <section className="intake" aria-label="Authentication">
      <h2>Sign in</h2>
      <p className="hint">
        JWT session from sign-in is preferred. Legacy API key + RBAC headers apply only when{' '}
        <code>VITE_ARMS_USE_LEGACY_API_KEY_HEADERS=true</code>, <code>VITE_ARMS_API_KEY</code> is set,
        and no bearer token is active.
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
        <div className="actions">
          <button type="button" onClick={() => vm.logout()}>
            Sign out
          </button>
        </div>
      )}
      {vm.authErr && (
        <p className="msg error" role="alert">
          {vm.authErr}
        </p>
      )}
    </section>
  )
}
