import { describe, expect, it } from 'vitest'
import {
  canAccessModule,
  canPerformAction,
  canQueryComplianceAudit,
  effectiveUiRole,
  isArmsRole,
  type ArmsAction,
  type ArmsModule,
  type ArmsRole,
} from './rbac'

const ALL_ROLES: ArmsRole[] = [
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

const ALL_MODULES: ArmsModule[] = [
  'customerVehicle',
  'jobWorkshop',
  'inventory',
  'billing',
  'analytics',
  'compliance',
  'staffAccounts',
]

const ALL_ACTIONS: ArmsAction[] = [
  'customerVehicleWrite',
  'jobCardWrite',
  'jobCardTransition',
  'jobCardPartIssue',
  'inventoryWrite',
  'inventoryTransferApprove',
  'billingWrite',
  'billingApprove',
  'warrantyClaimTransition',
  'staffAccountsWrite',
]

const EXPECTED_MODULE_ACCESS: Record<ArmsRole, ArmsModule[]> = {
  service_advisor: ['customerVehicle', 'jobWorkshop', 'inventory'],
  service_manager: ['customerVehicle', 'jobWorkshop', 'inventory', 'billing', 'analytics', 'compliance'],
  technician: ['customerVehicle', 'jobWorkshop'],
  parts_team: ['customerVehicle', 'jobWorkshop', 'inventory'],
  finance: ['customerVehicle', 'jobWorkshop', 'billing', 'analytics'],
  executive: ['customerVehicle', 'jobWorkshop', 'inventory', 'billing', 'analytics', 'compliance'],
  admin: [
    'customerVehicle',
    'jobWorkshop',
    'inventory',
    'billing',
    'analytics',
    'compliance',
    'staffAccounts',
  ],
  finance_approver: ['customerVehicle', 'jobWorkshop', 'billing', 'analytics', 'compliance'],
  system_supervisor: [
    'customerVehicle',
    'jobWorkshop',
    'inventory',
    'billing',
    'analytics',
    'compliance',
    'staffAccounts',
  ],
}

const EXPECTED_ACTION_ACCESS: Record<ArmsRole, ArmsAction[]> = {
  service_advisor: ['customerVehicleWrite', 'jobCardWrite'],
  service_manager: [
    'customerVehicleWrite',
    'jobCardWrite',
    'jobCardTransition',
    'jobCardPartIssue',
    'inventoryWrite',
    'inventoryTransferApprove',
    'billingWrite',
    'warrantyClaimTransition',
  ],
  technician: ['jobCardTransition'],
  parts_team: ['inventoryWrite', 'inventoryTransferApprove', 'jobCardPartIssue'],
  finance: ['billingWrite', 'billingApprove', 'warrantyClaimTransition'],
  executive: [],
  admin: [
    'customerVehicleWrite',
    'jobCardWrite',
    'jobCardTransition',
    'jobCardPartIssue',
    'inventoryWrite',
    'inventoryTransferApprove',
    'billingWrite',
    'billingApprove',
    'warrantyClaimTransition',
    'staffAccountsWrite',
  ],
  finance_approver: ['billingWrite', 'billingApprove', 'warrantyClaimTransition'],
  system_supervisor: [
    'customerVehicleWrite',
    'jobCardWrite',
    'jobCardTransition',
    'jobCardPartIssue',
    'inventoryWrite',
    'inventoryTransferApprove',
    'billingWrite',
    'billingApprove',
    'warrantyClaimTransition',
    'staffAccountsWrite',
  ],
}

describe('rbac module access matrix', () => {
  it('matches module access expectations for every role', () => {
    for (const role of ALL_ROLES) {
      const expected = new Set(EXPECTED_MODULE_ACCESS[role])
      for (const module of ALL_MODULES) {
        expect(canAccessModule(role, module)).toBe(expected.has(module))
      }
    }
  })

  it('matches action access expectations for every role', () => {
    for (const role of ALL_ROLES) {
      const expected = new Set(EXPECTED_ACTION_ACCESS[role])
      for (const action of ALL_ACTIONS) {
        expect(canPerformAction(role, action)).toBe(expected.has(action))
      }
    }
  })
})

describe('compliance audit query gate', () => {
  it('allows only admin and system_supervisor', () => {
    expect(canQueryComplianceAudit('admin')).toBe(true)
    expect(canQueryComplianceAudit('system_supervisor')).toBe(true)
    expect(canQueryComplianceAudit('executive')).toBe(false)
    expect(canQueryComplianceAudit('service_manager')).toBe(false)
    expect(canQueryComplianceAudit(null)).toBe(false)
  })
})

describe('system_supervisor vs admin parity', () => {
  it('grants the same dashboard modules and write actions as branch admin', () => {
    const adminModules = ALL_MODULES.filter((m) => canAccessModule('admin', m))
    const superModules = ALL_MODULES.filter((m) =>
      canAccessModule('system_supervisor', m),
    )
    expect(superModules.sort()).toEqual(adminModules.sort())

    const adminActions = ALL_ACTIONS.filter((a) => canPerformAction('admin', a))
    const superActions = ALL_ACTIONS.filter((a) =>
      canPerformAction('system_supervisor', a),
    )
    expect(superActions.sort()).toEqual(adminActions.sort())
  })
})

describe('rbac role validation', () => {
  it('accepts every expected role value', () => {
    for (const role of ALL_ROLES) {
      expect(isArmsRole(role)).toBe(true)
    }
    expect(isArmsRole('unknown')).toBe(false)
  })

  it('uses JWT session role when present', () => {
    expect(effectiveUiRole('service_manager', 'token-present')).toBe('service_manager')
  })
})
