import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

type ExtendedProps = Props & { canWrite: boolean }

export function CustomerVehicleSection({ vm, canWrite }: ExtendedProps) {
  return (
    <section className="intake">
      <h2>Customer and vehicle intake (Sprint 3)</h2>
      {!vm.hasApiKey && (
        <p className="hint">
          Sign in with JWT (or use the inline auth panel), or enable legacy headers:{' '}
          <code>VITE_ARMS_USE_LEGACY_API_KEY_HEADERS=true</code> and <code>VITE_ARMS_API_KEY</code>{' '}
          matching backend <code>ARMS_API_KEY</code>, then reload.
        </p>
      )}
      {vm.hasApiKey && (
        <>
          <p className="hint">
            Uses versioned API with auth headers. Seed branches include HQ (id 1) and BR-02 (id 2).
          </p>
          {canWrite ? (
            <>
              <fieldset>
                <legend>New customer</legend>
                <div className="grid">
                  <label>
                    Branch
                    <select value={vm.custBranchId} onChange={(e) => vm.setCustBranchId(e.target.value)}>
                      {vm.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} — {b.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Full name
                    <input value={vm.fullName} onChange={(e) => vm.setFullName(e.target.value)} />
                  </label>
                  <label>
                    Phone
                    <input value={vm.phone} onChange={(e) => vm.setPhone(e.target.value)} />
                  </label>
                  <label>
                    Email (optional)
                    <input value={vm.email} onChange={(e) => vm.setEmail(e.target.value)} />
                  </label>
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
                  <label>
                    Customer id
                    <input
                      value={vm.lastCustomerId}
                      onChange={(e) => vm.setLastCustomerId(e.target.value)}
                      placeholder="From last create"
                    />
                  </label>
                  <label>
                    Branch
                    <select value={vm.vehBranchId} onChange={(e) => vm.setVehBranchId(e.target.value)}>
                      {vm.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} — {b.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Registration plate
                    <input value={vm.plate} onChange={(e) => vm.setPlate(e.target.value)} />
                  </label>
                  <label>
                    VIN (optional)
                    <input value={vm.vin} onChange={(e) => vm.setVin(e.target.value)} />
                  </label>
                  <label>
                    Make
                    <input value={vm.make} onChange={(e) => vm.setMake(e.target.value)} />
                  </label>
                  <label>
                    Model
                    <input value={vm.model} onChange={(e) => vm.setModel(e.target.value)} />
                  </label>
                  <label>
                    Year (optional)
                    <input value={vm.year} onChange={(e) => vm.setYear(e.target.value)} />
                  </label>
                </div>
                <div className="actions">
                  <button type="button" onClick={() => void vm.createVehicle()}>
                    Create vehicle
                  </button>
                </div>
              </fieldset>
            </>
          ) : (
            <p className="hint">Your role is read-only for customer and vehicle intake changes.</p>
          )}

          <fieldset>
            <legend>Cross-branch customer search</legend>
            <div className="grid">
              <label>
                Query (name or phone)
                <input value={vm.searchQ} onChange={(e) => vm.setSearchQ(e.target.value)} />
              </label>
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
                    <strong>{c.fullName}</strong> — {c.phone}
                    {c.branch ? ` (${c.branch.code})` : ''} — id {c.id}
                  </li>
                ))}
              </ul>
            )}
          </fieldset>

          <fieldset>
            <legend>Retrieve customer record</legend>
            <p className="hint">
              Loads <code>GET /customers/:id</code> with nested vehicles (register/update via API; this is the
              guided retrieve path for objective 1).
            </p>
            <div className="grid">
              <label>
                Customer id
                <input
                  value={vm.profileCustomerId}
                  onChange={(e) => vm.setProfileCustomerId(e.target.value)}
                  placeholder="From search, last create, or type id"
                />
              </label>
            </div>
            <div className="actions">
              <button type="button" onClick={() => void vm.loadCustomerDetail()}>
                Load full customer
              </button>
            </div>
            {vm.customerDetail && (
              <div className="panel" data-testid="customer-detail-panel">
                <p>
                  <strong>{vm.customerDetail.fullName}</strong> — {vm.customerDetail.phone}
                  {vm.customerDetail.email ? ` — ${vm.customerDetail.email}` : ''}
                  {vm.customerDetail.branch ? ` — ${vm.customerDetail.branch.code}` : ''} — id{' '}
                  {vm.customerDetail.id}
                </p>
                <h3 className="hint" style={{ marginTop: '10px' }}>
                  Vehicles on file
                </h3>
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
            <div className="grid">
              <label>
                Customer id (profile / history)
                <input
                  value={vm.profileCustomerId}
                  onChange={(e) => vm.setProfileCustomerId(e.target.value)}
                  placeholder="Same id as above, or from search"
                />
              </label>
              <label>
                Vehicle id (optional — vehicle-scoped history)
                <input
                  value={vm.historyVehicleId}
                  onChange={(e) => vm.setHistoryVehicleId(e.target.value)}
                  placeholder="From profile vehicles list"
                />
              </label>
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
      {vm.intakeErr && (
        <p className="msg error" role="alert">
          {vm.intakeErr}
        </p>
      )}
      {vm.intakeMsg && <p className="msg">{vm.intakeMsg}</p>}
    </section>
  )
}
