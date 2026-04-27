import type { ApiHealth } from '../types'

type Props = {
  apiHealth: ApiHealth | 'loading' | 'error'
  base: string
}

export function ApiStatusBanner({ apiHealth, base }: Props) {
  const baseLabel = base.trim() ? base : 'same origin (Vite → /api proxy)'
  return (
    <section className="status" role="status">
      {apiHealth === 'loading' && 'Checking backend status...'}
      {apiHealth === 'error' && `Backend unreachable (${baseLabel}).`}
      {apiHealth !== 'loading' && apiHealth !== 'error' && (
        <>
          API: {apiHealth.service} ({apiHealth.status}
          {apiHealth.database ? `, db: ${apiHealth.database}` : ''})
        </>
      )}
    </section>
  )
}
