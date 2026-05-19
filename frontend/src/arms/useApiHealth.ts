import { useEffect, useState } from 'react'
import { armsFetch } from '../logging/armsFetch'
import { getApiBaseUrl } from './constants'
import type { ApiHealth } from './types'

export type ApiHealthState = ApiHealth | 'loading' | 'error'

/**
 * Polls GET /api/v1/health for login gating and dashboard status banners.
 */
export function useApiHealth(): { apiHealth: ApiHealthState; base: string } {
  const base = getApiBaseUrl()
  const [apiHealth, setApiHealth] = useState<ApiHealthState>('loading')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const healthRes = await armsFetch(`${base}/api/v1/health`)
        if (!healthRes.ok) throw new Error(String(healthRes.status))
        const healthData = (await healthRes.json()) as ApiHealth
        if (!cancelled) setApiHealth(healthData)
      } catch {
        if (!cancelled) setApiHealth('error')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [base])

  return { apiHealth, base }
}
