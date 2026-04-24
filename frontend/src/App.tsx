import { useEffect, useMemo, useState } from 'react'
import { useArmsApp } from './arms/useArmsApp'
import { canAccessModule, canPerformAction, type ArmsModule } from './arms/rbac'
import { AnalyticsSection } from './arms/components/AnalyticsSection'
import { ApiStatusBanner } from './arms/components/ApiStatusBanner'
import { AuthSessionBar } from './arms/components/AuthSessionBar'
import { BillingSection } from './arms/components/BillingSection'
import { ComplianceSection } from './arms/components/ComplianceSection'
import { CustomerVehicleSection } from './arms/components/CustomerVehicleSection'
import { InventorySection } from './arms/components/InventorySection'
import { JobWorkshopSection } from './arms/components/JobWorkshopSection'
import { ModuleRoadmapSection } from './arms/components/ModuleRoadmapSection'
import './App.css'

function parsePageFromUrl(): ArmsModule | null {
  if (typeof window === 'undefined') return null
  const hash = window.location.hash ?? ''
  const match = hash.match(/^#\/dashboard\/([^/?#]+)/)
  const raw = match?.[1]
  if (!raw) return null
  const allowed: ArmsModule[] = [
    'customerVehicle',
    'jobWorkshop',
    'inventory',
    'billing',
    'analytics',
    'compliance',
  ]
  return (allowed as readonly string[]).includes(raw) ? (raw as ArmsModule) : null
}

function pushPageToUrl(page: ArmsModule): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  url.hash = `/dashboard/${page}`
  window.history.pushState({}, '', url.toString())
}

function replacePageInUrl(page: ArmsModule): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  url.hash = `/dashboard/${page}`
  window.history.replaceState({}, '', url.toString())
}

function App() {
  const vm = useArmsApp()
  const r = vm.uiRole
  const dashboardModules = useMemo(
    () =>
      ([
        { id: 'customerVehicle', label: 'Customer & Vehicle' },
        { id: 'jobWorkshop', label: 'Job Cards & Workshop' },
        { id: 'inventory', label: 'Inventory & Parts' },
        { id: 'billing', label: 'Billing & Warranty' },
        { id: 'analytics', label: 'Analytics' },
        { id: 'compliance', label: 'Compliance' },
      ] as const).filter((m) => canAccessModule(r, m.id)),
    [r],
  )
  const [activeModule, setActiveModule] = useState<ArmsModule | null>(() => parsePageFromUrl())
  const selectedModule: ArmsModule | null =
    activeModule && dashboardModules.some((m) => m.id === activeModule)
      ? activeModule
      : dashboardModules[0]?.id ?? null

  useEffect(() => {
    const onPopState = () => {
      setActiveModule(parsePageFromUrl())
    }
    window.addEventListener('popstate', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
    }
  }, [])

  useEffect(() => {
    if (!selectedModule) return
    const currentPage = parsePageFromUrl()
    if (currentPage !== selectedModule) {
      replacePageInUrl(selectedModule)
    }
  }, [selectedModule])

  return (
    <main className="arms-shell">
      <header>
        <h1>Automotive Repair Management System (ARMS)</h1>
        <p className="subtitle">Guide-aligned execution baseline for backend and frontend delivery.</p>
      </header>

      <ApiStatusBanner apiHealth={vm.apiHealth} base={vm.base} />

      <AuthSessionBar vm={vm} />
      {dashboardModules.length > 0 && (
        <nav className="dashboard-nav" aria-label="Dashboard pages">
          {dashboardModules.map((module) => (
            <button
              key={module.id}
              type="button"
              className={module.id === selectedModule ? 'active' : ''}
              onClick={() => {
                setActiveModule(module.id)
                pushPageToUrl(module.id)
              }}
            >
              {module.label}
            </button>
          ))}
        </nav>
      )}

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
      {selectedModule === 'analytics' && <AnalyticsSection vm={vm} />}
      {selectedModule === 'compliance' && <ComplianceSection vm={vm} />}
      {vm.hasApiKey && !r && (
        <p className="hint" role="status">
          Sign in or configure <code>VITE_ARMS_API_KEY</code> and <code>VITE_ARMS_ROLE</code> to enable module panels for your account.
        </p>
      )}
    </main>
  )
}

export default App
