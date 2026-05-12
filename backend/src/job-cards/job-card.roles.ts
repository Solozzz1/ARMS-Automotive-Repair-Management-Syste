import { ArmsRole } from '../auth-access/auth-types';

export const JOB_CARD_READ_ROLES: ArmsRole[] = [
  'service_advisor',
  'service_manager',
  'technician',
  'parts_team',
  'finance',
  'executive',
  'admin',
  'finance_approver',
  'system_supervisor',
];

export const JOB_CARD_WRITE_ROLES: ArmsRole[] = [
  'service_advisor',
  'service_manager',
  'admin',
  'system_supervisor',
];

export const JOB_CARD_TRANSITION_ROLES: ArmsRole[] = [
  'service_manager',
  'technician',
  'admin',
  'system_supervisor',
];

export const JOB_CARD_PART_ISSUE_ROLES: ArmsRole[] = [
  'parts_team',
  'service_manager',
  'admin',
  'system_supervisor',
];
