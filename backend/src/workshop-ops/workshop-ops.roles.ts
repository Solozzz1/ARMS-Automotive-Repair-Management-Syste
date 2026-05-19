import { ArmsRole } from '../auth-access/auth-types';

/** Dashboard/stream reads: branch-scoped workshop aggregates over job cards. */
export const WORKSHOP_OPS_READ_ROLES: ArmsRole[] = [
  'service_manager',
  'service_advisor',
  'technician',
  'parts_team',
  'finance',
  'finance_approver',
  'executive',
  'admin',
  'system_supervisor',
];
