import { showArmsDevAuthNotes } from '../devUi'
import type { ArmsAppViewModel } from '../useArmsApp'
import { Field } from '../ui/Field'
import { InlineAlert } from '../ui/InlineAlert'

type Props = { vm: ArmsAppViewModel }

type ExtendedProps = Props & { canWrite: boolean }

export function CustomerVehicleSection({ vm, canWrite }: ExtendedProps) {
  const devNotes = showArmsDevAuthNotes()
  return (
    <section className="intake dashboard-panel">
      <h2>Customer and vehicle intake</h2>
      {!vm.canUseAuthenticatedApi && (
        <>
          <p className="hint">
            Sign in using the account panel at the top of the dashboard, or ask your administrator if data does not
            load.
          </p>
          {devNotes && (
            <details className="auth-dev-details">
              <summary>Developer: SPA auth configuration</summary>
              <p className="hint">
                Enable legacy headers with <code>VITE_ARMS_USE_LEGACY_API_KEY_HEADERS=true</code> and{' '}
                <code>VITE_ARMS_API_KEY</code> matching backend <code>ARMS_API_KEY</code>, then reload.
              </p>
            </details>
          )}
        </>
      )}
      {vm.canUseAuthenticatedApi && (
        <>
          <p className="hint">Sample data includes HQ and BR-02 branches.</p>
          {canWrite ? (
            <>
              <fieldset>
                <legend>New customer</legend>
                <div className="grid">
                  <Field id="arms-cust-branch" label="Branch">
                    <select
                      id="arms-cust-branch"
                      value={vm.custBranchId}
                      onChange={(e) => vm.setCustBranchId(e.target.value)}
                      aria-invalid={Boolean(vm.intakeErr)}
                    >
                      {vm.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} — {b.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field id="arms-cust-name" label="Full name">
                    <input
                      id="arms-cust-name"
                      value={vm.fullName}
                      onChange={(e) => vm.setFullName(e.target.value)}
                      aria-invalid={Boolean(vm.intakeErr)}
                    />
                  </Field>
                  <Field id="arms-cust-phone" label="Phone">
                    <input
                      id="arms-cust-phone"
                      value={vm.phone}
                      onChange={(e) => vm.setPhone(e.target.value)}
                      inputMode="tel"
                      aria-invalid={Boolean(vm.intakeErr)}
                    />
                  </Field>
                  <Field id="arms-cust-email" label="Email (optional)">
                    <input
                      id="arms-cust-email"
                      type="email"
                      value={vm.email}
                      onChange={(e) => vm.setEmail(e.target.value)}
                      autoComplete="off"
                      aria-invalid={Boolean(vm.intakeErr)}
                    />
                  </Field>
                </div>
                <div className="actions">
                  <button type="button" onClick={() => void vm.createCustomer()}>
                    Create customer
                  </button>
                </div>
              </fieldset>

              <fieldset>
                <legend>New vehicle</legend>
                <div className="grid">
                  <Field id="arms-veh-cust-id" label="Customer id">
                    <input
                      id="arms-veh-cust-id"
                      value={vm.lastCustomerId}
                      onChange={(e) => vm.setLastCustomerId(e.target.value)}
                      placeholder="From last create"
                      inputMode="numeric"
                      aria-invalid={Boolean(vm.intakeErr)}
                    />
                  </Field>
                  <Field id="arms-veh-branch" label="Branch">
                    <select
                      id="arms-veh-branch"
                      value={vm.vehBranchId}
                      onChange={(e) => vm.setVehBranchId(e.target.value)}
                      aria-invalid={Boolean(vm.intakeErr)}
                    >
                      {vm.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} — {b.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field id="arms-veh-plate" label="Registration plate">
                    <input
                      id="arms-veh-plate"
                      value={vm.plate}
                      onChange={(e) => vm.setPlate(e.target.value)}
                      autoCapitalize="characters"
                      aria-invalid={Boolean(vm.intakeErr)}
                    />
                  </Field>
                  <Field id="arms-veh-vin" label="VIN (optional)">
                    <input
                      id="arms-veh-vin"
                      value={vm.vin}
                      onChange={(e) => vm.setVin(e.target.value)}
                      autoComplete="off"
                      aria-invalid={Boolean(vm.intakeErr)}
                    />
                  </Field>
                  <Field id="arms-veh-make" label="Make">
                    <input
                      id="arms-veh-make"
                      value={vm.make}
                      onChange={(e) => vm.setMake(e.target.value)}
                      aria-invalid={Boolean(vm.intakeErr)}
                    />
                  </Field>
                  <Field id="arms-veh-model" label="Model">
                    <input
                      id="arms-veh-model"
                      value={vm.model}
                      onChange={(e) => vm.setModel(e.target.value)}
                      aria-invalid={Boolean(vm.intakeErr)}
                    />
                  </Field>
                  <Field id="arms-veh-year" label="Year (optional)">
                    <input
                      id="arms-veh-year"
                      value={vm.year}
                      onChange={(e) => vm.setYear(e.target.value)}
                      inputMode="numeric"
                      aria-invalid={Boolean(vm.intakeErr)}
                    />
                  </Field>
                </div>
                <div className="actions">
                  <button type="button" onClick={() => void vm.createVehicle()}>
                    Create vehicle
                  </button>
                </div>
              </fieldset>

              <fieldset>
                <legend>Update existing vehicle</legend>
                <div className="grid">
                  <Field id="arms-edit-veh-id" label="Vehicle id">
                    <input
                      id="arms-edit-veh-id"
                      value={vm.editVehicleId}
                      onChange={(e) => vm.setEditVehicleId(e.target.value)}
                      inputMode="numeric"
                      aria-invalid={Boolean(vm.intakeErr)}
                    />
                  </Field>
                </div>
                <div className="actions">
                  <button type="button" onClick={() => void vm.loadVehicleForEdit()}>
                    Load vehicle into form
                  </button>
                  <button type="button" onClick={() => void vm.updateVehicle()}>
                    Save vehicle changes
                  </button>
                </div>
              </fieldset>
            </>
          ) : (
            <p className="hint">
              Your role can view customer and vehicle data here; creating or editing records requires a service advisor
              or manager (or administrator). Contact your supervisor if you need different access.
            </p>
          )}

          {vm.intakeErr ? <InlineAlert kind="error">{vm.intakeErr}</InlineAlert> : null}
          {vm.intakeMsg ? <InlineAlert kind="success">{vm.intakeMsg}</InlineAlert> : null}

          <fieldset>
            <legend>Cross-branch customer search</legend>
            <div className="grid">
              <Field id="arms-cust-search-q" label="Query (name or phone)">
                <input
                  id="arms-cust-search-q"
                  value={vm.searchQ}
                  onChange={(e) => vm.setSearchQ(e.target.value)}
                  aria-invalid={Boolean(vm.intakeErr)}
                />
              </Field>
            </div>
            <div className="actions">
              <button type="button" onClick={() => void vm.runSearch()}>
                Search
              </button>
            </div>
            {vm.searchHits.length > 0 && (
              <ul className="search-results">
                {vm.searchHits.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="search-hit-select"
                      onClick={() => vm.selectCustomerFromSearch(c)}
                    >
                      <strong>{c.fullName}</strong> — {c.phone}
                      {c.branch ? ` (${c.branch.code})` : ''} — id {c.id}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>

          <fieldset>
            <legend>Retrieve customer record</legend>
            <p className="hint">Load a full customer profile including vehicles on file.</p>
            {devNotes && (
              <p className="hint">
                API: <code>GET /api/v1/customers/:id</code> (nested vehicles).
              </p>
            )}
            <div className="grid">
              <Field id="arms-cust-profile-id" label="Customer id">
                <input
                  id="arms-cust-profile-id"
                  value={vm.profileCustomerId}
                  onChange={(e) => vm.setProfileCustomerId(e.target.value)}
                  placeholder="From search, last create, or type id"
                  inputMode="numeric"
                  aria-invalid={Boolean(vm.intakeErr)}
                />
              </Field>
            </div>
            <div className="actions">
              <button type="button" onClick={() => void vm.loadCustomerDetail()}>
                Load full customer
              </button>
              {canWrite && (
                <button type="button" onClick={() => void vm.updateCustomer()}>
                  Save customer changes
                </button>
              )}
            </div>
            {vm.customerDetail && (
              <div className="panel" data-testid="customer-detail-panel">
                <p>
                  <strong>{vm.customerDetail.fullName}</strong> — {vm.customerDetail.phone}
                  {vm.customerDetail.email ? ` — ${vm.customerDetail.email}` : ''}
                  {vm.customerDetail.branch ? ` — ${vm.customerDetail.branch.code}` : ''} — id{' '}
                  {vm.customerDetail.id}
                </p>
                <h3 className="dashboard-subheading">Vehicles on file</h3>
                {(vm.customerDetail.vehicles?.length ?? 0) === 0 ? (
                  <p className="hint">No vehicles yet.</p>
                ) : (
                  <ul className="search-results">
                    {vm.customerDetail.vehicles!.map((v) => (
                      <li key={v.id}>
                        <strong>{v.registrationPlate}</strong> — {v.make} {v.model}
                        {v.branch ? ` (${v.branch.code})` : ''} — vehicle id {v.id}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend>Cross-branch profile and service history</legend>
            <p className="hint">
              After you have a touchpoint at your branch, service history lists job cards from every branch for that
              customer; invoice and warranty line detail still follow finance branch rules.
            </p>
            <div className="grid">
              <Field id="arms-cust-hist-profile-id" label="Customer id (profile / history)">
                <input
                  id="arms-cust-hist-profile-id"
                  value={vm.profileCustomerId}
                  onChange={(e) => vm.setProfileCustomerId(e.target.value)}
                  placeholder="Same id as above, or from search"
                  inputMode="numeric"
                  aria-invalid={Boolean(vm.intakeErr)}
                />
              </Field>
              <Field id="arms-cust-hist-veh-id" label="Vehicle id (optional — vehicle-scoped history)">
                <input
                  id="arms-cust-hist-veh-id"
                  value={vm.historyVehicleId}
                  onChange={(e) => vm.setHistoryVehicleId(e.target.value)}
                  placeholder="From profile vehicles list"
                  inputMode="numeric"
                  aria-invalid={Boolean(vm.intakeErr)}
                />
              </Field>
            </div>
            <div className="actions">
              <button type="button" onClick={() => void vm.loadCrossBranchProfile()}>
                Load cross-branch profile
              </button>
              <button type="button" onClick={() => void vm.loadCustomerServiceHistory()}>
                Load customer service history
              </button>
              <button type="button" onClick={() => void vm.loadVehicleServiceHistory()}>
                Load vehicle service history
              </button>
            </div>
            {vm.crossBranchProfile && (
              <div className="panel cross-branch-profile" data-testid="cross-branch-profile">
                <p>
                  <strong>{vm.crossBranchProfile.customer.fullName}</strong> —{' '}
                  {vm.crossBranchProfile.customer.phone}
                  {vm.crossBranchProfile.customer.branch
                    ? ` — home branch ${vm.crossBranchProfile.customer.branch.code}`
                    : ''}
                </p>
                <p className="hint">
                  Registered branches:{' '}
                  {vm.crossBranchProfile.registeredBranches.map((b) => b.code).join(', ')}
                </p>
                <ul className="search-results">
                  {vm.crossBranchProfile.vehicles.map((v) => (
                    <li key={v.id}>
                      <strong>{v.registrationPlate}</strong> — {v.make} {v.model}
                      {v.branch ? ` (${v.branch.code})` : ''} — vehicle id {v.id}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {vm.serviceHistory && vm.serviceHistory.timeline.length > 0 && (
              <div className="service-history" data-testid="service-history-timeline">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Branch</th>
                      <th>Job</th>
                      <th>Status</th>
                      <th>Vehicle</th>
                      <th>Invoice / warranty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vm.serviceHistory.timeline.map((row) => (
                      <tr key={row.jobCard.id}>
                        <td>{new Date(row.occurredAt).toLocaleString()}</td>
                        <td>
                          <span className="branch-badge">{row.jobCard.branchCode}</span>
                        </td>
                        <td>
                          {row.jobCard.cardNumber ?? `#${row.jobCard.id}`}
                        </td>
                        <td>{row.jobCard.status}</td>
                        <td>{row.jobCard.vehiclePlate}</td>
                        <td>
                          {row.invoice && 'restricted' in row.invoice
                            ? 'Invoice (restricted)'
                            : row.invoice
                              ? `${row.invoice.invoiceNumber} (${row.invoice.total})`
                              : '—'}
                          <br />
                          {row.warranty && 'restricted' in row.warranty
                            ? 'Warranty (restricted)'
                            : row.warranty
                              ? row.warranty.packageReference
                              : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </fieldset>
        </>
      )}
    </section>
  )
}
