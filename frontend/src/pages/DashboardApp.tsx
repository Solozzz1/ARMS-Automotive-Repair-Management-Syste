import { useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useArmsApp } from '../arms/useArmsApp'
import type { ArmsModule } from '../arms/rbac'
import { ApiStatusBanner } from '../arms/components/ApiStatusBanner'
import { AuthSessionBar } from '../arms/components/AuthSessionBar'
import { DashboardModulePanels } from './dashboard/DashboardModulePanels'
import { DashboardNav } from './dashboard/DashboardNav'
import { getVisibleNavModules, normalizeSection } from './dashboard/dashboardConfig'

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
    <main className="arms-shell">
      <ApiStatusBanner apiHealth={vm.apiHealth} base={vm.base} />
      <AuthSessionBar vm={vm} />

      <DashboardNav
        modules={dashboardModules}
        selectedModule={selectedModule}
        onSelect={(id) => navigate(`/dashboard/${id}`)}
      />

      <DashboardModulePanels vm={vm} role={r} selectedModule={selectedModule} />
    </main>
  )
}
