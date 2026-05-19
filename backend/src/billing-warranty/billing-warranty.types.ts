export const INVOICE_STATUSES = ['issued', 'approved', 'void'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const INVOICE_LINE_TYPES = ['labor', 'parts', 'other'] as const;
export type InvoiceLineType = (typeof INVOICE_LINE_TYPES)[number];

export const WARRANTY_PACKAGE_STATUSES = ['generated', 'submitted'] as const;
export type WarrantyPackageStatus = (typeof WARRANTY_PACKAGE_STATUSES)[number];

export const WARRANTY_CLAIM_STATUSES = [
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'withdrawn',
] as const;
export type WarrantyClaimStatus = (typeof WARRANTY_CLAIM_STATUSES)[number];
