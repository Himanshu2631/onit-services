import { Activity, CircleCheck, Clock, ShieldCheck } from 'lucide-react'
import { formatMisTatHours } from '../../../utils/oemReports'

function MiniSparkline({ points = [], color = '#00766C' }) {
  const vals = points.map((p) => Number(p.created) || 0)
  if (vals.length < 2 || vals.every((v) => v === 0)) return null
  const max = Math.max(...vals, 1)
  const w = 72
  const h = 28
  const pad = 3
  const stepX = (w - pad * 2) / (vals.length - 1)
  const coords = vals.map((v, i) => {
    const x = pad + i * stepX
    const y = h - pad - (v / max) * (h - pad * 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  return (
    <svg
      className="mis-sparkline"
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <polyline
        points={coords.join(' ')}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CircularProgress({ percent = 0, color = '#2563A6' }) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0))
  const r = 15
  const c = 2 * Math.PI * r
  const offset = c - (clamped / 100) * c
  return (
    <svg
      className="mis-ring"
      width="38"
      height="38"
      viewBox="0 0 38 38"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx="19"
        cy="19"
        r={r}
        fill="none"
        stroke="rgba(37, 99, 166, 0.16)"
        strokeWidth="4"
      />
      <circle
        cx="19"
        cy="19"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 19 19)"
        className="mis-ring-progress"
      />
    </svg>
  )
}

export default function MISMetricCards({
  kpis,
  trendSeries = [],
  comparisons = {},
}) {
  return (
    <section className="mis-metrics-grid" aria-label="Primary MIS metrics">
      {/* 1. Total Service Requests */}
      <article className="mis-metric-card is-teal">
        <div className="mis-metric-top">
          <span className="mis-metric-icon" aria-hidden="true">
            <Activity size={19} strokeWidth={2} />
          </span>
          <MiniSparkline points={trendSeries} color="#00766C" />
        </div>
        <div className="mis-metric-body">
          <span className="mis-metric-label">Total service requests</span>
          <strong className="mis-metric-val tabular-nums">{kpis.total}</strong>
          <small className="mis-metric-sub tabular-nums">
            {kpis.installations} {kpis.installations === 1 ? 'installation' : 'installations'} ·{' '}
            {kpis.repairs} {kpis.repairs === 1 ? 'repair' : 'repairs'}
          </small>
          {comparisons.total && (
            <span className="mis-metric-delta tabular-nums">{comparisons.total.label}</span>
          )}
        </div>
      </article>

      {/* 2. Completion Rate */}
      <article className="mis-metric-card is-blue">
        <div className="mis-metric-top">
          <span className="mis-metric-icon" aria-hidden="true">
            <CircleCheck size={19} strokeWidth={2} />
          </span>
          {kpis.completionRate !== null && (
            <CircularProgress percent={kpis.completionRate} color="#2563A6" />
          )}
        </div>
        <div className="mis-metric-body">
          <span className="mis-metric-label">Completion rate</span>
          <strong className="mis-metric-val tabular-nums">
            {kpis.completionRate !== null ? `${kpis.completionRate}%` : '—'}
          </strong>
          <small className="mis-metric-sub tabular-nums">
            {kpis.total > 0
              ? `${kpis.completed} of ${kpis.total} tickets completed`
              : 'No tickets in selected scope'}
          </small>
          {comparisons.completionRate && (
            <span className="mis-metric-delta tabular-nums">
              {comparisons.completionRate.label}
            </span>
          )}
        </div>
      </article>

      {/* 3. Average Turnaround Time */}
      <article className="mis-metric-card is-purple">
        <div className="mis-metric-top">
          <span className="mis-metric-icon" aria-hidden="true">
            <Clock size={19} strokeWidth={2} />
          </span>
        </div>
        <div className="mis-metric-body">
          <span className="mis-metric-label">Average turnaround time</span>
          <strong className="mis-metric-val tabular-nums">
            {formatMisTatHours(kpis.avgTatHours)}
          </strong>
          <small className="mis-metric-sub tabular-nums">
            {kpis.withinTargetPct !== null
              ? `${kpis.withinTargetPct}% within target (n=${kpis.tatSampleCount})`
              : 'No valid completion timestamps'}
          </small>
          {comparisons.avgTatHours && (
            <span className="mis-metric-delta tabular-nums">{comparisons.avgTatHours.label}</span>
          )}
        </div>
      </article>

      {/* 4. Warranty Calls */}
      <article className="mis-metric-card is-amber">
        <div className="mis-metric-top">
          <span className="mis-metric-icon" aria-hidden="true">
            <ShieldCheck size={19} strokeWidth={2} />
          </span>
        </div>
        <div className="mis-metric-body">
          <span className="mis-metric-label">Warranty calls</span>
          <strong className="mis-metric-val tabular-nums">{kpis.warrantyCalls}</strong>
          <small className="mis-metric-sub tabular-nums">
            {kpis.warrantyPct !== null
              ? `${kpis.warrantyPct}% in-warranty service tickets`
              : 'No applicable tickets'}
          </small>
          {comparisons.warrantyCalls && (
            <span className="mis-metric-delta tabular-nums">
              {comparisons.warrantyCalls.label}
            </span>
          )}
        </div>
      </article>
    </section>
  )
}
