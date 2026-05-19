import { ARMS_TOKEN_KEY } from '../arms/constants'
import { isArmsRole } from '../arms/rbac'
import { decodeJwtSession } from '../arms/armsSession'

export function hasDashboardCredential(): boolean {
  const envTok = (import.meta.env.VITE_ARMS_ACCESS_TOKEN ?? '').trim()
  if (envTok) {
    const jwt = decodeJwtSession(envTok)
    if (jwt && isArmsRole(jwt.role)) return true
  }
  if (typeof sessionStorage !== 'undefined') {
    const storedToken = sessionStorage.getItem(ARMS_TOKEN_KEY)?.trim() ?? ''
    if (storedToken) {
      const jwt = decodeJwtSession(storedToken)
      if (jwt && isArmsRole(jwt.role)) return true
      sessionStorage.removeItem(ARMS_TOKEN_KEY)
    }
  }
  const legacy = import.meta.env.VITE_ARMS_USE_LEGACY_API_KEY_HEADERS === 'true'
  const key = (import.meta.env.VITE_ARMS_API_KEY ?? '').trim()
  const role = import.meta.env.VITE_ARMS_ROLE ?? ''
  return legacy && Boolean(key) && isArmsRole(role)
}
