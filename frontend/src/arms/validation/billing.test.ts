import { describe, expect, it } from 'vitest'
import { transitionWarrantyClaimBodySchema } from './billing'

describe('transitionWarrantyClaimBodySchema', () => {
  it('requires rejection reason when rejecting', () => {
    const result = transitionWarrantyClaimBodySchema.safeParse({
      toStatus: 'rejected',
    })
    expect(result.success).toBe(false)
  })

  it('accepts rejection with reason', () => {
    const result = transitionWarrantyClaimBodySchema.safeParse({
      toStatus: 'rejected',
      rejectionReason: 'Parts not covered under policy.',
    })
    expect(result.success).toBe(true)
  })
})
