import type { ZodError } from 'zod'

/** Single-line message for UI alerts (matches class-validator multi-message style). */
export function formatZodError(err: ZodError): string {
  return err.issues.map((i) => i.message).join('; ')
}
