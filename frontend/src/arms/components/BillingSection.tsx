import {
  canApproveInvoiceStatus,
  canVoidInvoiceStatus,
} from '../billingUi'
import type { ArmsRole } from '../rbac'
import type { ArmsAppViewModel } from '../useArmsApp'
import { Field } from '../ui/Field'
import { InlineAlert } from '../ui/InlineAlert'
import { parsePositiveIntId } from '../apiErrors'

type Props = { vm: ArmsAppViewModel }

type ExtendedProps = Props & {
  canReadBilling: boolean
  canWrite: boolean
  canApproveInvoice: boolean
  canWarrantyClaim: boolean
  viewerRole: ArmsRole | null
}

function claimAllows(
  status: string | null,
  action: 'under_review' | 'withdrawn' | 'approved' | 'rejected',
): boolean {
  if (!status) return false
  switch (action) {
    case 'under_review':
    case 'withdrawn':
      return status === 'submitted'
    case 'approved':
    case 'rejected':
      return status === 'under_review'
    default:
      return false
  }
}

export function BillingSection({
  vm,
  canReadBilling,
  canWrite,
  canApproveInvoice,
  canWarrantyClaim,
  viewerRole,
}: ExtendedProps) {
  const readOnlyExecutive = viewerRole === 'executive'
  const invoiceId = parsePositiveIntId(vm.billingInvoiceId)
  const packId = parsePositiveIntId(vm.billingWarrantyPackId)
  const claimId = parsePositiveIntId(vm.warrantyClaimId)
  const claimStatus = vm.warrantyClaimStatus
  const invoiceStatus = vm.invoiceDetail?.status
  const approveDisabled = !canApproveInvoiceStatus(invoiceStatus)
  const voidDisabled = !canVoidInvoiceStatus(invoiceStatus)
  const generateWarrantyDisabled = invoiceStatus === 'void'

  if (!canReadBilling) {
    return (
      <section className="intake dashboard-panel">
        <h2>Billing and warranty</h2>
        <p className="hint">Your role does not include access to billing and warranty.</p>
      </section>
    )
  }

  return (
    <section className="intake dashboard-panel">
      <h2>Billing and warranty</h2>
      <p className="hint">
        Invoices and warranty packs are created from <strong>completed</strong> job cards. The job card id field is
        shared with the workshop module—use <strong>Load invoice for job</strong> to pull an existing invoice and
        warranty id after billing.
      </p>
      {readOnlyExecutive && (
        <p className="hint">
          <strong>Executive</strong> accounts can load and download documents here; creating invoices requires{' '}
          <strong>finance</strong> or an administrator.
        </p>
      )}
      {canWrite && (
        <p className="hint">
          You can issue invoices; finance approval (separate action) records formal sign-off. Warranty claims move{' '}
          <strong>submitted → under review → approved/rejected</strong> in that order.
        </p>
      )}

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
          <button type="button" onClick={() => void vm.loadBillingFromJob()}>
            Load invoice for job
          </button>
          <button type="button" onClick={() => void vm.loadInvoiceDetail()}>
            Load invoice detail
          </button>
          {canWrite && (
            <>
              <button type="button" onClick={() => void vm.createInvoiceFromJob()}>
                Create invoice from job
              </button>
              <button
                type="button"
                disabled={generateWarrantyDisabled}
                onClick={() => void vm.generateWarrantyFromInvoice()}
              >
                Generate warranty pack
              </button>
              {canApproveInvoice && (
                <>
                  <button
                    type="button"
                    disabled={approveDisabled}
                    onClick={() => void vm.approveInvoice()}
                  >
                    Approve invoice (finance)
                  </button>
                  <button
                    type="button"
                    disabled={voidDisabled}
                    onClick={() => void vm.voidInvoice()}
                  >
                    Void invoice (correction)
                  </button>
                </>
              )}
            </>
          )}
        </div>
        {invoiceStatus === 'void' && (
          <p className="hint">
            This invoice is void. Create a new invoice from the same completed job card if billing must be
            re-issued.
          </p>
        )}
        {vm.invoiceDetail && (
          <div className="panel" data-testid="invoice-detail-panel">
            <p>
              <strong>{vm.invoiceDetail.invoiceNumber}</strong> — {vm.invoiceDetail.status} — total{' '}
              {vm.invoiceDetail.total}
            </p>
            {(vm.invoiceDetail.lineItems?.length ?? 0) > 0 && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Qty</th>
                    <th>Unit</th>
                    <th>Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {vm.invoiceDetail.lineItems!.map((line, idx) => (
                    <tr key={`${line.lineType}-${idx}`}>
                      <td>{line.lineType}</td>
                      <td>{line.description}</td>
                      <td>{line.quantity}</td>
                      <td>{line.unitPrice}</td>
                      <td>{line.lineTotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        <div className="actions" data-testid="billing-document-downloads">
          <button
            type="button"
            disabled={invoiceId === null}
            onClick={() => {
              if (invoiceId !== null) void vm.downloadBillingDocument('invoice', invoiceId, 'html')
            }}
          >
            Invoice HTML
          </button>
          <button
            type="button"
            disabled={invoiceId === null}
            onClick={() => {
              if (invoiceId !== null) void vm.downloadBillingDocument('invoice', invoiceId, 'pdf')
            }}
          >
            Invoice PDF
          </button>
          <button
            type="button"
            disabled={packId === null}
            onClick={() => {
              if (packId !== null) void vm.downloadBillingDocument('warranty', packId, 'html')
            }}
          >
            Warranty HTML
          </button>
          <button
            type="button"
            disabled={packId === null}
            onClick={() => {
              if (packId !== null) void vm.downloadBillingDocument('warranty', packId, 'pdf')
            }}
          >
            Warranty PDF
          </button>
        </div>
      </fieldset>

      {readOnlyExecutive && claimStatus && (
        <fieldset data-testid="warranty-claim-readonly">
          <legend>Warranty claim (read-only)</legend>
          <p className="hint">
            Current claim status: <strong>{claimStatus}</strong>
            {claimId != null ? ` (claim #${claimId})` : ''}
          </p>
        </fieldset>
      )}

      {canWrite && canWarrantyClaim && (
        <fieldset data-testid="warranty-claim-workflow">
          <legend>Warranty claim workflow</legend>
          <p className="hint">
            After generating a warranty pack, submit a claim, then mark it under review before finance approves or
            rejects. Rejecting requires a reason.
          </p>
          <div className="grid">
            <Field id="arms-warr-claim-id" label="Warranty claim id">
              <input
                id="arms-warr-claim-id"
                value={vm.warrantyClaimId}
                onChange={(e) => vm.setWarrantyClaimId(e.target.value)}
                inputMode="numeric"
                placeholder="Filled after submit claim"
              />
            </Field>
            {claimStatus && (
              <p className="hint">
                Current claim status: <strong>{claimStatus}</strong>
              </p>
            )}
            <Field id="arms-warr-reject-reason" label="Rejection reason (required to reject)">
              <input
                id="arms-warr-reject-reason"
                value={vm.warrantyClaimRejectionReason}
                onChange={(e) => vm.setWarrantyClaimRejectionReason(e.target.value)}
              />
            </Field>
          </div>
          <div className="actions">
            <button
              type="button"
              disabled={packId === null || Boolean(claimStatus)}
              onClick={() => void vm.createWarrantyClaim()}
            >
              Submit warranty claim
            </button>
            <button
              type="button"
              disabled={claimId === null || !claimAllows(claimStatus, 'under_review')}
              onClick={() => void vm.transitionWarrantyClaim('under_review')}
            >
              Mark under review
            </button>
            <button
              type="button"
              disabled={claimId === null || !claimAllows(claimStatus, 'withdrawn')}
              onClick={() => void vm.transitionWarrantyClaim('withdrawn')}
            >
              Withdraw claim
            </button>
            {canApproveInvoice && (
              <>
                <button
                  type="button"
                  disabled={claimId === null || !claimAllows(claimStatus, 'approved')}
                  onClick={() => void vm.transitionWarrantyClaim('approved')}
                >
                  Approve claim
                </button>
                <button
                  type="button"
                  disabled={claimId === null || !claimAllows(claimStatus, 'rejected')}
                  onClick={() => void vm.transitionWarrantyClaim('rejected')}
                >
                  Reject claim
                </button>
              </>
            )}
          </div>
        </fieldset>
      )}

      {vm.billingErr ? <InlineAlert kind="error">{vm.billingErr}</InlineAlert> : null}
      {vm.billingMsg ? <InlineAlert kind="success">{vm.billingMsg}</InlineAlert> : null}
    </section>
  )
}
