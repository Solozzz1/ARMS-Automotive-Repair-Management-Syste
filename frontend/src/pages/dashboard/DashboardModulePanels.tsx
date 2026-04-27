import { lazy, Suspense } from 'react'
import { canPerformAction, type ArmsModule, type ArmsRole } from '../../arms/rbac'
import type { ArmsAppViewModel } from '../../arms/useArmsApp'
import { BillingSection } from '../../arms/components/BillingSection'
import { ComplianceSection } from '../../arms/components/ComplianceSection'
import { CustomerVehicleSection } from '../../arms/components/CustomerVehicleSection'
import { InventorySection } from '../../arms/components/InventorySection'
import { JobWorkshopSection } from '../../arms/components/JobWorkshopSection'
import { ModuleRoadmapSection } from '../../arms/components/ModuleRoadmapSection'
import { StaffAccountsSection } from '../../arms/components/StaffAccountsSection'

const AnalyticsSection = lazy(async () => {
  const m = await import('../../arms/components/AnalyticsSection')
  return { default: m.AnalyticsSection }
})

type Props = {
  vm: ArmsAppViewModel
  role: ArmsRole | null
  selectedModule: ArmsModule | null
}

export function DashboardModulePanels({ vm, role: r, selectedModule }: Props) {
  return (
    <>
      <p className="dashboard-hint">
        Use the module tabs to manage customer records, workshop throughput, stock control,
        invoicing, compliance checks, and performance insights in one unified workspace.
      </p>

      {selectedModule === 'customerVehicle' && (
        <CustomerVehicleSection vm={vm} canWrite={canPerformAction(r, 'customerVehicleWrite')} />
      )}
      <ModuleRoadmapSection vm={vm} />
      {selectedModule === 'jobWorkshop' && (
        <JobWorkshopSection
          vm={vm}
          canWrite={canPerformAction(r, 'jobCardWrite')}
          canTransition={canPerformAction(r, 'jobCardTransition')}
        />
      )}
      {selectedModule === 'inventory' && (
        <InventorySection
          vm={vm}
          canWrite={canPerformAction(r, 'inventoryWrite')}
          canApproveTransfer={canPerformAction(r, 'inventoryTransferApprove')}
        />
      )}
      {selectedModule === 'billing' && (
        <BillingSection vm={vm} canWrite={canPerformAction(r, 'billingWrite')} />
      )}
      {selectedModule === 'analytics' && (
        <Suspense fallback={<p className="hint">Loading analytics…</p>}>
          <AnalyticsSection vm={vm} />
        </Suspense>
      )}
      {selectedModule === 'compliance' && <ComplianceSection vm={vm} />}
      {selectedModule === 'staffAccounts' && (
        <StaffAccountsSection
          vm={vm}
          canWrite={canPerformAction(r, 'staffAccountsWrite')}
        />
      )}
      {vm.hasApiKey && !r && (
        <p className="hint" role="status">
          Sign in with JWT, or set <code>VITE_ARMS_USE_LEGACY_API_KEY_HEADERS=true</code>,{' '}
          <code>VITE_ARMS_API_KEY</code>, and <code>VITE_ARMS_ROLE</code> so module panels match your
          account.
        </p>
      )}
    </>
  )
}
