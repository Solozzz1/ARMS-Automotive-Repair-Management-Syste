import { quickFacts } from './landingData'

export function LandingTrustPanel() {
  return (
    <section className="trust-panel" aria-label="Croco Motors trust and operations overview">
      <div className="trust-copy">
        <h2>Built for High-Visibility Automotive Operations</h2>
        <p>
          This ARMS interface mirrors Croco Motors values: dependable service, strong workshop
          discipline, and seamless customer support across vehicle sales, maintenance, and parts.
        </p>
        <div className="quick-facts" role="list" aria-label="Operational quick facts">
          {quickFacts.map((fact) => (
            <span key={fact.label} role="listitem">
              <strong>{fact.value}</strong> {fact.label}
            </span>
          ))}
        </div>
      </div>
      <img src="/images%20(2).png" alt="Croco Motors service support" />
    </section>
  )
}
