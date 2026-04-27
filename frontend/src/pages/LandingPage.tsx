import { Link } from 'react-router-dom'
import { LandingBrandStrip } from './landing/LandingBrandStrip'
import { LandingDealerGrid } from './landing/LandingDealerGrid'
import { LandingHero } from './landing/LandingHero'
import { LandingTrustPanel } from './landing/LandingTrustPanel'

export default function LandingPage() {
  return (
    <main className="arms-shell">
      <nav className="landing-topbar" aria-label="Site">
        <Link to="/login" className="landing-signin">
          Staff sign in
        </Link>
      </nav>

      <LandingHero />
      <LandingBrandStrip />
      <LandingTrustPanel />
      <LandingDealerGrid />

      <p className="dashboard-hint">
        Staff use <Link to="/login">sign in</Link> to open the operations dashboard. Each account
        sees only the modules and data allowed for their role and branch.
      </p>
    </main>
  )
}
