import type { ArmsModule, ArmsRole } from '../../arms/rbac'

const DEFAULT_BY_MODULE: Record<ArmsModule, string> = {
  customerVehicle:
    'Customer records, vehicles, cross-branch search, profiles, and service history for informed service.',
  jobWorkshop:
    'Job cards, workshop dashboard, assignments, and status—aligned with your branch operations.',
  inventory:
    'Parts catalog, stock levels, low-stock alerts, and transfers across branches where permitted.',
  billing:
    'Invoices, warranty packs, and billing documents tied to completed service work.',
  analytics:
    'KPIs, branch comparisons, and reporting views for oversight and planning.',
  compliance:
    'Release gates, security posture, and (for privileged roles) audit evidence from the platform.',
  staffAccounts:
    'Staff directory, roles, and account administration for your organization.',
}

/** Role-specific lead line for the active dashboard module (operator-facing). */
export function moduleRoleIntro(module: ArmsModule, role: ArmsRole): string {
  switch (module) {
    case 'customerVehicle':
      if (role === 'technician') {
        return 'Review customer, vehicle, and service history context; creating or editing intake is limited to front-of-house roles.'
      }
      if (role === 'parts_team') {
        return 'Look up customers and vehicles to support parts identification and job context.'
      }
      if (role === 'finance' || role === 'finance_approver') {
        return 'Review customer and vehicle records to support billing and warranty workflows.'
      }
      if (role === 'service_advisor' || role === 'service_manager') {
        return 'Register customers and vehicles, search across branches, and maintain accurate service records.'
      }
      break
    case 'jobWorkshop':
      if (role === 'technician') {
        return 'View assigned work, update job progress, and follow workshop queues for your branch.'
      }
      if (role === 'service_advisor') {
        return 'Create and manage job cards, coordinate with the workshop, and keep customers informed.'
      }
      if (role === 'service_manager') {
        return 'Oversee job cards, assignments, throughput, and workshop priorities.'
      }
      if (role === 'parts_team') {
        return 'Monitor job and workshop context to align parts availability with active work.'
      }
      break
    case 'inventory':
      if (role === 'parts_team') {
        return 'Maintain the parts catalog, stock, transfers, and low-stock follow-up.'
      }
      if (role === 'technician') {
        return 'View parts and stock context to support job execution (catalog changes require parts or management roles).'
      }
      break
    case 'billing':
      if (role === 'finance' || role === 'finance_approver') {
        return 'Generate and manage invoices and warranty documentation with appropriate approvals.'
      }
      if (role === 'service_manager') {
        return 'Review billing and warranty context alongside service delivery.'
      }
      break
    case 'analytics':
      if (role === 'executive') {
        return 'Executive KPIs and cross-branch comparisons for performance and risk visibility.'
      }
      if (role === 'finance' || role === 'finance_approver') {
        return 'Financial and operational KPIs to support forecasting and controls.'
      }
      break
    case 'compliance':
      if (role === 'system_supervisor' || role === 'admin') {
        return 'Release gates, security posture, and full audit trails for governance and investigations.'
      }
      if (role === 'finance_approver') {
        return 'Review compliance gates and posture as part of controlled release and approval processes.'
      }
      break
    case 'staffAccounts':
      if (role === 'system_supervisor') {
        return 'Cross-branch staff visibility and account administration for the whole platform.'
      }
      if (role === 'admin') {
        return 'Branch-scoped staff directory and user administration.'
      }
      break
    default:
      break
  }
  return DEFAULT_BY_MODULE[module]
}
