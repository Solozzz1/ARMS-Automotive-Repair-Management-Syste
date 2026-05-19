import { useCallback, useEffect, useRef, useState } from 'react'
import { armsFetch } from '../../logging/armsFetch'
import { errorMessageFromApiResponseBody } from '../apiErrors'
import { showArmsDevAuthNotes } from '../devUi'
import { ARMS_ROLE_VALUES, type ArmsRole } from '../rbac'
import type { ArmsAppViewModel } from '../useArmsApp'
import { formatZodError } from '../validation/helpers'
import {
  createArmsUserBodySchema,
  patchPasswordResetEmailSchema,
  staffUsersBranchFilterSchema,
} from '../validation/staffUsers'
import { Field } from '../ui/Field'
import { InlineAlert } from '../ui/InlineAlert'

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
  const [roleEdits, setRoleEdits] = useState<Record<number, ArmsRole>>({})
  const [branchEdits, setBranchEdits] = useState<Record<number, string>>({})

  const load = useCallback(async () => {
    setErr(null)
    setBusy(true)
    try {
      const branchOk = staffUsersBranchFilterSchema.safeParse(branchFilterRef.current)
      if (!branchOk.success) {
        setErr(formatZodError(branchOk.error))
        return
      }
      const f = branchOk.data
      const q = f === '' ? '' : `?branchId=${encodeURIComponent(f)}`
      const res = await armsFetch(`${vm.base}/api/v1/auth-access/admin/users${q}`, {
        headers: vm.authHeaders,
      })
      if (!res.ok) {
        setErr(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
        return
      }
      const body = (await res.json()) as ArmsUserRow[]
      const rows = Array.isArray(body) ? body : []
      const emailMap: Record<number, string> = {}
      const roles: Record<number, ArmsRole> = {}
      const branches: Record<number, string> = {}
      for (const u of rows) {
        emailMap[u.id] = u.passwordResetEmail ?? ''
        if (ARMS_ROLE_VALUES.includes(u.role as ArmsRole)) {
          roles[u.id] = u.role as ArmsRole
        }
        branches[u.id] = String(u.branchId)
      }
      setUsers(rows)
      setEmailEdits(emailMap)
      setRoleEdits(roles)
      setBranchEdits(branches)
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
    const recovery = newPasswordResetEmail.trim()
    const candidate = {
      loginId: newLoginId.trim(),
      password: newPassword,
      role: newRole,
      branchId: Number.parseInt(newBranchId, 10),
      active: true as const,
      ...(recovery !== '' ? { passwordResetEmail: recovery } : {}),
    }
    const parsed = createArmsUserBodySchema.safeParse(candidate)
    if (!parsed.success) {
      setErr(formatZodError(parsed.error))
      return
    }
    setBusy(true)
    try {
      const res = await armsFetch(`${vm.base}/api/v1/auth-access/admin/users`, {
        method: 'POST',
        headers: vm.authHeaders,
        body: JSON.stringify(parsed.data),
      })
      if (!res.ok) {
        setErr(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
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
        setErr(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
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
        setErr(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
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
    const parsed = patchPasswordResetEmailSchema.safeParse({
      passwordResetEmail: raw === '' ? null : raw,
    })
    if (!parsed.success) {
      setErr(formatZodError(parsed.error))
      return
    }
    setBusy(true)
    try {
      const res = await armsFetch(`${vm.base}/api/v1/auth-access/admin/users/${id}`, {
        method: 'PATCH',
        headers: vm.authHeaders,
        body: JSON.stringify(parsed.data),
      })
      if (!res.ok) {
        setErr(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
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
        setErr(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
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
        setErr(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
        return
      }
      setMsg(`Temporary password set for ${loginId}`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Request failed')
    } finally {
      setBusy(false)
    }
  }

  const devNotes = showArmsDevAuthNotes()

  return (
    <section className="intake dashboard-panel">
      <h2>Staff accounts</h2>
      <p className="hint">
        Branch administrators manage users in their home branch; system supervisors have organization-wide visibility.
        Add a recovery email so people can use Forgot password, or send a reset from here. Email delivery depends on
        server mail configuration.
      </p>
      {devNotes && (
        <details className="auth-dev-details">
          <summary>Developer notes</summary>
          <p className="hint">
            Outbound mail uses SMTP-related variables in backend <code>.env</code>. The last active{' '}
            <code>system_supervisor</code> account cannot be deleted.
          </p>
        </details>
      )}

      <fieldset>
        <legend>Directory</legend>
        <Field id="arms-staff-branch-filter" label="Filter by branch">
          <select
            id="arms-staff-branch-filter"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            aria-invalid={Boolean(err)}
          >
            <option value="">All branches</option>
            {vm.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>
        </Field>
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
                  <td>
                    {canWrite ? (
                      <select
                        value={roleEdits[u.id] ?? u.role}
                        onChange={(e) =>
                          setRoleEdits((prev) => ({
                            ...prev,
                            [u.id]: e.target.value as ArmsRole,
                          }))
                        }
                      >
                        {ARMS_ROLE_VALUES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      u.role
                    )}
                  </td>
                  <td>
                    {canWrite ? (
                      <select
                        value={branchEdits[u.id] ?? String(u.branchId)}
                        onChange={(e) =>
                          setBranchEdits((prev) => ({ ...prev, [u.id]: e.target.value }))
                        }
                      >
                        {vm.branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.code}
                          </option>
                        ))}
                      </select>
                    ) : (
                      u.branchId
                    )}
                  </td>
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
                        Save email
                      </button>
                    </td>
                  ) : null}
                  {canWrite ? (
                    <td>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void patchUser(u.id, {
                            role: roleEdits[u.id] ?? u.role,
                            branchId: Number.parseInt(branchEdits[u.id] ?? String(u.branchId), 10),
                          })
                        }
                      >
                        Save role/branch
                      </button>
                      <br />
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
          <div className="grid">
            <Field id="arms-staff-new-login" label="Login id">
              <input
                id="arms-staff-new-login"
                value={newLoginId}
                onChange={(e) => setNewLoginId(e.target.value)}
                autoComplete="off"
                aria-invalid={Boolean(err)}
              />
            </Field>
            <Field id="arms-staff-new-pw" label="Initial password (min 8 chars)">
              <input
                id="arms-staff-new-pw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(err)}
              />
            </Field>
            <Field id="arms-staff-recovery" label="Recovery email (optional)">
              <input
                id="arms-staff-recovery"
                type="email"
                value={newPasswordResetEmail}
                onChange={(e) => setNewPasswordResetEmail(e.target.value)}
                autoComplete="off"
                placeholder="For forgot-password / reset links"
                aria-invalid={Boolean(err)}
              />
            </Field>
            <Field id="arms-staff-role" label="Role">
              <select
                id="arms-staff-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as ArmsRole)}
                aria-invalid={Boolean(err)}
              >
                {ARMS_ROLE_VALUES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="arms-staff-branch-id" label="Home branch">
              <select
                id="arms-staff-branch-id"
                value={newBranchId}
                onChange={(e) => setNewBranchId(e.target.value)}
                aria-invalid={Boolean(err)}
              >
                {vm.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="actions">
            <button type="button" disabled={busy} onClick={() => void createUser()}>
              Create user
            </button>
          </div>
        </fieldset>
      ) : (
        <p className="hint">
          You can browse the directory but cannot change accounts with your current role. Ask a branch or system
          administrator if you need edit access.
        </p>
      )}

      {err ? <InlineAlert kind="error">{err}</InlineAlert> : null}
      {msg ? <InlineAlert kind="success">{msg}</InlineAlert> : null}
    </section>
  )
}
