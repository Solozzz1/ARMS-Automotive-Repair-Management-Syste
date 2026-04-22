import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

export function AnalyticsSection({ vm }: Props) {
  return (
    <section className="intake">
      <h2>Analytics and reporting (Sprint 10)</h2>
      <p className="hint">Executive KPI snapshot and branch comparison summary.</p>
      <fieldset>
        <legend>KPI dashboard</legend>
        <div className="actions">
          <button type="button" onClick={() => void vm.loadAnalytics()}>
            Load KPI snapshot
          </button>
        </div>
        {vm.analytics && (
          <div className="hint">
            Cycle: {vm.analytics.kpis.meanRepairCycleTimeMinutes} min | Bay util:{' '}
            {vm.analytics.kpis.bayUtilizationPercentage}% | Stock-out:{' '}
            {vm.analytics.kpis.partsStockOutIncidenceRate}% | Invoice turnaround:{' '}
            {vm.analytics.kpis.invoiceTurnaroundTimeMinutes} min
          </div>
        )}
        {vm.analyticsBranches.length > 0 && (
          <div className="hint">Branch summaries loaded: {vm.analyticsBranches.length}</div>
        )}
      </fieldset>
      {vm.analyticsErr && (
        <p className="msg error" role="alert">
          {vm.analyticsErr}
        </p>
      )}
      {vm.analyticsMsg && <p className="msg">{vm.analyticsMsg}</p>}
    </section>
  )
}
