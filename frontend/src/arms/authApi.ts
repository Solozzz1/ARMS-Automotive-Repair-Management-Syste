import {
  describeNetworkOrProxyFailure,
  errorMessageFromHttpFailure,
} from './apiErrors'
import { getApiBaseUrl } from './constants'
import { armsFetch } from '../logging/armsFetch'

async function postJson<TResponse>(
  path: string,
  body: unknown,
  headers: Record<string, string> = { 'Content-Type': 'application/json' },
): Promise<TResponse> {
  const base = getApiBaseUrl()
  const payload = JSON.stringify(body)
  try {
    const res = await armsFetch(`${base}${path}`, {
      method: 'POST',
      headers,
      body: payload,
    })
    if (!res.ok) {
      const body = await res.text()
      throw new Error(errorMessageFromHttpFailure(res.status, body))
    }
    return res.json() as Promise<TResponse>
  } catch (err) {
    const net = describeNetworkOrProxyFailure(err)
    if (net) {
      throw new Error(net)
    }
    if (err instanceof TypeError && base && import.meta.env.DEV) {
      const res = await armsFetch(path, {
        method: 'POST',
        headers,
        body: payload,
      })
      if (!res.ok) {
        const body = await res.text()
        throw new Error(errorMessageFromHttpFailure(res.status, body))
      }
      return res.json() as Promise<TResponse>
    }
    if (err instanceof TypeError) {
      const target = `${base || '(same-origin)'} ${path}`
      throw new Error(
        `Could not reach the API endpoint (${target}). Ensure backend is running and VITE_API_BASE_URL (or Vite proxy) points to the active backend port.`,
      )
    }
    throw err
  }
}

export type LoginResult = {
  access_token: string
  user: { userId: string; role: string; branchId: string }
}

export async function loginArms(
  loginId: string,
  password: string,
): Promise<LoginResult> {
  return postJson<LoginResult>('/api/v1/auth/login', { loginId, password })
}

export async function requestPasswordReset(
  loginId: string,
): Promise<{ message: string }> {
  return postJson<{ message: string }>('/api/v1/auth/forgot-password', {
    loginId: loginId.trim(),
  })
}

export async function completePasswordResetWithToken(
  token: string,
  newPassword: string,
): Promise<{ ok: true }> {
  return postJson<{ ok: true }>('/api/v1/auth/reset-password', {
    token: token.trim(),
    newPassword,
  })
}

export async function changeOwnPassword(
  authHeaders: Record<string, string>,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const base = getApiBaseUrl()
  const path = '/api/v1/auth/change-password'
  const payload = JSON.stringify({ currentPassword, newPassword })
  const headers = { ...authHeaders, 'Content-Type': 'application/json' }
  try {
    const res = await armsFetch(`${base}${path}`, {
      method: 'POST',
      headers,
      body: payload,
    })
    if (!res.ok) {
      const body = await res.text()
      throw new Error(errorMessageFromHttpFailure(res.status, body))
    }
  } catch (err) {
    const net = describeNetworkOrProxyFailure(err)
    if (net) {
      throw new Error(net)
    }
    if (err instanceof TypeError && base && import.meta.env.DEV) {
      const res = await armsFetch(path, {
        method: 'POST',
        headers,
        body: payload,
      })
      if (!res.ok) {
        const body = await res.text()
        throw new Error(errorMessageFromHttpFailure(res.status, body))
      }
      return
    }
    if (err instanceof TypeError) {
      const target = `${base || '(same-origin)'} ${path}`
      throw new Error(
        `Could not reach the API endpoint (${target}). Ensure backend is running and VITE_API_BASE_URL (or Vite proxy) points to the active backend port.`,
      )
    }
    throw err
  }
}
