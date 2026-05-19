import { showArmsDevAuthNotes } from '../devUi'
import { canQueryComplianceAudit } from '../rbac'
import type { ArmsAppViewModel } from '../useArmsApp'
import { InlineAlert } from '../ui/InlineAlert'

type Props = { vm: ArmsAppViewModel }

export function ComplianceSection({ vm }: Props) {
  const showAudit = canQueryComplianceAudit(vm.uiRole)
  const devNotes = showArmsDevAuthNotes()

  return (
    <section className="intake dashboard-panel">
      <h2>Compliance and release gates</h2>
      <p className="hint">
        Review release gate status and platform security posture. Stored audit events are available only to privileged
        roles.
      </p>
      {devNotes && (
        <details className="auth-dev-details">
          <summary>Documentation reference</summary>
          <p className="hint">Evidence pack and posture fields align with the ARMS development guide (compliance chapters).</p>
        </details>
      )}
      <fieldset>
        <legend>Compliance evidence</legend>
        <div className="actions">
          <button type="button" onClick={() => void vm.loadComplianceEvidence()}>
            Load release gates and posture
          </button>
        </div>
        {vm.compliancePosture && (
          <div className="hint compliance-meta">
            <span>API prefix: {vm.compliancePosture.api?.globalPrefix ?? '—'}</span>
            <span>URI versioning: {vm.compliancePosture.api?.uriVersioning ?? '—'}</span>
            <span>Auth model: {vm.compliancePosture.authentication?.model ?? '—'}</span>
          </div>
        )}
        {vm.complianceGates && vm.complianceGates.gates.length > 0 && (
          <ul className="compliance-gates-list" aria-label="Release gates">
            {vm.complianceGates.gates.map((g) => (
              <li key={g.id}>
                <strong>{g.id}</strong>: {g.status}
              </li>
            ))}
          </ul>
        )}
      </fieldset>
      {showAudit ? (
        <fieldset>
          <legend>Audit trail (stored events)</legend>
          <div className="grid">
            <label className="field">
              <span className="field-label">Event type filter (optional)</span>
              <input
                value={vm.complianceAuditEventType}
                onChange={(e) => vm.setComplianceAuditEventType(e.target.value)}
                placeholder="e.g. invoice_issued"
              />
            </label>
          </div>
          <div className="actions">
            <button type="button" onClick={() => void vm.loadComplianceAuditEvents()}>
              Load recent audit events
            </button>
          </div>
          {vm.complianceAudit && vm.complianceAudit.events.length > 0 ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Type</th>
                  <th>Actor</th>
                  <th>Resource</th>
                </tr>
              </thead>
              <tbody>
                {vm.complianceAudit.events.map((e) => (
                  <tr key={e.id}>
                    <td>{String(e.createdAt)}</td>
                    <td>{e.eventType}</td>
                    <td>
                      {e.actorId} ({e.actorRole})
                    </td>
                    <td title={e.details}>{e.resource}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {vm.complianceAudit && vm.complianceAudit.events.length === 0 ? (
            <p className="hint">
              No audit events in this window. Try a broader time range or ask a platform administrator if you expect
              activity.
              {devNotes && ' Seeding staff users or running privileged checks generates sample events.'}
            </p>
          ) : null}
        </fieldset>
      ) : null}
      {vm.complianceErr ? <InlineAlert kind="error">{vm.complianceErr}</InlineAlert> : null}
      {vm.complianceMsg ? <InlineAlert kind="success">{vm.complianceMsg}</InlineAlert> : null}
    </section>
  )
}
