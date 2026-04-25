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
            Dashboard branch
            <select
              value={vm.workshopBranchId}
              onChange={(e) => vm.setWorkshopBranchId(e.target.value)}
              aria-label="Workshop dashboard branch filter"
            >
              {vm.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Job sample limit (50–1000)
            <input
              value={vm.workshopSampleLimit}
              onChange={(e) => vm.setWorkshopSampleLimit(e.target.value)}
              inputMode="numeric"
            />
          </label>
          <label>
            Job query (card number/complaint)
            <input value={vm.jobSearchQ} onChange={(e) => vm.setJobSearchQ(e.target.value)} />
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={vm.workshopLive}
              onChange={(e) => vm.setWorkshopLive(e.target.checked)}
            />{' '}
            Live refresh (NDJSON stream; server interval from ARMS_NDJSON_STREAM_INTERVAL_MS)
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
          <div className="workshop-dashboard" data-testid="workshop-dashboard-full">
            <div className="hint">
              Totals: {vm.dashboard.totals?.activeCards ?? vm.dashboard.activeQueue.length} active /{' '}
              {vm.dashboard.totals?.allCards ?? '—'} sampled | Branch filter:{' '}
              {vm.dashboard.branchId ?? 'all (org-wide)'}
              {vm.dashboard.meta && (
                <>
                  {' '}
                  | API sample: {vm.dashboard.meta.jobRowsLoaded} job row(s) (limit{' '}
                  {vm.dashboard.meta.jobSampleLimit})
                </>
              )}
            </div>
            {vm.workshopUpdatedAt && (
              <p className="workshop-meta">Last refresh: {new Date(vm.workshopUpdatedAt).toLocaleString()}</p>
            )}
            <div className="workshop-dashboard-grid">
              <div data-testid="workshop-active-queue">
                <h3>Active queue</h3>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Job</th>
                      <th>Status</th>
                      <th>Bay</th>
                      <th>Tech</th>
                      <th>Age (min)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vm.dashboard.activeQueue.slice(0, 25).map((q) => (
                      <tr key={q.id}>
                        <td>
                          {q.cardNumber ?? `#${q.id}`}
                          <br />
                          <span className="hint">
                            {q.customerName} / {q.vehiclePlate}
                          </span>
                        </td>
                        <td>{q.status}</td>
                        <td>{q.bayNumber ?? '—'}</td>
                        <td>{q.technicianId ?? '—'}</td>
                        <td>{q.ageMinutes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div data-testid="workshop-bay-util">
                <h3>Bay utilisation</h3>
                <p className="hint">
                  {vm.dashboard.bayUtilization?.baysInUse ?? 0} bays in use / capacity{' '}
                  {vm.dashboard.bayUtilization?.capacity ?? '—'} (
                  {vm.dashboard.bayUtilization?.percent ?? 0}%)
                </p>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Bay</th>
                      <th>Active jobs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(vm.dashboard.bayUtilization?.perBay ?? []).map((b) => (
                      <tr key={b.bay}>
                        <td>{b.bay}</td>
                        <td>{b.load}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div data-testid="workshop-technicians">
                <h3>Technician load</h3>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Technician</th>
                      <th>Active cards</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(vm.dashboard.technicianWorkload ?? []).map((tw) => (
                      <tr key={tw.technicianId}>
                        <td>{tw.technicianId}</td>
                        <td>{tw.activeCards}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div data-testid="workshop-status-counts">
                <h3>Status counts</h3>
                <ul className="search-results">
                  {Object.entries(vm.dashboard.statusCounts).map(([k, v]) => (
                    <li key={k}>
                      <strong>{k}</strong>: {v}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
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
