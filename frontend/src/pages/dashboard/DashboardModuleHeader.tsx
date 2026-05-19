import type { ArmsModule, ArmsRole } from '../../arms/rbac'
import { moduleRoleIntro } from './dashboardRoleCopy'

type Props = {
  module: ArmsModule | null
  role: ArmsRole | null
}

export function DashboardModuleHeader({ module, role }: Props) {
  if (!module || !role) return null
  return <p className="dashboard-module-intro">{moduleRoleIntro(module, role)}</p>
}
