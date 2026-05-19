import { z } from 'zod'
import { ARMS_ROLE_VALUES, type ArmsRole } from '../rbac'

const roleTuple = ARMS_ROLE_VALUES as unknown as [ArmsRole, ...ArmsRole[]]

/** POST /api/v1/auth-access/admin/users */
export const createArmsUserBodySchema = z.object({
  loginId: z.string().trim().min(1, 'Login id is required').max(64, 'Login id is too long'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(roleTuple),
  branchId: z.number().int().min(1, 'Branch id must be a positive integer'),
  active: z.boolean().optional(),
  passwordResetEmail: z.string().trim().email('Enter a valid recovery email').optional(),
})

/** PATCH recovery email */
export const patchPasswordResetEmailSchema = z.object({
  passwordResetEmail: z.union([z.null(), z.string().trim().email('Enter a valid email')]),
})

/** Optional branch filter for GET admin users */
export const staffUsersBranchFilterSchema = z
  .string()
  .trim()
  .refine((s) => s === '' || /^[1-9]\d*$/.test(s), 'Branch filter must be empty or a positive integer')
