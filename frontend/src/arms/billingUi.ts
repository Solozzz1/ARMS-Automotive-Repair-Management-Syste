/** UI guards for invoice finance actions (mirror backend status rules). */

export function canApproveInvoiceStatus(status: string | undefined): boolean {
  return status === 'issued'
}

export function canVoidInvoiceStatus(status: string | undefined): boolean {
  return status === 'issued' || status === 'approved'
}

export function isTerminalInvoiceStatus(status: string | undefined): boolean {
  return status === 'approved' || status === 'void'
}
