import { z } from 'zod'

export const billingDocumentFormatSchema = z.enum(['html', 'pdf'], {
  message: 'Document format must be html or pdf',
})

export const transitionWarrantyClaimBodySchema = z
  .object({
    toStatus: z.enum(['under_review', 'approved', 'rejected', 'withdrawn']),
    rejectionReason: z.string().trim().max(4000, 'Rejection reason is too long').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.toStatus === 'rejected') {
      const reason = data.rejectionReason?.trim() ?? ''
      if (reason.length < 3) {
        ctx.addIssue({
          code: 'custom',
          message: 'Enter a rejection reason (at least 3 characters) before rejecting a claim.',
          path: ['rejectionReason'],
        })
      }
    }
  })
