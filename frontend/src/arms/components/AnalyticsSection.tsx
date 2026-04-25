import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ArmsAppViewModel } from '../useArmsApp'

type Props = { vm: ArmsAppViewModel }

export function AnalyticsSection({ vm }: Props) {
  const branchChartData = vm.analyticsBranches.map((b) => ({
    name: b.branchCode,
    cycle: b.kpis.meanRepairCycleTimeMinutes,
    bay: b.kpis.bayUtilizationPercentage,
    stockOut: b.kpis.partsStockOutIncidenceRate,
    partsBill: b.kpis.partsBilledJobCoveragePercent ?? 0,
  }))

  const primaryTrend =
    vm.analyticsBranches.length > 0
      ? branchChartData
      : vm.analytics
        ? [
            {
              name: 'current',
              cycle: vm.analytics.kpis.meanRepairCycleTimeMinutes,
              bay: vm.analytics.kpis.bayUtilizationPercentage,
              stockOut: vm.analytics.kpis.partsStockOutIncidenceRate,
              partsBill: vm.analytics.kpis.partsBilledJobCoveragePercent ?? 0,
            },
          ]
        : []

  return (
    <section className="intake">
      <h2>Analytics and reporting (Sprint 10)</h2>
      <p className="hint">Executive KPI snapshot, branch comparison, and filtered queries.</p>
      <fieldset>
        <legend>KPI dashboard</legend>
        <div className="grid">
          <label>
            Branch id filter (optional)
            <input
              value={vm.analyticsBranchFilter}
              onChange={(e) => vm.setAnalyticsBranchFilter(e.target.value)}
              placeholder="e.g. 1"
            />
          </label>
          <label>
            From (ISO date)
            <input
              value={vm.analyticsFrom}
              onChange={(e) => vm.setAnalyticsFrom(e.target.value)}
              placeholder="2025-01-01"
            />
          </label>
          <label>
            To (ISO date)
            <input
              value={vm.analyticsTo}
              onChange={(e) => vm.setAnalyticsTo(e.target.value)}
              placeholder="2026-12-31"
            />
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={vm.analyticsLive}
              onChange={(e) => vm.setAnalyticsLive(e.target.checked)}
            />{' '}
            Near real-time KPI refresh (NDJSON stream; server interval from ARMS_NDJSON_STREAM_INTERVAL_MS)
          </label>
        </div>
        <div className="actions">
          <button type="button" onClick={() => void vm.loadAnalytics()}>
            Load KPI snapshot
          </button>
        </div>
        {vm.analyticsUpdatedAt && (
          <p className="workshop-meta" data-testid="analytics-last-refresh">
            Last KPI refresh: {new Date(vm.analyticsUpdatedAt).toLocaleString()}
            {vm.analyticsLive ? ' (live mode on)' : ''}
          </p>
        )}
        {vm.analytics && (
          <div className="hint" data-testid="analytics-kpi-text">
            Cycle: {vm.analytics.kpis.meanRepairCycleTimeMinutes} min | Bay util:{' '}
            {vm.analytics.kpis.bayUtilizationPercentage}% | Stock-out incidence:{' '}
            {vm.analytics.kpis.partsStockOutIncidenceRate}% | Parts billed (job coverage):{' '}
            {vm.analytics.kpis.partsBilledJobCoveragePercent ?? 0}% | Invoice turnaround:{' '}
            {vm.analytics.kpis.invoiceTurnaroundTimeMinutes} min
            {vm.analytics.query && (
              <>
                <br />
                Sample: {vm.analytics.query.jobsConsidered} jobs (limit {vm.analytics.query.limit}, offset{' '}
                {vm.analytics.query.offset})
                {vm.analytics.query.from ? ` from ${vm.analytics.query.from}` : ''}
                {vm.analytics.query.to ? ` to ${vm.analytics.query.to}` : ''}
              </>
            )}
          </div>
        )}
        {vm.analytics?.metricDefinitions && (
          <ul className="search-results" data-testid="analytics-metric-definitions">
            {Object.entries(vm.analytics.metricDefinitions).map(([k, v]) => (
              <li key={k}>
                <strong>{k}</strong>: {v}
              </li>
            ))}
          </ul>
        )}
        {primaryTrend.length > 0 && (
          <div data-testid="analytics-charts" style={{ marginTop: '20px', height: 320 }}>
            <h3 className="hint">Branch / KPI comparison</h3>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={primaryTrend} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="cycle" name="Cycle (min)" fill="#2563eb" />
                <Bar dataKey="bay" name="Bay %" fill="#059669" />
                <Bar dataKey="stockOut" name="Stock-out %" fill="#d97706" />
                <Bar dataKey="partsBill" name="Parts billed %" fill="#7c3aed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        {primaryTrend.length > 0 && (
          <div style={{ marginTop: 24, height: 280 }} data-testid="analytics-line-chart">
            <h3 className="hint">Trend-style view (same series)</h3>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={primaryTrend} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="stockOut" name="Stock-out %" stroke="#d97706" dot />
                <Line
                  type="monotone"
                  dataKey="partsBill"
                  name="Parts billed %"
                  stroke="#7c3aed"
                  dot
                />
              </LineChart>
            </ResponsiveContainer>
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
