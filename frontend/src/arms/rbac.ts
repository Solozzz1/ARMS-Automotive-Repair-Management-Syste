/** Mirrors backend `auth-types` / module role matrices (keep in sync manually). */

export type ArmsRole =
  | 'service_advisor'
  | 'service_manager'
  | 'technician'
  | 'parts_team'
  | 'finance'
  | 'executive'
  | 'admin'
  | 'finance_approver'
  | 'system_supervisor'

const ARMS_ROLE_SET = new Set<string>([
  'service_advisor',
  'service_manager',
  'technician',
  'parts_team',
  'finance',
  'executive',
  'admin',
  'finance_approver',
  'system_supervisor',
])

export function isArmsRole(value: string): value is ArmsRole {
  return ARMS_ROLE_SET.has(value)
}

const CUSTOMER_VEHICLE_READ: readonly ArmsRole[] = [
  'service_advisor',
  'service_manager',
  'technician',
  'parts_team',
  'finance',
  'executive',
  'admin',
  'finance_approver',
  'system_supervisor',
]

const JOB_CARD_READ: readonly ArmsRole[] = [
  'service_advisor',
  'service_manager',
  'technician',
  'parts_team',
  'finance',
  'executive',
  'admin',
  'finance_approver',
  'system_supervisor',
]

/** Align with backend `WORKSHOP_OPS_READ_ROLES` (dashboard + NDJSON stream). */
const WORKSHOP_OPS_READ: readonly ArmsRole[] = [
  'service_manager',
  'service_advisor',
  'technician',
  'parts_team',
  'finance',
  'finance_approver',
  'executive',
  'admin',
  'system_supervisor',
]

const INVENTORY_READ: readonly ArmsRole[] = [
  'parts_team',
  'service_manager',
  'service_advisor',
  'admin',
  'executive',
  'system_supervisor',
]

const BILLING_READ: readonly ArmsRole[] = [
  'finance',
  'finance_approver',
  'executive',
  'service_manager',
  'admin',
  'system_supervisor',
]

const ANALYTICS_READ: readonly ArmsRole[] = [
  'executive',
  'service_manager',
  'finance',
  'finance_approver',
  'admin',
  'system_supervisor',
]

const COMPLIANCE_READ: readonly ArmsRole[] = [
  'executive',
  'service_manager',
  'finance_approver',
  'admin',
  'system_supervisor',
]

const STAFF_ACCOUNTS_READ: readonly ArmsRole[] = ['admin', 'system_supervisor']

/** Same order as backend `ARMS_ROLE_VALUES` (staff admin UI). */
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
]

export type ArmsModule =
  | 'customerVehicle'
  | 'jobWorkshop'
  | 'inventory'
  | 'billing'
  | 'analytics'
  | 'compliance'
  | 'staffAccounts'

export type ArmsAction =
  | 'customerVehicleWrite'
  | 'jobCardWrite'
  | 'jobCardTransition'
  | 'jobCardPartIssue'
  | 'inventoryWrite'
  | 'inventoryTransferApprove'
  | 'billingWrite'
  | 'billingApprove'
  | 'warrantyClaimTransition'
  | 'staffAccountsWrite'

function roleIn(role: ArmsRole, list: readonly ArmsRole[]): boolean {
  return list.includes(role)
}

/**
 * Role used for UI gating: JWT session wins; legacy API key mode falls back to env role.
 */
export function effectiveUiRole(
  sessionRole: string | undefined,
  accessToken: string,
): ArmsRole | null {
  const tok = accessToken.trim()
  if (tok && sessionRole && isArmsRole(sessionRole)) {
    return sessionRole
  }
  const legacy = import.meta.env.VITE_ARMS_USE_LEGACY_API_KEY_HEADERS === 'true'
  const key = (import.meta.env.VITE_ARMS_API_KEY ?? '').trim()
  if (legacy && key && !tok) {
    const r = import.meta.env.VITE_ARMS_ROLE ?? 'service_manager'
    return isArmsRole(r) ? r : null
  }
  return null
}

