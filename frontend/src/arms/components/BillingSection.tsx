import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

export function BillingSection({ vm }: Props) {
  return (
    <section className="intake">
      <h2>Billing and warranty (Sprint 8)</h2>
      <p className="hint">
        Job card must be <strong>completed</strong>. Your JWT or legacy role must include billing write (e.g.{' '}
        <code>service_manager</code>).
      </p>
      <fieldset>
        <legend>Invoice and warranty pack</legend>
        <div className="grid">
          <label>
            Job card id (completed)
            <input value={vm.jobCardId} onChange={(e) => vm.setJobCardId(e.target.value)} />
          </label>
          <label>
            Invoice id
            <input value={vm.billingInvoiceId} onChange={(e) => vm.setBillingInvoiceId(e.target.value)} />
          </label>
        </div>
        <div className="actions">
          <button type="button" onClick={() => void vm.createInvoiceFromJob()}>
            Create invoice from job
          </button>
          <button type="button" onClick={() => void vm.generateWarrantyFromInvoice()}>
            Generate warranty pack
          </button>
        </div>
      </fieldset>
      {vm.billingErr && (
        <p className="msg error" role="alert">
          {vm.billingErr}
        </p>
      )}
      {vm.billingMsg && <p className="msg">{vm.billingMsg}</p>}
    </section>
  )
}
