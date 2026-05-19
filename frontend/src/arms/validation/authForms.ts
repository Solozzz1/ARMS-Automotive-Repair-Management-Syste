import { z } from 'zod'

export const loginCredentialsSchema = z.object({
  loginId: z.string().trim().min(1, 'Login id is required'),
  password: z.string().min(1, 'Password is required'),
})

export const forgotPasswordSchema = z.object({
  loginId: z.string().trim().min(1, 'Login id is required').max(64, 'Login id is too long'),
})

export const resetPasswordSchema = z.object({
  token: z
    .string()
    .trim()
    .min(32, 'Reset token is invalid')
    .max(128, 'Reset token is invalid')
    .regex(/^[a-fA-F0-9]+$/, 'Reset token must be hexadecimal'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
})

/** Full reset form including confirmation (SPA-only). */
export const resetPasswordFormSchema = resetPasswordSchema
  .extend({
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'New password and confirmation do not match',
    path: ['confirmPassword'],
  })

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmNewPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, {
    message: 'New password and confirmation do not match',
    path: ['confirmNewPassword'],
  })
