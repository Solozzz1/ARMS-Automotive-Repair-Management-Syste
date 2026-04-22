export type ArmsRole =
  | 'service_advisor'
  | 'service_manager'
  | 'technician'
  | 'parts_team'
  | 'finance'
  | 'executive'
  | 'admin'
  | 'finance_approver'
  | 'system_supervisor';

/** Canonical role list for validation (MFA policy and user records). */
export const ARMS_ROLE_VALUES: readonly ArmsRole[] = [
  'service_advisor',
  'service_manager',
  'technician',
  'parts_team',
  'finance',
  'executive',
  'admin',
  'finance_approver',
  'system_supervisor',
] as const;

export function isArmsRole(value: string): value is ArmsRole {
  return (ARMS_ROLE_VALUES as readonly string[]).includes(value);
}

/** JWT access token payload (signed claims). */
export type ArmsJwtAccessClaims = {
  sub: string;
  role: ArmsRole;
  bid: string;
};

export type AuthContext = {
  userId: string;
  role: ArmsRole;
  branchId: string;
};
