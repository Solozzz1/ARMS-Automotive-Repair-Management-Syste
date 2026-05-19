import { Navigate, Outlet } from 'react-router-dom'
import { ArmsAppProvider } from '../arms/useArmsApp'
import { hasDashboardCredential } from './dashboardAuth'

export function DashboardGate() {
  if (!hasDashboardCredential()) {
    return <Navigate to="/login" replace />
  }
  return (
    <ArmsAppProvider>
      <Outlet />
    </ArmsAppProvider>
  )
}
