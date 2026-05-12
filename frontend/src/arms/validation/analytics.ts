import { z } from 'zod'

const optionalBranch = z
  .string()
  .trim()
  .optional()
  .refine((s) => !s || /^[1-9]\d*$/.test(s), 'Branch id must be a positive integer')

const optionalDate = z
  .string()
  .trim()
  .max(40, 'Date value is too long')
  .optional()

export const analyticsKpiQueryPartsSchema = z.object({
  branchId: optionalBranch,
  from: optionalDate,
  to: optionalDate,
  limit: z.coerce.number().int().min(1).max(5000).optional(),
  format: z.enum(['json', 'csv']).optional(),
})
