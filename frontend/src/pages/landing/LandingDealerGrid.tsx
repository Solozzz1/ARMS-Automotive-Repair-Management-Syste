import { dealershipHighlights } from './landingData'

export function LandingDealerGrid() {
  return (
    <section className="dealer-grid" aria-label="Dealership highlights">
      {dealershipHighlights.map((item) => (
        <article key={item.name} className="dealer-card">
          <h2>{item.name}</h2>
          <p>{item.description}</p>
        </article>
      ))}
    </section>
  )
}
