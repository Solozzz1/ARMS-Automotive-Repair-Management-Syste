import { z } from 'zod'

const priorities = ['low', 'normal', 'high', 'critical'] as const
const priorityEnum = z.enum(priorities)

const statuses = [
  'open',
  'assigned',
  'in_progress',
  'on_hold',
  'qc_pending',
  'completed',
  'cancelled',
] as const
const statusEnum = z.enum(statuses)

/** POST /api/v1/job-cards */
export const createJobCardBodySchema = z.object({
  customerId: z.number().int().positive(),
  vehicleId: z.number().int().positive(),
  branchId: z.number().int().positive('Branch is required'),
  priority: priorityEnum.optional(),
  complaint: z.string().trim().min(3, 'Complaint must be at least 3 characters').max(2000, 'Complaint is too long'),
})

export const assignJobCardBodySchema = z.object({
  technicianId: z.string().trim().min(2, 'Technician id is too short').max(64, 'Technician id is too long'),
  bayNumber: z.string().trim().min(1, 'Bay number is required').max(24, 'Bay number is too long'),
})

export const transitionJobCardBodySchema = z
  .object({
    toStatus: statusEnum,
    comment: z.string().trim().max(400, 'Comment is too long').optional(),
    billedLaborHours: z.coerce.number().min(0).max(1000).optional(),
  })
  .refine(
    (data) =>
      data.toStatus !== 'completed' ||
      data.billedLaborHours === undefined ||
      Number.isFinite(data.billedLaborHours),
    { message: 'Billable labor hours must be a valid number when provided' },
  )

export const jobCardSearchQuerySchema = z.object({
  q: z.string().trim().min(1, 'Enter a job search term').max(200, 'Search text is too long'),
})

export const workshopSampleLimitSchema = z.number().int().min(50, 'Sample limit must be at least 50').max(1000, 'Sample limit cannot exceed 1000')

/** POST /api/v1/job-cards/:id/part-issues */
export const createJobPartIssueBodySchema = z.object({
  partId: z.number().int().positive(),
  quantity: z.coerce.number().positive('Quantity must be greater than zero').max(99999),
})

/** POST /api/v1/job-cards/:id/notes */
export const addJobCardNoteBodySchema = z.object({
  note: z.string().trim().min(2, 'Note must be at least 2 characters').max(2000, 'Note is too long'),
})
