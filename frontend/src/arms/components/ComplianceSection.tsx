import { canQueryComplianceAudit } from '../rbac'
import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

export function ComplianceSection({ vm }: Props) {
  const showAudit = canQueryComplianceAudit(vm.uiRole)

  return (
    <section className="intake">
      <h2>Security and release gates (hardening)</h2>
      <p className="hint">
        Guide §8.3 evidence pack and §9 posture snapshot. Release gates and posture are available to compliance readers;
        the audit event query matches the API (admin and system_supervisor only).
      </p>
      <fieldset>
        <legend>Compliance evidence</legend>
        <div className="actions">
          <button type="button" onClick={() => void vm.loadComplianceEvidence()}>
            Load release gates and posture
          </button>
        </div>
        {vm.compliancePosture && (
          <div className="hint">
            API prefix: {vm.compliancePosture.api?.globalPrefix ?? '—'} | URI version:{' '}
            {vm.compliancePosture.api?.uriVersioning ?? '—'} | Auth:{' '}
            {vm.compliancePosture.authentication?.model ?? '—'}
          </div>
        )}
        {vm.complianceGates && vm.complianceGates.gates.length > 0 && (
          <div className="hint">Gates: {vm.complianceGates.gates.map((g) => `${g.id}=${g.status}`).join(', ')}</div>
        )}
      </fieldset>
      {showAudit ? (
        <fieldset>
          <legend>Audit trail (stored events)</legend>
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
            <p className="hint">No audit rows returned (try creating staff users or running privileged checks).</p>
          ) : null}
        </fieldset>
      ) : null}
      {vm.complianceErr && (
        <p className="msg error" role="alert">
          {vm.complianceErr}
        </p>
      )}
      {vm.complianceMsg && <p className="msg">{vm.complianceMsg}</p>}
    </section>
  )
}
