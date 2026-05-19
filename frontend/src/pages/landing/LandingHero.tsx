import { crocoServicePillars } from './landingData'

export function LandingHero() {
  return (
    <header className="hero">
      <div className="hero-overlay">
        <img className="hero-logo" src="/logo01.png" alt="Croco Motors logo" />
        <p className="hero-kicker">Zimbabwe's Trusted Automotive Partner Since 1988</p>
        <h1>Automotive Repair Management System (ARMS)</h1>
        <p className="subtitle">
          A modern operations cockpit inspired by Croco Motors service excellence, built for sales,
          workshop, inventory, billing, analytics, and compliance teams.
        </p>
        <div className="hero-actions" role="list" aria-label="Primary services">
          {crocoServicePillars.map((pillar) => (
            <span key={pillar} role="listitem">
              {pillar}
            </span>
          ))}
        </div>
      </div>
    </header>
  )
}
