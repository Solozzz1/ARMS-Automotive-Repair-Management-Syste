import { canAccessModule, type ArmsModule, type ArmsRole } from '../../arms/rbac'

export const ALL_MODULES: ArmsModule[] = [
  'customerVehicle',
  'jobWorkshop',
  'inventory',
  'billing',
  'analytics',
  'compliance',
  'staffAccounts',
]

export const DASHBOARD_NAV_ENTRIES = [
  { id: 'customerVehicle' as const, label: 'Customer & Vehicle' },
  { id: 'jobWorkshop' as const, label: 'Job Cards & Workshop' },
  { id: 'inventory' as const, label: 'Inventory & Parts' },
  { id: 'billing' as const, label: 'Billing & Warranty' },
  { id: 'analytics' as const, label: 'Analytics' },
  { id: 'compliance' as const, label: 'Compliance' },
  { id: 'staffAccounts' as const, label: 'Staff' },
] as const

export function normalizeSection(raw: string | undefined): ArmsModule | null {
  if (!raw) return null
  return (ALL_MODULES as readonly string[]).includes(raw) ? (raw as ArmsModule) : null
}

export function getVisibleNavModules(role: ArmsRole | null) {
  return DASHBOARD_NAV_ENTRIES.filter((m) => canAccessModule(role, m.id))
}

/** Human-readable role label for dashboard chrome (e.g. `service_manager` → "Service Manager"). */
export function formatArmsRoleDisplay(role: string): string {
  return role
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
}
