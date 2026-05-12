import type { ReactNode } from 'react'

type Kind = 'success' | 'error' | 'info'

const role: Record<Kind, 'alert' | 'status'> = {
  error: 'alert',
  success: 'status',
  info: 'status',
}

type Props = {
  kind: Kind
  children: ReactNode
}

export function InlineAlert({ kind, children }: Props) {
  return (
    <p className={`inline-alert inline-alert--${kind}`} role={role[kind]}>
      {children}
    </p>
  )
}
