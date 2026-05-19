export const JOB_CARD_STATUSES = [
  'open',
  'assigned',
  'in_progress',
  'on_hold',
  'qc_pending',
  'completed',
  'cancelled',
] as const;

export type JobCardStatus = (typeof JOB_CARD_STATUSES)[number];

export const JOB_CARD_PRIORITIES = [
  'low',
  'normal',
  'high',
  'critical',
] as const;
export type JobCardPriority = (typeof JOB_CARD_PRIORITIES)[number];
