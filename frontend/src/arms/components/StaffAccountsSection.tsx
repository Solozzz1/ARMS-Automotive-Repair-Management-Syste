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
  const [newRole, setNewRole] = useState<ArmsRole>('service_advisor')
  const [newBranchId, setNewBranchId] = useState('1')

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
      const res = await armsFetch(`${vm.base}/api/v1/auth-access/admin/users`, {
        method: 'POST',
        headers: vm.authHeaders,
        body: JSON.stringify({
          loginId: newLoginId.trim(),
          password: newPassword,
          role: newRole,
          branchId,
          active: true,
        }),
      })
      if (!res.ok) {
        setErr(`${res.status} ${await res.text()}`)
        return
      }
      setMsg(`Created ${newLoginId.trim()}`)
      setNewLoginId('')
      setNewPassword('')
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

  return (
    <section className="intake">
      <h2>Staff accounts</h2>
      <p className="hint">
        Branch admins only see and manage staff in their home branch; system supervisors are org-wide. Accounts are
        deactivated via <code>active</code>, not deleted. Branch must exist when creating a login.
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
                      {u.active ? (
                        <button type="button" disabled={busy} onClick={() => void patchUser(u.id, { active: false })}>
                          Deactivate
                        </button>
                      ) : (
                        <button type="button" disabled={busy} onClick={() => void patchUser(u.id, { active: true })}>
                          Reactivate
                        </button>
                      )}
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
