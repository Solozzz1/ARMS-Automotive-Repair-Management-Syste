import { getApiBaseUrl } from './constants'

export type LoginResult = {
  access_token: string
  user: { userId: string; role: string; branchId: string }
}

export async function loginArms(
  loginId: string,
  password: string,
): Promise<LoginResult> {
  const base = getApiBaseUrl()
  const res = await fetch(`${base}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ loginId, password }),
  })
  if (!res.ok) {
    throw new Error((await res.text()) || String(res.status))
  }
  return res.json() as Promise<LoginResult>
}
