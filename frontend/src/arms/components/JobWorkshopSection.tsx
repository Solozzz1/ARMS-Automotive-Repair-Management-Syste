import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

type ExtendedProps = Props & { canWrite: boolean; canTransition: boolean }

export function JobWorkshopSection({ vm, canWrite, canTransition }: ExtendedProps) {
  return (
    <section className="intake">
      <h2>Job cards and workshop ops (Sprint 4)</h2>
      <p className="hint">Flow: create job card, assign technician and bay, then transition to in-progress.</p>
      {canWrite ? (
        <fieldset>
          <legend>Create job card</legend>
          <div className="grid">
            <label>
              Customer id
              <input value={vm.lastCustomerId} onChange={(e) => vm.setLastCustomerId(e.target.value)} />
            </label>
            <label>
              Vehicle plate (existing)
              <input value={vm.plate} onChange={(e) => vm.setPlate(e.target.value)} />
            </label>
            <label>
              Priority
              <select value={vm.jobPriority} onChange={(e) => vm.setJobPriority(e.target.value)}>
                <option value="low">low</option>
                <option value="normal">normal</option>
                <option value="high">high</option>
                <option value="critical">critical</option>
              </select>
            </label>
            <label>
              Complaint
              <input value={vm.complaint} onChange={(e) => vm.setComplaint(e.target.value)} />
            </label>
          </div>
          <div className="actions">
            <button type="button" onClick={() => void vm.createJobCard()}>
              Create job card
            </button>
          </div>
        </fieldset>
      ) : (
        <p className="hint">Your role can view workshop queues and cards, but cannot create job cards.</p>
      )}

      <fieldset>
        <legend>Assign and start</legend>
        <div className="grid">
          <label>
            Job card id
            <input value={vm.jobCardId} onChange={(e) => vm.setJobCardId(e.target.value)} />
          </label>
          <label>
            Technician id
            <input value={vm.technicianId} onChange={(e) => vm.setTechnicianId(e.target.value)} />
          </label>
          <label>
            Bay number
            <input value={vm.bayNumber} onChange={(e) => vm.setBayNumber(e.target.value)} />
          </label>
        </div>
        <div className="actions">
          {canTransition ? (
            <>
              <button type="button" onClick={() => void vm.assignJobCard()}>
                Assign
              </button>
              <button type="button" onClick={() => void vm.startJobCard()}>
                Move to in-progress
              </button>
            </>
          ) : (
            <p className="hint">Your role is read-only for assignment and status transitions.</p>
          )}
        </div>
      </fieldset>

      <fieldset>
        <legend>Search and dashboard</legend>
        <div className="grid">
          <label>
            Job query (card number/complaint)
            <input value={vm.jobSearchQ} onChange={(e) => vm.setJobSearchQ(e.target.value)} />
          </label>
        </div>
        <div className="actions">
          <button type="button" onClick={() => void vm.searchJobCards()}>
            Search job cards
          </button>
          <button type="button" onClick={() => void vm.loadWorkshopDashboard()}>
            Load workshop dashboard
          </button>
        </div>
        {vm.jobSearchHits.length > 0 && (
          <ul className="search-results">
            {vm.jobSearchHits.map((j) => (
              <li key={j.id}>
                <strong>{j.cardNumber}</strong> — {j.status} (id {j.id})
              </li>
            ))}
          </ul>
        )}
        {vm.dashboard && (
          <div className="hint">
            Active queue: {vm.dashboard.activeQueue.length} | In progress:{' '}
            {vm.dashboard.statusCounts.in_progress ?? 0} | Assigned: {vm.dashboard.statusCounts.assigned ?? 0}
          </div>
        )}
      </fieldset>
      {vm.jobCardErr && (
        <p className="msg error" role="alert">
          {vm.jobCardErr}
        </p>
      )}
      {vm.jobCardMsg && <p className="msg">{vm.jobCardMsg}</p>}
    </section>
  )
}
