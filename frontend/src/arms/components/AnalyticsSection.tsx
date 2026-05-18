import { useEffect, useRef } from 'react'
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
import { Field } from '../ui/Field'
import { InlineAlert } from '../ui/InlineAlert'

type Props = { vm: ArmsAppViewModel }

const chartColors = {
  cycle: 'var(--chart-cycle)',
  bay: 'var(--chart-bay)',
  stockOut: 'var(--chart-stock)',
  partsBill: 'var(--chart-parts)',
}

const chartTooltipStyle = {
  border: '1px solid color-mix(in srgb, var(--border) 72%, transparent)',
  borderRadius: 14,
  background: 'var(--surface-strong)',
  boxShadow: 'var(--dashboard-soft-shadow)',
  color: 'var(--text-h)',
}

export function AnalyticsSection({ vm }: Props) {
  const initialLoadDone = useRef(false)
  useEffect(() => {
    if (initialLoadDone.current) return
    initialLoadDone.current = true
    void vm.loadAnalytics({ silent: true })
  }, [vm.loadAnalytics])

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
    <section className="intake dashboard-panel">
      <h2>Analytics and reporting</h2>
      <p className="hint">KPI snapshot, branch comparison, and date-filtered views for leadership and finance.</p>
      <fieldset>
        <legend>KPI dashboard</legend>
        <div className="grid">
          <Field id="arms-analytics-branch" label="Branch id filter (optional)">
            <input
              id="arms-analytics-branch"
              value={vm.analyticsBranchFilter}
              onChange={(e) => vm.setAnalyticsBranchFilter(e.target.value)}
              placeholder="e.g. 1"
              inputMode="numeric"
              aria-invalid={Boolean(vm.analyticsErr)}
            />
          </Field>
          <Field id="arms-analytics-from" label="From (ISO date)">
            <input
              id="arms-analytics-from"
              value={vm.analyticsFrom}
              onChange={(e) => vm.setAnalyticsFrom(e.target.value)}
              placeholder="2025-01-01"
              aria-invalid={Boolean(vm.analyticsErr)}
            />
          </Field>
          <Field id="arms-analytics-to" label="To (ISO date)">
            <input
              id="arms-analytics-to"
              value={vm.analyticsTo}
              onChange={(e) => vm.setAnalyticsTo(e.target.value)}
              placeholder="2026-12-31"
              aria-invalid={Boolean(vm.analyticsErr)}
            />
          </Field>
          <label className="checkbox-inline" htmlFor="arms-analytics-live">
            <input
              id="arms-analytics-live"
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
          <button type="button" onClick={() => void vm.downloadAnalyticsKpiCsv()}>
            Download KPI snapshot (CSV)
          </button>
          <button type="button" onClick={() => void vm.downloadAnalyticsInvoiceRegisterCsv()}>
            Download invoice register (CSV)
          </button>
          <button type="button" onClick={() => void vm.downloadAnalyticsRevenueSummaryCsv()}>
            Download revenue summary (CSV)
          </button>
        </div>
        {vm.analyticsErr ? <InlineAlert kind="error">{vm.analyticsErr}</InlineAlert> : null}
        {vm.analyticsMsg ? <InlineAlert kind="success">{vm.analyticsMsg}</InlineAlert> : null}
        {vm.analyticsUpdatedAt && (
          <p className="workshop-meta" data-testid="analytics-last-refresh">
            Last KPI refresh: {new Date(vm.analyticsUpdatedAt).toLocaleString()}
            {vm.analyticsLive ? ' (live mode on)' : ''}
          </p>
        )}
        {vm.analytics && (
          <div className="dashboard-kpi-summary" data-testid="analytics-kpi-text">
            <span>
              <strong>Cycle</strong> {vm.analytics.kpis.meanRepairCycleTimeMinutes} min
            </span>
            <span>
              <strong>Bay util</strong> {vm.analytics.kpis.bayUtilizationPercentage}%
            </span>
            <span>
              <strong>Stock-out incidence</strong> {vm.analytics.kpis.partsStockOutIncidenceRate}%
            </span>
            <span>
              <strong>Parts billed (job coverage)</strong>{' '}
              {vm.analytics.kpis.partsBilledJobCoveragePercent ?? 0}%
            </span>
            <span>
              <strong>Warranty reject %</strong> {vm.analytics.kpis.warrantyClaimRejectionRate}%
            </span>
            <span>
              <strong>Parts issued (job sample)</strong>{' '}
              {vm.analytics.kpis.partsQuantityIssuedToJobsInSample ?? 0}
            </span>
            <span>
              <strong>Invoice turnaround</strong> {vm.analytics.kpis.invoiceTurnaroundTimeMinutes}{' '}
              min
            </span>
            {vm.analytics.query && (
              <span className="grid-span-full">
                Sample: {vm.analytics.query.jobsConsidered} jobs (limit {vm.analytics.query.limit}, offset{' '}
                {vm.analytics.query.offset})
                {vm.analytics.query.from ? ` from ${vm.analytics.query.from}` : ''}
                {vm.analytics.query.to ? ` to ${vm.analytics.query.to}` : ''}
              </span>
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
          <div className="dashboard-chart-card" data-testid="analytics-charts">
            <h3 className="dashboard-subheading">Branch / KPI comparison</h3>
            <div className="dashboard-chart-frame">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={primaryTrend} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: 'var(--accent-bg)' }} />
                  <Legend />
                  <Bar
                    dataKey="cycle"
                    name="Cycle (min)"
                    fill={chartColors.cycle}
                    radius={[8, 8, 2, 2]}
                  />
                  <Bar dataKey="bay" name="Bay %" fill={chartColors.bay} radius={[8, 8, 2, 2]} />
                  <Bar
                    dataKey="stockOut"
                    name="Stock-out %"
                    fill={chartColors.stockOut}
                    radius={[8, 8, 2, 2]}
                  />
                  <Bar
                    dataKey="partsBill"
                    name="Parts billed %"
                    fill={chartColors.partsBill}
                    radius={[8, 8, 2, 2]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
        {primaryTrend.length > 0 && (
          <div className="dashboard-chart-card" data-testid="analytics-line-chart">
            <h3 className="dashboard-subheading">Trend view (same KPI series)</h3>
            <div className="dashboard-chart-frame dashboard-chart-frame--compact">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={primaryTrend} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ stroke: 'var(--accent-border)' }} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="stockOut"
                    name="Stock-out %"
                    stroke={chartColors.stockOut}
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="partsBill"
                    name="Parts billed %"
                    stroke={chartColors.partsBill}
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
        {vm.analyticsBranches.length > 0 && (
          <p className="hint dashboard-meta-line">Branches in comparison: {vm.analyticsBranches.length}</p>
        )}
      </fieldset>
    </section>
  )
}
