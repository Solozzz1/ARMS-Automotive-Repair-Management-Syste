import type { ApiHealth } from '../types'

type Props = {
  apiHealth: ApiHealth | 'loading' | 'error'
  base: string
}

export function ApiStatusBanner({ apiHealth, base }: Props) {
  return (
    <section className="status" role="status">
      {apiHealth === 'loading' && 'Checking backend status...'}
      {apiHealth === 'error' && `Backend unreachable at ${base}.`}
      {apiHealth !== 'loading' && apiHealth !== 'error' && (
        <>API: {apiHealth.service} ({apiHealth.status})</>
      )}
    </section>
  )
}
