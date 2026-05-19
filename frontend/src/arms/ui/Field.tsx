import type { ReactNode } from 'react'

type Props = {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

/** Consistent label, spacing, optional hint and field-level error. */
export function Field({ id, label, hint, error, children }: Props) {
  return (
    <div className={`field-wrap${error ? ' field-wrap--error' : ''}`}>
      <label className="field" htmlFor={id}>
        <span className="field-label">{label}</span>
        {children}
      </label>
      {hint ? (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="field-error" id={`${id}-err`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
