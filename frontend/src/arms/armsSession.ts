import { ARMS_TOKEN_KEY } from './constants'

export function readInitialAccessToken(): string {
  const stored = sessionStorage.getItem(ARMS_TOKEN_KEY) ?? ''
  const envTok = import.meta.env.VITE_ARMS_ACCESS_TOKEN ?? ''
  return stored || envTok
}

export function decodeJwtSession(
  token: string,
): { userId: string; role: string; branchId: string } | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const json = JSON.parse(atob(b64)) as {
      sub?: string
      role?: string
      bid?: string
      exp?: number
    }
    if (!json.sub || !json.role || json.bid === undefined) return null
    if (typeof json.exp === 'number') {
      const nowEpoch = Math.floor(Date.now() / 1000)
      if (json.exp <= nowEpoch) return null
    }
    return { userId: json.sub, role: json.role, branchId: String(json.bid) }
  } catch {
    return null
  }
}

export function resolvePreferredBranchId(
  sessionBranchId: string | undefined,
  accessToken: string,
): string {
  const s = sessionBranchId?.trim()
  if (s) return s
  const legacy = import.meta.env.VITE_ARMS_USE_LEGACY_API_KEY_HEADERS === 'true'
  const key = (import.meta.env.VITE_ARMS_API_KEY ?? '').trim()
  if (legacy && key && !accessToken.trim()) {
    return (import.meta.env.VITE_ARMS_BRANCH_ID ?? '1').trim()
  }
  return '1'
}
