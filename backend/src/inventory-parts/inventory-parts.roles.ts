import { ArmsRole } from '../auth-access/auth-types';

export const INVENTORY_READ_ROLES: ArmsRole[] = [
  'parts_team',
  'service_manager',
  'service_advisor',
  'admin',
  'executive',
  'system_supervisor',
];

export const INVENTORY_WRITE_ROLES: ArmsRole[] = [
  'parts_team',
  'service_manager',
  'admin',
  'system_supervisor',
];

export const INVENTORY_TRANSFER_APPROVER_ROLES: ArmsRole[] = [
  'parts_team',
  'service_manager',
  'admin',
  'system_supervisor',
];

