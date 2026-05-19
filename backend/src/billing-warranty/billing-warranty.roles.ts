import { ArmsRole } from '../auth-access/auth-types';

export const BILLING_READ_ROLES: ArmsRole[] = [
  'finance',
  'finance_approver',
  'executive',
  'service_manager',
  'admin',
  'system_supervisor',
];

export const INVOICE_APPROVE_ROLES: ArmsRole[] = [
  'finance',
  'finance_approver',
  'admin',
  'system_supervisor',
];

export const BILLING_WRITE_ROLES: ArmsRole[] = [
  'finance',
  'finance_approver',
  'service_manager',
  'admin',
  'system_supervisor',
];

/** Anyone who may call warranty claim transition endpoint; service enforces fine-grained rules. */
export const WARRANTY_CLAIM_TRANSITION_ROLES: ArmsRole[] = [
  'finance',
  'finance_approver',
  'service_manager',
  'admin',
  'system_supervisor',
];
