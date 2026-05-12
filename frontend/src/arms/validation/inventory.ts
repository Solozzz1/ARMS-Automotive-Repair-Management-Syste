import { z } from 'zod'

const transferTransitionStatuses = ['approved', 'rejected', 'completed'] as const

/** POST /api/v1/inventory-parts/parts */
export const createPartBodySchema = z.object({
  partNumber: z.string().trim().min(2, 'Part number is too short').max(64, 'Part number is too long'),
  name: z.string().trim().min(2, 'Part name is too short').max(160, 'Part name is too long'),
  description: z.string().trim().max(2000).optional(),
  unitCost: z.number().min(0).optional(),
})

/** POST /api/v1/inventory-parts/stock */
export const upsertStockBodySchema = z.object({
  branchId: z.number().int().positive('Branch is required'),
  partId: z.number().int().positive('Part id must be a positive integer'),
  quantityOnHand: z.number().int().min(0, 'Quantity cannot be negative'),
  reorderLevel: z.number().int().min(0, 'Reorder level cannot be negative'),
})

/** POST /api/v1/inventory-parts/transfers */
export const createTransferBodySchema = z.object({
  partId: z.number().int().positive('Part id must be a positive integer'),
  sourceBranchId: z.number().int().positive('Source branch is required'),
  destinationBranchId: z.number().int().positive('Destination branch is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  notes: z.string().trim().max(1000, 'Notes are too long').optional(),
})

export const transitionTransferBodySchema = z.object({
  toStatus: z.enum(transferTransitionStatuses),
  notes: z.string().trim().max(1000, 'Notes are too long').optional(),
})
