export const PART_TRANSFER_STATUSES = [
  'requested',
  'approved',
  'rejected',
  'completed',
] as const;
export type PartTransferStatus = (typeof PART_TRANSFER_STATUSES)[number];
