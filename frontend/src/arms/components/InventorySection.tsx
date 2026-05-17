import type { ArmsAppViewModel } from '../useArmsApp'
import { Field } from '../ui/Field'
import { InlineAlert } from '../ui/InlineAlert'

type Props = { vm: ArmsAppViewModel }

type ExtendedProps = Props & { canWrite: boolean; canApproveTransfer: boolean }

export function InventorySection({ vm, canWrite, canApproveTransfer }: ExtendedProps) {
  return (
    <section className="intake dashboard-panel">
      <h2>Inventory and parts</h2>
      <p className="hint">
        Typical flow: add or update parts, maintain branch stock, request inter-branch transfers, then approve and
        complete transfers when permitted.
      </p>
      {vm.lowStockAlerts.length > 0 && (
        <div className="alerts-banner" role="status" data-testid="low-stock-alerts-banner">
          <strong>Low stock: {vm.lowStockAlerts.length} SKU(s)</strong> — review reorder and transfers. Alerts refresh
          with inventory load or live mode.
        </div>
      )}

      <fieldset>
        <legend>Part and stock</legend>
        <div className="grid">
          <Field id="arms-inv-part-num" label="Part number">
            <input
              id="arms-inv-part-num"
              value={vm.partNumber}
              onChange={(e) => vm.setPartNumber(e.target.value)}
              aria-invalid={Boolean(vm.inventoryErr)}
            />
          </Field>
          <Field id="arms-inv-part-name" label="Part name">
            <input
              id="arms-inv-part-name"
              value={vm.partName}
              onChange={(e) => vm.setPartName(e.target.value)}
              aria-invalid={Boolean(vm.inventoryErr)}
            />
          </Field>
          <Field id="arms-inv-part-id" label="Part id">
            <input
              id="arms-inv-part-id"
              value={vm.partId}
              onChange={(e) => vm.setPartId(e.target.value)}
              inputMode="numeric"
              aria-invalid={Boolean(vm.inventoryErr)}
            />
          </Field>
          <Field id="arms-inv-branch" label="Branch">
            <select
              id="arms-inv-branch"
              value={vm.vehBranchId}
              onChange={(e) => vm.setVehBranchId(e.target.value)}
              aria-invalid={Boolean(vm.inventoryErr)}
            >
              {vm.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="arms-inv-qty" label="Quantity">
            <input
              id="arms-inv-qty"
              value={vm.stockQty}
              onChange={(e) => vm.setStockQty(e.target.value)}
              inputMode="numeric"
              aria-invalid={Boolean(vm.inventoryErr)}
            />
          </Field>
          <Field id="arms-inv-reorder" label="Reorder level">
            <input
              id="arms-inv-reorder"
              value={vm.reorderLevel}
              onChange={(e) => vm.setReorderLevel(e.target.value)}
              inputMode="numeric"
              aria-invalid={Boolean(vm.inventoryErr)}
            />
          </Field>
          <label className="checkbox-inline" htmlFor="arms-inv-live">
            <input
              id="arms-inv-live"
              type="checkbox"
              checked={vm.inventoryLive}
              onChange={(e) => vm.setInventoryLive(e.target.checked)}
            />{' '}
            Live alerts & stock (~25s)
          </label>
        </div>
        <div className="actions">
          {canWrite && (
            <>
              <button type="button" onClick={() => void vm.createPart()}>
                Create part
              </button>
              <button type="button" onClick={() => void vm.upsertStock()}>
                Upsert stock
              </button>
            </>
          )}
          <button type="button" onClick={() => void vm.loadInventory()}>
            Refresh inventory
          </button>
          <button type="button" onClick={() => void vm.sendLowStockDigestEmail()}>
            Email low-stock digest
          </button>
        </div>
        {!canWrite && (
          <p className="hint">
            Your role can view the catalog and stock here but cannot change parts or quantities. Ask your parts lead or
            administrator if you need edit access.
          </p>
        )}
        {vm.lowStockAlerts.length > 0 && (
          <div data-testid="low-stock-alert-list">
            <h3 className="dashboard-subheading">Alert detail</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Branch</th>
                  <th>On hand</th>
                  <th>Reorder</th>
                </tr>
              </thead>
              <tbody>
                {vm.lowStockAlerts.map((a) => (
                  <tr key={a.stockId}>
                    <td>
                      {a.partNumber} — {a.partName}
                    </td>
                    <td>{a.branchCode}</td>
                    <td>{a.quantityOnHand}</td>
                    <td>{a.reorderLevel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {vm.stocks.length > 0 && (
          <div data-testid="stock-grid">
            <h3 className="dashboard-subheading">Stock by branch (low rows highlighted)</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Branch</th>
                  <th>Qty</th>
                  <th>Reorder</th>
                </tr>
              </thead>
              <tbody>
                {vm.stocks.map((s) => {
                  const low = s.quantityOnHand <= s.reorderLevel
                  return (
                    <tr
                      key={s.id}
                      style={
                        low
                          ? { background: 'rgba(245, 158, 11, 0.15)' }
                          : undefined
                      }
                      data-low-stock={low ? 'true' : 'false'}
                    >
                      <td>
                        {s.part.partNumber} — {s.part.name}
                      </td>
                      <td>{s.branchId}</td>
                      <td>{s.quantityOnHand}</td>
                      <td>{s.reorderLevel}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </fieldset>

      {vm.inventoryErr ? <InlineAlert kind="error">{vm.inventoryErr}</InlineAlert> : null}
      {vm.inventoryMsg ? <InlineAlert kind="success">{vm.inventoryMsg}</InlineAlert> : null}

      <fieldset>
        <legend>Transfer workflow</legend>
        <div className="grid">
          <Field id="arms-inv-src-branch" label="Source branch">
            <select
              id="arms-inv-src-branch"
              value={vm.sourceBranchId}
              onChange={(e) => vm.setSourceBranchId(e.target.value)}
              aria-invalid={Boolean(vm.inventoryErr)}
            >
              {vm.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="arms-inv-dst-branch" label="Destination branch">
            <select
              id="arms-inv-dst-branch"
              value={vm.destinationBranchId}
              onChange={(e) => vm.setDestinationBranchId(e.target.value)}
              aria-invalid={Boolean(vm.inventoryErr)}
            >
              {vm.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="arms-inv-xfer-qty" label="Quantity">
            <input
              id="arms-inv-xfer-qty"
              value={vm.transferQty}
              onChange={(e) => vm.setTransferQty(e.target.value)}
              inputMode="numeric"
              aria-invalid={Boolean(vm.inventoryErr)}
            />
          </Field>
          <Field id="arms-inv-xfer-id" label="Transfer id">
            <input
              id="arms-inv-xfer-id"
              value={vm.transferId}
              onChange={(e) => vm.setTransferId(e.target.value)}
              inputMode="numeric"
              aria-invalid={Boolean(vm.inventoryErr)}
            />
          </Field>
          <Field id="arms-inv-xfer-notes" label="Transfer notes (optional)">
            <input
              id="arms-inv-xfer-notes"
              value={vm.transferNotes}
              onChange={(e) => vm.setTransferNotes(e.target.value)}
              aria-invalid={Boolean(vm.inventoryErr)}
            />
          </Field>
        </div>
        <div className="actions">
          {canWrite && (
            <button type="button" onClick={() => void vm.createTransfer()}>
              Request transfer
            </button>
          )}
          {canApproveTransfer && (
            <>
              <button type="button" onClick={() => void vm.transitionTransfer('approved')}>
                Approve
              </button>
              <button type="button" onClick={() => void vm.transitionTransfer('completed')}>
                Complete
              </button>
              <button type="button" onClick={() => void vm.transitionTransfer('rejected')}>
                Reject
              </button>
            </>
          )}
        </div>
        {!canWrite && !canApproveTransfer && (
          <p className="hint">
            You can follow transfer status but cannot create or approve transfers with your current role. Contact
            inventory management or an administrator for approval rights.
          </p>
        )}
        {vm.parts.length > 0 && <div className="hint">Parts catalog: {vm.parts.length}</div>}
        {vm.transfers.length > 0 && (
          <div data-testid="transfer-status-table">
            <h3 className="dashboard-subheading">Transfer pipeline</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Id</th>
                  <th>Part</th>
                  <th>Qty</th>
                  <th>Route</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {vm.transfers.map((t) => (
                  <tr key={t.id}>
                    <td>{t.id}</td>
                    <td>{t.part?.partNumber ?? '—'}</td>
                    <td>{t.quantity}</td>
                    <td>
                      {t.sourceBranch?.code ?? '?'} → {t.destinationBranch?.code ?? '?'}
                    </td>
                    <td>
                      <span className="branch-badge">{t.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </fieldset>
    </section>
  )
}
