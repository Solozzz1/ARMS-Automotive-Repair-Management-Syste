import type { ArmsAppViewModel } from '../useArmsApp'
import { Field } from '../ui/Field'
import { InlineAlert } from '../ui/InlineAlert'

type Props = { vm: ArmsAppViewModel }

type ExtendedProps = Props & { canWrite: boolean }

export function BillingSection({ vm, canWrite }: ExtendedProps) {
  return (
    <section className="intake dashboard-panel">
      <h2>Billing and warranty</h2>
      <p className="hint">
        Invoices and warranty packs are created from <strong>completed</strong> job cards. Creating documents requires
        a finance or authorized service role.
      </p>
      {canWrite ? (
        <fieldset>
          <legend>Invoice and warranty pack</legend>
          <div className="grid">
            <Field id="arms-bill-job-id" label="Job card id (completed)">
              <input
                id="arms-bill-job-id"
                value={vm.jobCardId}
                onChange={(e) => vm.setJobCardId(e.target.value)}
                inputMode="numeric"
                aria-invalid={Boolean(vm.billingErr)}
              />
            </Field>
            <Field id="arms-bill-inv-id" label="Invoice id">
              <input
                id="arms-bill-inv-id"
                value={vm.billingInvoiceId}
                onChange={(e) => vm.setBillingInvoiceId(e.target.value)}
                inputMode="numeric"
                aria-invalid={Boolean(vm.billingErr)}
              />
            </Field>
            <Field id="arms-bill-warr-id" label="Warranty pack id">
              <input
                id="arms-bill-warr-id"
                value={vm.billingWarrantyPackId}
                onChange={(e) => vm.setBillingWarrantyPackId(e.target.value)}
                placeholder="Set automatically after generate"
                inputMode="numeric"
                aria-invalid={Boolean(vm.billingErr)}
              />
            </Field>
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
        <p className="hint">
          You can review billing and warranty context but cannot generate invoices or warranty packs. Finance or an
          authorized approver can create these documents.
        </p>
      )}
      {vm.billingErr ? <InlineAlert kind="error">{vm.billingErr}</InlineAlert> : null}
      {vm.billingMsg ? <InlineAlert kind="success">{vm.billingMsg}</InlineAlert> : null}
    </section>
  )
}
