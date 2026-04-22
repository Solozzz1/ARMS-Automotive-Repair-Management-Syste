import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

export function ComplianceSection({ vm }: Props) {
  return (
    <section className="intake">
      <h2>Security and release gates (hardening)</h2>
      <p className="hint">
        Guide §8.3 evidence pack and §9 posture snapshot. Uses executive role for this demo fetch; audit log query
        remains admin / system_supervisor only on the API.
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
      {vm.complianceErr && (
        <p className="msg error" role="alert">
          {vm.complianceErr}
        </p>
      )}
      {vm.complianceMsg && <p className="msg">{vm.complianceMsg}</p>}
    </section>
  )
}
