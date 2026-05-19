import type { ApiHealth } from '../types'

type Props = {
  apiHealth: ApiHealth | 'loading' | 'error'
  base: string
}

const showHealthyBanner = import.meta.env.VITE_SHOW_API_STATUS === 'true'

function apiBaseCaption(raw: string): string {
  const b = raw.trim()
  if (!b) return 'this app (API proxied in local development)'
  if (b.includes('localhost') || b.includes('127.0.0.1')) return `local API (${b})`
  return b
}

export function ApiStatusBanner({ apiHealth, base }: Props) {
  const baseLabel = apiBaseCaption(base)

  if (apiHealth === 'loading') {
    return (
      <section className="status" role="status">
        Checking backend status…
      </section>
    )
  }

  if (apiHealth === 'error') {
    return (
      <section className="status status-error" role="alert">
        Backend unreachable ({baseLabel}).
      </section>
    )
  }

  if (!showHealthyBanner) {
    return null
  }

  return (
    <section className="status status-ok" role="status">
      API: {apiHealth.service} ({apiHealth.status}
      {apiHealth.database ? `, db: ${apiHealth.database}` : ''})
    </section>
  )
}
