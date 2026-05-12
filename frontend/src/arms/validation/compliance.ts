import { z } from 'zod'

export const complianceAuditQuerySchema = z.object({
  limit: z.number().int().min(1).max(200),
  eventType: z.string().trim().max(128, 'Event type filter is too long').optional(),
})
