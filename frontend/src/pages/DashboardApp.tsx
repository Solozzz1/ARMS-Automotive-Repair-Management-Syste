import { useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useArmsApp } from '../arms/useArmsApp'
import type { ArmsModule } from '../arms/rbac'
import { ApiStatusBanner } from '../arms/components/ApiStatusBanner'
import { AuthSessionBar } from '../arms/components/AuthSessionBar'
import { DashboardModulePanels } from './dashboard/DashboardModulePanels'
import { DashboardNav } from './dashboard/DashboardNav'
import {
  formatArmsRoleDisplay,
  getVisibleNavModules,
  normalizeSection,
} from './dashboard/dashboardConfig'

export function DashboardApp() {
  const vm = useArmsApp()
  const { section } = useParams<{ section?: string }>()
  const navigate = useNavigate()
  const r = vm.uiRole
  const dashboardModules = useMemo(() => getVisibleNavModules(r), [r])

  const fromUrl = normalizeSection(section)
  const selectedModule: ArmsModule | null =
    fromUrl && dashboardModules.some((m) => m.id === fromUrl)
      ? fromUrl
      : dashboardModules[0]?.id ?? null

  useEffect(() => {
    if (!dashboardModules.length) return
    const first = dashboardModules[0].id
    const pick =
      fromUrl && dashboardModules.some((m) => m.id === fromUrl) ? fromUrl : first
    if (section !== pick) {
      navigate(`/dashboard/${pick}`, { replace: true })
    }
  }, [section, fromUrl, dashboardModules, navigate])

  return (
    <main className="arms-shell dashboard-shell">
      <div className="dashboard-status-strip">
        <ApiStatusBanner apiHealth={vm.apiHealth} base={vm.base} />
      </div>
      <header className="dashboard-page-header">
        <div className="dashboard-page-copy">
          <p className="dashboard-eyebrow">ARMS control center</p>
          <h1>Operations dashboard</h1>
          <p className="dashboard-page-subtitle">
            Monitor customers, workshop flow, parts, billing, analytics, and compliance from one
            role-aware workspace.
          </p>
        </div>
        {vm.sessionUser && (
          <div className="dashboard-user-card" aria-label="Signed-in user context">
            <span className="dashboard-user-avatar" aria-hidden="true">
              {vm.sessionUser.userId.slice(0, 2).toUpperCase()}
            </span>
            <span>
              <strong>{formatArmsRoleDisplay(vm.sessionUser.role)}</strong>
              <small>Branch {vm.sessionUser.branchId}</small>
            </span>
          </div>
        )}
      </header>
      <div className="dashboard-account-card">
        <AuthSessionBar vm={vm} />
      </div>

      <DashboardNav
        modules={dashboardModules}
        selectedModule={selectedModule}
        onSelect={(id) => navigate(`/dashboard/${id}`)}
      />

      <DashboardModulePanels vm={vm} role={r} selectedModule={selectedModule} />
    </main>
  )
}
