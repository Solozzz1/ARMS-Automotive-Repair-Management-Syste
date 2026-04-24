import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

type ExtendedProps = Props & { canWrite: boolean }

export function CustomerVehicleSection({ vm, canWrite }: ExtendedProps) {
  return (
    <section className="intake">
      <h2>Customer and vehicle intake (Sprint 3)</h2>
      {!vm.hasApiKey && (
        <p className="hint">
          Sign in above, or set <code>VITE_ARMS_API_KEY</code> in <code>frontend/.env</code> to match{' '}
          <code>ARMS_API_KEY</code> on the backend (legacy mode), then reload.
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
