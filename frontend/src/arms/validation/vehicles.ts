import { z } from 'zod'

const plateRegex = /^[A-Za-z0-9\- ]+$/
const vinRegex = /^[A-HJ-NPR-Z0-9]{1,17}$/i

/** POST /api/v1/vehicles — mirrors CreateVehicleDto */
export const createVehicleBodySchema = z.object({
  customerId: z.number().int().positive('Customer id must be a positive integer'),
  branchId: z.number().int().positive('Branch is required'),
  registrationPlate: z
    .string()
    .trim()
    .min(1, 'Registration plate is required')
    .max(32, 'Registration plate is too long')
    .regex(plateRegex, 'Plate may only use letters, numbers, spaces, and hyphens'),
  vin: z
    .string()
    .trim()
    .max(17, 'VIN is too long')
    .regex(vinRegex, 'VIN must use valid VIN characters (no I, O, or Q)')
    .optional(),
  make: z.string().trim().min(1, 'Make is required').max(80, 'Make is too long'),
  model: z.string().trim().min(1, 'Model is required').max(80, 'Model is too long'),
  year: z.number().int().min(1900).max(2100).optional(),
})

/** PATCH /api/v1/vehicles/:id */
export const updateVehicleBodySchema = createVehicleBodySchema
  .omit({ customerId: true, branchId: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  })
