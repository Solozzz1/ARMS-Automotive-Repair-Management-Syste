import type { ArmsModule } from '../../arms/rbac'

export type DashboardNavItem = { id: ArmsModule; label: string }

type Props = {
  modules: DashboardNavItem[]
  selectedModule: ArmsModule | null
  onSelect: (id: ArmsModule) => void
}

export function DashboardNav({ modules, selectedModule, onSelect }: Props) {
  if (modules.length === 0) {
    return (
      <p className="hint" role="status">
        No dashboard modules are available for your current role. Contact an administrator if this
        is unexpected.
      </p>
    )
  }

  return (
    <nav className="dashboard-nav" aria-label="Dashboard pages">
      {modules.map((module) => (
        <button
          key={module.id}
          type="button"
          className={module.id === selectedModule ? 'active' : ''}
          aria-current={module.id === selectedModule ? 'page' : undefined}
          onClick={() => {
            onSelect(module.id)
          }}
        >
          <span className="dashboard-nav-orb" aria-hidden="true" />
          <span className="dashboard-nav-label">{module.label}</span>
        </button>
      ))}
    </nav>
  )
}
