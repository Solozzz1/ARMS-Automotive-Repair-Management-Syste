/** Session storage key for JWT from POST /api/v1/auth/login */
export const ARMS_TOKEN_KEY = 'arms_access_token'

/**
 * - Production / preview: set `VITE_API_BASE_URL` to the public API origin (no trailing slash).
 * - Local dev: leave `VITE_API_BASE_URL` unset or empty to use same-origin `/api/...` (Vite proxies to the backend).
 */
export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL
  if (raw !== undefined && String(raw).trim() !== '') {
    return String(raw).trim().replace(/\/$/, '')
  }
  if (import.meta.env.DEV) {
    return ''
  }
  return 'http://localhost:3000'
}
