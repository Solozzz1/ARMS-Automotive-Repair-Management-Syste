import { useArmsApp } from './arms/useArmsApp'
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

function App() {
  const vm = useArmsApp()

  return (
    <main className="arms-shell">
      <header>
        <h1>Automotive Repair Management System (ARMS)</h1>
        <p className="subtitle">Guide-aligned execution baseline for backend and frontend delivery.</p>
      </header>

      <ApiStatusBanner apiHealth={vm.apiHealth} base={vm.base} />

      <AuthSessionBar vm={vm} />
      <CustomerVehicleSection vm={vm} />
      <ModuleRoadmapSection vm={vm} />
      <JobWorkshopSection vm={vm} />
      <InventorySection vm={vm} />
      <BillingSection vm={vm} />
      <AnalyticsSection vm={vm} />
      <ComplianceSection vm={vm} />
    </main>
  )
}

export default App
