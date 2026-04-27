import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

type ExtendedProps = Props & { canWrite: boolean }

export function BillingSection({ vm, canWrite }: ExtendedProps) {
  return (
    <section className="intake">
      <h2>Billing and warranty (Sprint 8)</h2>
      <p className="hint">
        Job card must be <strong>completed</strong>. Your JWT or legacy role must include billing write (e.g.{' '}
        <code>service_manager</code>).
      </p>
      {canWrite ? (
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
            <label>
              Warranty pack id
              <input
                value={vm.billingWarrantyPackId}
                onChange={(e) => vm.setBillingWarrantyPackId(e.target.value)}
                placeholder="Set automatically after generate"
              />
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
          <div className="actions" data-testid="billing-document-downloads">
            <button
              type="button"
              onClick={() => void vm.downloadBillingDocument('invoice', Number(vm.billingInvoiceId), 'html')}
            >
              Invoice HTML
            </button>
            <button
              type="button"
              onClick={() => void vm.downloadBillingDocument('invoice', Number(vm.billingInvoiceId), 'pdf')}
            >
              Invoice PDF
            </button>
            <button
              type="button"
              onClick={() => void vm.downloadBillingDocument('warranty', Number(vm.billingWarrantyPackId), 'html')}
            >
              Warranty HTML
            </button>
            <button
              type="button"
              onClick={() => void vm.downloadBillingDocument('warranty', Number(vm.billingWarrantyPackId), 'pdf')}
            >
              Warranty PDF
            </button>
          </div>
        </fieldset>
      ) : (
        <p className="hint">Your role can review billing context but cannot create invoices or warranty packs.</p>
      )}
      {vm.billingErr && (
        <p className="msg error" role="alert">
          {vm.billingErr}
        </p>
      )}
      {vm.billingMsg && <p className="msg">{vm.billingMsg}</p>}
    </section>
  )
}
