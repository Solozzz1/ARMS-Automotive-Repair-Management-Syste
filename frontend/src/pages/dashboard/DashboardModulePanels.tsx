import { lazy, Suspense, useState } from 'react'
import { showArmsDevAuthNotes } from '../../arms/devUi'
import { canAccessModule, canPerformAction, type ArmsModule, type ArmsRole } from '../../arms/rbac'
import type { ArmsAppViewModel } from '../../arms/useArmsApp'
import { BillingSection } from '../../arms/components/BillingSection'
import { ComplianceSection } from '../../arms/components/ComplianceSection'
import { CustomerVehicleSection } from '../../arms/components/CustomerVehicleSection'
import { InventorySection } from '../../arms/components/InventorySection'
import { JobWorkshopSection } from '../../arms/components/JobWorkshopSection'
import { ModuleRoadmapSection } from '../../arms/components/ModuleRoadmapSection'
import { StaffAccountsSection } from '../../arms/components/StaffAccountsSection'
import { DashboardModuleHeader } from './DashboardModuleHeader'

const AnalyticsSection = lazy(async () => {
  const m = await import('../../arms/components/AnalyticsSection')
  return { default: m.AnalyticsSection }
})

const DASHBOARD_HINT_DISMISSED_KEY = 'arms_dashboard_hint_dismissed'

function DashboardWelcomeHint() {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DASHBOARD_HINT_DISMISSED_KEY) === '1'
    } catch {
      return false
    }
  })

  if (dismissed) return null

  return (
    <p className="dashboard-hint">
      Use the module tabs to open each area—customers and vehicles, workshop, parts, billing, analytics, compliance,
      and Staff when your role allows. When you sign in with a password, your role and branch appear under the page
      title.{' '}
      <button
        type="button"
        className="hint-dismiss"
        onClick={() => {
          try {
            sessionStorage.setItem(DASHBOARD_HINT_DISMISSED_KEY, '1')
          } catch {
            /* private mode */
          }
          setDismissed(true)
        }}
      >
        Dismiss
      </button>
    </p>
  )
}

type Props = {
  vm: ArmsAppViewModel
  role: ArmsRole | null
  selectedModule: ArmsModule | null
}

export function DashboardModulePanels({ vm, role: r, selectedModule }: Props) {
  return (
    <>
      <DashboardWelcomeHint />
      <DashboardModuleHeader module={selectedModule} role={r} />

      {selectedModule === 'customerVehicle' && (
        <CustomerVehicleSection vm={vm} canWrite={canPerformAction(r, 'customerVehicleWrite')} />
      )}
      {import.meta.env.VITE_SHOW_MODULE_ROADMAP === 'true' && (
        <details className="intake dashboard-panel dashboard-roadmap-drawer">
          <summary>Module delivery tracker (implementation roadmap)</summary>
          <ModuleRoadmapSection vm={vm} />
        </details>
      )}
      {selectedModule === 'jobWorkshop' && (
        <JobWorkshopSection
          vm={vm}
          canWrite={canPerformAction(r, 'jobCardWrite')}
          canTransition={canPerformAction(r, 'jobCardTransition')}
          canIssueParts={canPerformAction(r, 'jobCardPartIssue')}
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
        <BillingSection
          vm={vm}
          canReadBilling={canAccessModule(r, 'billing')}
          canWrite={canPerformAction(r, 'billingWrite')}
          canApproveInvoice={canPerformAction(r, 'billingApprove')}
          canWarrantyClaim={canPerformAction(r, 'warrantyClaimTransition')}
          viewerRole={r}
        />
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
      {vm.canUseAuthenticatedApi && !r && (
        <p className="hint" role="status">
          Your session does not include a recognizable role for this UI. Sign in with an account
          from the authentication panel above, or ask your administrator to verify your user role.
          {showArmsDevAuthNotes() && (
            <>
              {' '}
              For local API key mode, legacy env headers must include a valid{' '}
              <code>VITE_ARMS_ROLE</code> matching your test user.
            </>
          )}
        </p>
      )}
    </>
  )
}