export function canAccessModule(
  role: ArmsRole | null,
  module: ArmsModule,
): boolean {
  if (!role) {
    return false
  }
  switch (module) {
    case 'customerVehicle':
      return roleIn(role, CUSTOMER_VEHICLE_READ)
    case 'jobWorkshop':
      return roleIn(role, JOB_CARD_READ) || roleIn(role, WORKSHOP_OPS_READ)
    case 'inventory':
      return roleIn(role, INVENTORY_READ)
    case 'billing':
      return roleIn(role, BILLING_READ)
    case 'analytics':
      return roleIn(role, ANALYTICS_READ)
    case 'compliance':
      return roleIn(role, COMPLIANCE_READ)
    case 'staffAccounts':
      return roleIn(role, STAFF_ACCOUNTS_READ)
    default:
      return false
  }
}

const CUSTOMER_VEHICLE_WRITE: readonly ArmsRole[] = [
  'service_advisor',
  'service_manager',
  'admin',
  'system_supervisor',
]

const JOB_CARD_WRITE: readonly ArmsRole[] = [
  'service_advisor',
  'service_manager',
  'admin',
  'system_supervisor',
]

const JOB_CARD_TRANSITION: readonly ArmsRole[] = [
  'service_manager',
  'technician',
  'admin',
  'system_supervisor',
]

/** Matches backend `JOB_CARD_PART_ISSUE_ROLES`. */
const JOB_CARD_PART_ISSUE: readonly ArmsRole[] = [
  'parts_team',
  'service_manager',
  'admin',
  'system_supervisor',
]

const INVENTORY_WRITE: readonly ArmsRole[] = [
  'parts_team',
  'service_manager',
  'admin',
  'system_supervisor',
]

const INVENTORY_TRANSFER_APPROVE: readonly ArmsRole[] = [
  'parts_team',
  'service_manager',
  'admin',
  'system_supervisor',
]

const BILLING_WRITE: readonly ArmsRole[] = [
  'finance',
  'finance_approver',
  'service_manager',
  'admin',
  'system_supervisor',
]

const BILLING_APPROVE: readonly ArmsRole[] = [
  'finance',
  'finance_approver',
  'admin',
  'system_supervisor',
]

/** Matches backend `WARRANTY_CLAIM_TRANSITION_ROLES`. */
const WARRANTY_CLAIM_TRANSITION: readonly ArmsRole[] = [
  'finance',
  'finance_approver',
  'service_manager',
  'admin',
  'system_supervisor',
]

const STAFF_ACCOUNTS_WRITE: readonly ArmsRole[] = ['admin', 'system_supervisor']

/** Matches backend COMPLIANCE_AUDIT_QUERY_ROLES (GET /compliance/audit-events). */
export function canQueryComplianceAudit(role: ArmsRole | null): boolean {
  return role === 'admin' || role === 'system_supervisor'
}

export function canPerformAction(
  role: ArmsRole | null,
  action: ArmsAction,
): boolean {
  if (!role) {
    return false
  }
  switch (action) {
    case 'customerVehicleWrite':
      return roleIn(role, CUSTOMER_VEHICLE_WRITE)
    case 'jobCardWrite':
      return roleIn(role, JOB_CARD_WRITE)
    case 'jobCardTransition':
      return roleIn(role, JOB_CARD_TRANSITION)
    case 'jobCardPartIssue':
      return roleIn(role, JOB_CARD_PART_ISSUE)
    case 'inventoryWrite':
      return roleIn(role, INVENTORY_WRITE)
    case 'inventoryTransferApprove':
      return roleIn(role, INVENTORY_TRANSFER_APPROVE)
    case 'billingWrite':
      return roleIn(role, BILLING_WRITE)
    case 'billingApprove':
      return roleIn(role, BILLING_APPROVE)
    case 'warrantyClaimTransition':
      return roleIn(role, WARRANTY_CLAIM_TRANSITION)
    case 'staffAccountsWrite':
      return roleIn(role, STAFF_ACCOUNTS_WRITE)
    default:
      return false
  }
}
