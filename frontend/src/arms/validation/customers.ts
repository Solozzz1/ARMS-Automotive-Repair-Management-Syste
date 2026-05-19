import { z } from 'zod'

/** POST /api/v1/customers — mirrors CreateCustomerDto */
export const createCustomerBodySchema = z.object({
  branchId: z.number().int().positive('Branch is required'),
  fullName: z.string().trim().min(1, 'Full name is required').max(160, 'Full name is too long'),
  phone: z.string().trim().min(5, 'Phone must be at least 5 characters').max(40, 'Phone is too long'),
  email: z.string().trim().max(160, 'Email is too long').email('Enter a valid email').optional(),
})

export const customerSearchQuerySchema = z.object({
  q: z.string().trim().min(1, 'Enter a search term').max(200, 'Search text is too long'),
})

/** PATCH /api/v1/customers/:id */
export const updateCustomerBodySchema = createCustomerBodySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Provide at least one field to update' },
)
