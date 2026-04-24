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
        {vm.lowStockAlerts.length > 0 && (
          <div className="hint">Low-stock alerts: {vm.lowStockAlerts.length}</div>
        )}
        {vm.parts.length > 0 && <div className="hint">Parts catalog: {vm.parts.length}</div>}
        {vm.stocks.length > 0 && <div className="hint">Stock rows: {vm.stocks.length}</div>}
        {vm.transfers.length > 0 && <div className="hint">Transfer requests: {vm.transfers.length}</div>}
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
