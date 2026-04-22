import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

export function ModuleRoadmapSection({ vm }: Props) {
  return (
    <section>
      <h2>Module Delivery Tracker</h2>
      <ul className="modules">
        {vm.roadmap.map((item) => (
          <li key={item.module}>
            <div className="row">
              <strong>{item.module}</strong>
              <span>{item.sprintWindow}</span>
              <span className={`badge ${item.status}`}>{item.status}</span>
            </div>
            <p>{item.notes}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
