import type { ArmsAppViewModel } from '../useArmsApp'
import { Field } from '../ui/Field'
import { InlineAlert } from '../ui/InlineAlert'

type Props = { vm: ArmsAppViewModel }

type ExtendedProps = Props & { canWrite: boolean; canTransition: boolean }

export function JobWorkshopSection({ vm, canWrite, canTransition }: ExtendedProps) {
  return (
    <section className="intake dashboard-panel workshop-module">
      <h2>Job cards and workshop</h2>
      <p className="hint">
        Open or create a job card, assign a technician and bay when you have access, then move eligible jobs to in
        progress.
      </p>
      {canWrite ? (
        <fieldset>
          <legend>Create job card</legend>
          <div className="grid">
            <Field id="arms-job-cust-id" label="Customer id">
              <input
                id="arms-job-cust-id"
                value={vm.lastCustomerId}
                onChange={(e) => vm.setLastCustomerId(e.target.value)}
                inputMode="numeric"
                aria-invalid={Boolean(vm.jobCardErr)}
              />
            </Field>
            <Field id="arms-job-plate" label="Vehicle plate (existing)">
              <input
                id="arms-job-plate"
                value={vm.plate}
                onChange={(e) => vm.setPlate(e.target.value)}
                aria-invalid={Boolean(vm.jobCardErr)}
              />
            </Field>
            <Field id="arms-job-priority" label="Priority">
              <select
                id="arms-job-priority"
                value={vm.jobPriority}
                onChange={(e) => vm.setJobPriority(e.target.value)}
                aria-invalid={Boolean(vm.jobCardErr)}
              >
                <option value="low">low</option>
                <option value="normal">normal</option>
                <option value="high">high</option>
                <option value="critical">critical</option>
              </select>
            </Field>
            <Field id="arms-job-complaint" label="Complaint">
              <input
                id="arms-job-complaint"
                value={vm.complaint}
                onChange={(e) => vm.setComplaint(e.target.value)}
                aria-invalid={Boolean(vm.jobCardErr)}
              />
            </Field>
          </div>
          <div className="actions">
            <button type="button" onClick={() => void vm.createJobCard()}>
              Create job card
            </button>
          </div>
        </fieldset>
      ) : (
        <p className="hint">
          You can view workshop queues and job cards but cannot create new cards. Ask a service advisor or manager if
          you need that ability.
        </p>
      )}

      <fieldset>
        <legend>Assign and start</legend>
        {vm.workshopDirectory ? (
          <datalist id="arms-tech-datalist">
            {vm.workshopDirectory.technicianIdsRecent.map((id) => (
              <option key={id} value={id} />
            ))}
          </datalist>
        ) : null}
        {vm.workshopDirectory ? (
          <datalist id="arms-bay-datalist">
            {vm.workshopDirectory.bayOptions.map((o) => (
              <option key={o.value} value={o.value} label={o.label} />
            ))}
          </datalist>
        ) : null}
        <div className="grid">
          <Field id="arms-job-card-id" label="Job card id">
            <input
              id="arms-job-card-id"
              value={vm.jobCardId}
              onChange={(e) => vm.setJobCardId(e.target.value)}
              inputMode="numeric"
              aria-invalid={Boolean(vm.jobCardErr)}
            />
          </Field>
          <Field id="arms-job-tech" label="Technician id">
            <input
              id="arms-job-tech"
              list={vm.workshopDirectory ? 'arms-tech-datalist' : undefined}
              value={vm.technicianId}
              onChange={(e) => vm.setTechnicianId(e.target.value)}
              aria-invalid={Boolean(vm.jobCardErr)}
            />
          </Field>
          <Field id="arms-job-bay" label="Bay number">
            <input
              id="arms-job-bay"
              list={vm.workshopDirectory ? 'arms-bay-datalist' : undefined}
              value={vm.bayNumber}
              onChange={(e) => vm.setBayNumber(e.target.value)}
              aria-invalid={Boolean(vm.jobCardErr)}
            />
          </Field>
        </div>
        <div className="actions">
          {canWrite && (
            <button type="button" onClick={() => void vm.assignJobCard()}>
              Assign
            </button>
          )}
          {canTransition && (
            <button type="button" onClick={() => void vm.startJobCard()}>
              Move to in-progress
            </button>
          )}
          {!canWrite && !canTransition && (
            <p className="hint">
              Assignments need intake permissions (service advisor, manager, or admin). Moving jobs to in progress is
              limited to workshop leads, technicians, or administrators.
            </p>
          )}
          {canWrite && !canTransition && (
            <p className="hint">
              Your role can assign jobs; starting work is done by technicians or workshop leads.
            </p>
          )}
          {!canWrite && canTransition && (
            <p className="hint">
              Assignment is done by service intake staff; you can update status when the job is assigned to you.
            </p>
          )}
        </div>
      </fieldset>

      {vm.jobCardErr ? <InlineAlert kind="error">{vm.jobCardErr}</InlineAlert> : null}
      {vm.jobCardMsg ? <InlineAlert kind="success">{vm.jobCardMsg}</InlineAlert> : null}

      <fieldset>
        <legend>Search and dashboard</legend>
        <div className="grid">
          <Field id="arms-workshop-branch" label="Dashboard branch">
            <select
              id="arms-workshop-branch"
              value={vm.workshopBranchId}
              onChange={(e) => vm.setWorkshopBranchId(e.target.value)}
              aria-label="Workshop dashboard branch filter"
              aria-invalid={Boolean(vm.jobCardErr)}
            >
              {vm.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="arms-workshop-limit" label="Job sample limit (50–1000)">
            <input
              id="arms-workshop-limit"
              value={vm.workshopSampleLimit}
              onChange={(e) => vm.setWorkshopSampleLimit(e.target.value)}
              inputMode="numeric"
              aria-invalid={Boolean(vm.jobCardErr)}
            />
          </Field>
          <Field id="arms-job-search-q" label="Job query (card number / complaint)">
            <input
              id="arms-job-search-q"
              value={vm.jobSearchQ}
              onChange={(e) => vm.setJobSearchQ(e.target.value)}
              aria-invalid={Boolean(vm.jobCardErr)}
            />
          </Field>
          <label className="checkbox-inline" htmlFor="arms-workshop-live">
            <input
              id="arms-workshop-live"
              type="checkbox"
              checked={vm.workshopLive}
              onChange={(e) => vm.setWorkshopLive(e.target.checked)}
            />{' '}
            Live refresh (polls the server for dashboard updates when enabled)
          </label>
        </div>
        <div className="actions">
          <button type="button" onClick={() => void vm.searchJobCards()}>
            Search job cards
          </button>
          <button type="button" onClick={() => void vm.loadWorkshopDashboard()}>
            Load workshop dashboard
          </button>
          <button type="button" onClick={() => void vm.loadWorkshopDirectory()}>
            Load technician and bay suggestions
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
    </section>
  )
}
