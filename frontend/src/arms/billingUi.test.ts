import { describe, expect, it } from 'vitest'
import {
  canApproveInvoiceStatus,
  canVoidInvoiceStatus,
  isTerminalInvoiceStatus,
} from './billingUi'

describe('billingUi invoice status guards', () => {
  it('allows approve only for issued', () => {
    expect(canApproveInvoiceStatus('issued')).toBe(true)
    expect(canApproveInvoiceStatus('approved')).toBe(false)
    expect(canApproveInvoiceStatus('void')).toBe(false)
    expect(canApproveInvoiceStatus(undefined)).toBe(false)
  })

  it('allows void for issued and approved', () => {
    expect(canVoidInvoiceStatus('issued')).toBe(true)
    expect(canVoidInvoiceStatus('approved')).toBe(true)
    expect(canVoidInvoiceStatus('void')).toBe(false)
  })

  it('marks approved and void as terminal for approve', () => {
    expect(isTerminalInvoiceStatus('approved')).toBe(true)
    expect(isTerminalInvoiceStatus('void')).toBe(true)
    expect(isTerminalInvoiceStatus('issued')).toBe(false)
  })
})
