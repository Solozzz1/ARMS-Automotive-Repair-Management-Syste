import { beforeEach, describe, expect, it } from 'vitest'
import { ARMS_TOKEN_KEY } from '../arms/constants'
import { hasDashboardCredential } from './dashboardAuth'

function toBase64Url(value: string): string {
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function makeJwt(payload: Record<string, unknown>): string {
  return `${toBase64Url(JSON.stringify({ alg: 'none', typ: 'JWT' }))}.${toBase64Url(
    JSON.stringify(payload),
  )}.sig`
}

describe('DashboardGate credential detection', () => {
  beforeEach(() => {
    sessionStorage.clear()
    Object.assign(import.meta.env, {
      VITE_ARMS_ACCESS_TOKEN: '',
      VITE_ARMS_USE_LEGACY_API_KEY_HEADERS: 'false',
      VITE_ARMS_API_KEY: '',
      VITE_ARMS_ROLE: '',
    })
  })

  it('accepts a valid JWT from session storage', () => {
    const token = makeJwt({
      sub: 'u-1',
      role: 'service_manager',
      bid: '1',
      exp: Math.floor(Date.now() / 1000) + 300,
    })
    sessionStorage.setItem(ARMS_TOKEN_KEY, token)

    expect(hasDashboardCredential()).toBe(true)
  })

  it('rejects and clears expired session token', () => {
    const token = makeJwt({
      sub: 'u-2',
      role: 'service_manager',
      bid: '1',
      exp: Math.floor(Date.now() / 1000) - 1,
    })
    sessionStorage.setItem(ARMS_TOKEN_KEY, token)

    expect(hasDashboardCredential()).toBe(false)
    expect(sessionStorage.getItem(ARMS_TOKEN_KEY)).toBeNull()
  })

  it('rejects token with unknown role', () => {
    const token = makeJwt({
      sub: 'u-3',
      role: 'guest',
      bid: '1',
      exp: Math.floor(Date.now() / 1000) + 300,
    })
    sessionStorage.setItem(ARMS_TOKEN_KEY, token)

    expect(hasDashboardCredential()).toBe(false)
  })

  it('allows legacy headers only with valid configured role and api key', () => {
    Object.assign(import.meta.env, {
      VITE_ARMS_USE_LEGACY_API_KEY_HEADERS: 'true',
      VITE_ARMS_API_KEY: 'dev-key',
      VITE_ARMS_ROLE: 'finance',
    })

    expect(hasDashboardCredential()).toBe(true)
  })
})
