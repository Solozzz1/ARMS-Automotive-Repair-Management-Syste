import { ArmsRole } from '../auth-access/auth-types';

/** Roles that may read customer and vehicle master data. */
export const CUSTOMER_VEHICLE_READ_ROLES: ArmsRole[] = [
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

/** Roles that may create or update customer and vehicle records (front-desk intake). */
export const CUSTOMER_VEHICLE_WRITE_ROLES: ArmsRole[] = [
  'service_advisor',
  'service_manager',
  'admin',
  'system_supervisor',
];
