import { ArmsRole } from '../auth-access/auth-types';

/** Roles that may read security posture and release-gate evidence packs. */
export const COMPLIANCE_READ_ROLES: ArmsRole[] = [
  'executive',
  'service_manager',
  'finance_approver',
  'admin',
  'system_supervisor',
];

/** Roles that may query stored audit events (privileged read). */
export const COMPLIANCE_AUDIT_QUERY_ROLES: ArmsRole[] = [
  'admin',
  'system_supervisor',
];
