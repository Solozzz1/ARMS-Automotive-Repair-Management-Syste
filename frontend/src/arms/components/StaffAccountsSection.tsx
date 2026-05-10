import { useCallback, useEffect, useRef, useState } from 'react'
import { armsFetch } from '../../logging/armsFetch'
import { ARMS_ROLE_VALUES, type ArmsRole } from '../rbac'
import type { ArmsAppViewModel } from '../useArmsApp'

type ArmsUserRow = {
  id: number
  loginId: string
  role: string
  branchId: number
  active: boolean
  passwordResetEmail?: string | null
  createdAt?: string
}

type Props = {
  vm: ArmsAppViewModel
  canWrite: boolean
}

export function StaffAccountsSection({ vm, canWrite }: Props) {
  const [users, setUsers] = useState<ArmsUserRow[]>([])
  const [branchFilter, setBranchFilter] = useState('')
  const branchFilterRef = useRef(branchFilter)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const [newLoginId, setNewLoginId] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newPasswordResetEmail, setNewPasswordResetEmail] = useState('')
  const [newRole, setNewRole] = useState<ArmsRole>('service_advisor')
  const [newBranchId, setNewBranchId] = useState('1')
  const [emailEdits, setEmailEdits] = useState<Record<number, string>>({})

  const load = useCallback(async () => {
    setErr(null)
    setBusy(true)
    try {
      const f = branchFilterRef.current.trim()
      const q = f === '' ? '' : `?branchId=${encodeURIComponent(f)}`
      const res = await armsFetch(`${vm.base}/api/v1/auth-access/admin/users${q}`, {
        headers: vm.authHeaders,
      })
      if (!res.ok) {
        setErr(`${res.status} ${await res.text()}`)
        return
      }
      const body = (await res.json()) as ArmsUserRow[]
      setUsers(Array.isArray(body) ? body : [])
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Load failed')
    } finally {
      setBusy(false)
    }
  }, [vm.authHeaders, vm.base])

  useEffect(() => {
    branchFilterRef.current = branchFilter
  }, [branchFilter])

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load()
    }, 0)
    return () => window.clearTimeout(id)
  }, [load])

  useEffect(() => {
    const m: Record<number, string> = {}
    for (const u of users) {
      m[u.id] = u.passwordResetEmail ?? ''
    }
    setEmailEdits(m)
  }, [users])

  const createUser = async () => {
    setErr(null)
    setMsg(null)
    if (!canWrite) return
    const branchId = Number.parseInt(newBranchId, 10)
    if (!Number.isFinite(branchId) || branchId < 1) {
      setErr('Branch id must be a positive integer.')
      return
    }
    setBusy(true)
    try {
      const body: Record<string, unknown> = {
        loginId: newLoginId.trim(),
        password: newPassword,
        role: newRole,
        branchId,
        active: true,
      }
      const recovery = newPasswordResetEmail.trim()
      if (recovery !== '') {
        body.passwordResetEmail = recovery
      }
      const res = await armsFetch(`${vm.base}/api/v1/auth-access/admin/users`, {
        method: 'POST',
        headers: vm.authHeaders,
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        setErr(`${res.status} ${await res.text()}`)
        return
      }
      setMsg(`Created ${newLoginId.trim()}`)
      setNewLoginId('')
      setNewPassword('')
      setNewPasswordResetEmail('')
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  const patchUser = async (id: number, body: Record<string, unknown>) => {
    setErr(null)
    setMsg(null)
    if (!canWrite) return
    setBusy(true)
    try {
      const res = await armsFetch(`${vm.base}/api/v1/auth-access/admin/users/${id}`, {
        method: 'PATCH',
        headers: vm.authHeaders,
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        setErr(`${res.status} ${await res.text()}`)
        return
      }
      setMsg('Updated user')
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  const deleteUser = async (id: number, loginId: string) => {
    setErr(null)
    setMsg(null)
    if (!canWrite) return
    if (!window.confirm(`Permanently delete staff login "${loginId}"? This cannot be undone.`)) {
      return
    }
    setBusy(true)
    try {
      const res = await armsFetch(`${vm.base}/api/v1/auth-access/admin/users/${id}`, {
        method: 'DELETE',
        headers: vm.authHeaders,
      })
      if (!res.ok) {
        setErr(`${res.status} ${await res.text()}`)
        return
      }
      setMsg(`Deleted ${loginId}`)
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed')
    } finally {
      setBusy(false)
    }
  }

  const saveRecoveryEmail = async (id: number) => {
    setErr(null)
    setMsg(null)
    if (!canWrite) return
    const raw = emailEdits[id]?.trim() ?? ''
    setBusy(true)
    try {
      const res = await armsFetch(`${vm.base}/api/v1/auth-access/admin/users/${id}`, {
        method: 'PATCH',
        headers: vm.authHeaders,
        body: JSON.stringify({ passwordResetEmail: raw === '' ? null : raw }),
      })
      if (!res.ok) {
        setErr(`${res.status} ${await res.text()}`)
        return
      }
      setMsg('Recovery email updated')
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  const sendPasswordResetEmail = async (id: number) => {
    setErr(null)
    setMsg(null)
    if (!canWrite) return
    setBusy(true)
    try {
      const res = await armsFetch(
        `${vm.base}/api/v1/auth-access/admin/users/${id}/send-password-reset`,
        { method: 'POST', headers: vm.authHeaders },
      )
      if (!res.ok) {
        setErr(`${res.status} ${await res.text()}`)
        return
      }
      setMsg('Password reset email queued (if SMTP is configured).')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Request failed')
    } finally {
      setBusy(false)
    }
  }

  const setTempPassword = async (id: number, loginId: string) => {
    setErr(null)
    setMsg(null)
    if (!canWrite) return
    if (
      !window.confirm(
        `Set temporary password for "${loginId}" using the server default (see ARMS_DEFAULT_TEMP_PASSWORD in .env)?`,
      )
    ) {
      return
    }
    setBusy(true)
    try {
      const res = await armsFetch(
        `${vm.base}/api/v1/auth-access/admin/users/${id}/set-temp-password`,
        {
          method: 'POST',
          headers: vm.authHeaders,
          body: JSON.stringify({}),
        },
      )
      if (!res.ok) {
        setErr(`${res.status} ${await res.text()}`)
        return
      }
      setMsg(`Temporary password set for ${loginId}`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Request failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="intake">
      <h2>Staff accounts</h2>
      <p className="hint">
        Branch admins only see and manage staff in their home branch; system supervisors are org-wide. Set a
        recovery email so users can use 'Forgot password' on the login page, or use 'Send reset email' / 'Set temp
        password' here. Outbound mail requires SMTP variables in backend <code>.env</code>. The last active{' '}
        <code>system_supervisor</code> cannot be deleted.
      </p>

      <fieldset>
        <legend>Directory</legend>
        <label className="field">
          Filter by branch id
          <input
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            inputMode="numeric"
            placeholder="Optional; refresh applies. Supervisors: empty = all branches."
          />
        </label>
        <div className="actions">
          <button type="button" disabled={busy} onClick={() => void load()}>
            Refresh list
          </button>
        </div>
        {users.length > 0 && (
          <table className="data-table">
            <thead>
              <tr>
                <th>Id</th>
                <th>Login</th>
                <th>Role</th>
                <th>Branch</th>
                <th>Active</th>
                {canWrite ? <th>Recovery email</th> : null}
                {canWrite ? <th>Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.loginId}</td>
                  <td>{u.role}</td>
                  <td>{u.branchId}</td>
                  <td>{u.active ? 'yes' : 'no'}</td>
                  {canWrite ? (
                    <td>
                      <input
                        className="field"
                        style={{ maxWidth: '11rem' }}
                        type="email"
                        autoComplete="off"
                        placeholder="—"
                        value={emailEdits[u.id] ?? ''}
                        onChange={(e) =>
                          setEmailEdits((prev) => ({ ...prev, [u.id]: e.target.value }))
                        }
                      />{' '}
                      <button type="button" disabled={busy} onClick={() => void saveRecoveryEmail(u.id)}>
                        Save
                      </button>
                    </td>
                  ) : null}
                  {canWrite ? (
                    <td>
                      {u.active ? (
                        <button type="button" disabled={busy} onClick={() => void patchUser(u.id, { active: false })}>
                          Deactivate
                        </button>
                      ) : (
                        <button type="button" disabled={busy} onClick={() => void patchUser(u.id, { active: true })}>
                          Reactivate
                        </button>
                      )}{' '}
                      <button type="button" disabled={busy} onClick={() => void deleteUser(u.id, u.loginId)}>
                        Delete
                      </button>
                      <br />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void sendPasswordResetEmail(u.id)}
                      >
                        Send reset email
                      </button>{' '}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void setTempPassword(u.id, u.loginId)}
                      >
                        Set temp password
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {users.length === 0 && !busy ? <p className="hint">No users in this view.</p> : null}
      </fieldset>

      {canWrite ? (
        <fieldset>
          <legend>Create staff login</legend>
          <label className="field">
            Login id
            <input value={newLoginId} onChange={(e) => setNewLoginId(e.target.value)} autoComplete="off" />
          </label>
          <label className="field">
            Initial password (min 8 chars)
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>
          <label className="field">
            Recovery email (optional)
            <input
              type="email"
              value={newPasswordResetEmail}
              onChange={(e) => setNewPasswordResetEmail(e.target.value)}
              autoComplete="off"
              placeholder="For forgot-password / reset links"
            />
          </label>
          <label className="field">
            Role
            <select value={newRole} onChange={(e) => setNewRole(e.target.value as ArmsRole)}>
              {ARMS_ROLE_VALUES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Branch id
            <input value={newBranchId} onChange={(e) => setNewBranchId(e.target.value)} inputMode="numeric" />
          </label>
          <div className="actions">
            <button type="button" disabled={busy} onClick={() => void createUser()}>
              Create user
            </button>
          </div>
        </fieldset>
      ) : (
        <p className="hint">You can view the directory but not modify accounts with the current role.</p>
      )}

      {err ? (
        <p className="msg error" role="alert">
          {err}
        </p>
      ) : null}
      {msg ? <p className="msg">{msg}</p> : null}
    </section>
  )
}
