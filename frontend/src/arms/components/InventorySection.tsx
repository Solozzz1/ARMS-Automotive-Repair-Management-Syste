import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

type ExtendedProps = Props & { canWrite: boolean; canApproveTransfer: boolean }

export function InventorySection({ vm, canWrite, canApproveTransfer }: ExtendedProps) {
  return (
    <section className="intake">
      <h2>Inventory and parts workflow (Sprint 6)</h2>
      <p className="hint">
        Create part {'->'} set branch stock {'->'} raise transfer request {'->'} approve/complete transfer.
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
          <label>
            Part number
            <input value={vm.partNumber} onChange={(e) => vm.setPartNumber(e.target.value)} />
          </label>
          <label>
            Part name
            <input value={vm.partName} onChange={(e) => vm.setPartName(e.target.value)} />
          </label>
          <label>
            Part id
            <input value={vm.partId} onChange={(e) => vm.setPartId(e.target.value)} />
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
            Quantity
            <input value={vm.stockQty} onChange={(e) => vm.setStockQty(e.target.value)} />
          </label>
          <label>
            Reorder level
            <input value={vm.reorderLevel} onChange={(e) => vm.setReorderLevel(e.target.value)} />
          </label>
          <label className="checkbox-inline">
            <input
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
        </div>
        {!canWrite && <p className="hint">Your role is read-only for part catalog and stock updates.</p>}
        {vm.lowStockAlerts.length > 0 && (
          <div data-testid="low-stock-alert-list">
            <h3 className="hint" style={{ marginTop: '14px' }}>
              Alert detail
            </h3>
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
            <h3 className="hint" style={{ marginTop: '14px' }}>
              Stock by branch (low rows highlighted)
            </h3>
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

      <fieldset>
        <legend>Transfer workflow</legend>
        <div className="grid">
          <label>
            Source branch
            <select value={vm.sourceBranchId} onChange={(e) => vm.setSourceBranchId(e.target.value)}>
              {vm.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Destination branch
            <select
              value={vm.destinationBranchId}
              onChange={(e) => vm.setDestinationBranchId(e.target.value)}
            >
              {vm.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Quantity
            <input value={vm.transferQty} onChange={(e) => vm.setTransferQty(e.target.value)} />
          </label>
          <label>
            Transfer id
            <input value={vm.transferId} onChange={(e) => vm.setTransferId(e.target.value)} />
          </label>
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
            </>
          )}
        </div>
        {!canWrite && !canApproveTransfer && (
          <p className="hint">Your role can monitor transfer status, but cannot create or approve transfers.</p>
        )}
        {vm.parts.length > 0 && <div className="hint">Parts catalog: {vm.parts.length}</div>}
        {vm.transfers.length > 0 && (
          <div data-testid="transfer-status-table">
            <h3 className="hint" style={{ marginTop: '12px' }}>
              Transfer pipeline
            </h3>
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
      {vm.inventoryErr && (
        <p className="msg error" role="alert">
          {vm.inventoryErr}
        </p>
      )}
      {vm.inventoryMsg && <p className="msg">{vm.inventoryMsg}</p>}
    </section>
  )
}
