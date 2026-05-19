import { describe, expect, it } from 'vitest'
import { formatArmsRoleDisplay } from './dashboardConfig'

describe('formatArmsRoleDisplay', () => {
  it('title-cases snake_case roles', () => {
    expect(formatArmsRoleDisplay('service_manager')).toBe('Service Manager')
    expect(formatArmsRoleDisplay('system_supervisor')).toBe('System Supervisor')
    expect(formatArmsRoleDisplay('finance_approver')).toBe('Finance Approver')
  })
})
