import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  CircleCheck,
  Clock,
  IndianRupee,
} from 'lucide-react'
import { formatInr, formatResolutionDuration } from '../../../utils/corporateReports'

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
      className="cr-sparkline"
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
      className="cr-ring"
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
        className="cr-ring-progress"
      />
    </svg>
  )
}

export default function ReportMetricCards({
  metrics,
  trendSeries = [],
  comparison = null,
}) {
  const resolutionLabel =
    metrics.resolutionSampleCount === 1
      ? 'Based on 1 completed request'
      : `Based on ${metrics.resolutionSampleCount} completed requests`

  return (
    <section className="cr-metrics-grid" aria-label="Report key metrics">
      {/* 1. Total Requests */}
      <article className="cr-metric-card is-teal">
        <div className="cr-metric-top">
          <span className="cr-metric-icon" aria-hidden="true">
            <Activity size={19} strokeWidth={2} />
          </span>
          <MiniSparkline points={trendSeries} color="#00766C" />
        </div>
        <div className="cr-metric-body">
          <span className="cr-metric-label">Total requests</span>
          <strong className="cr-metric-val tabular-nums">{metrics.total}</strong>
          {comparison ? (
            <small className="cr-metric-sub tabular-nums">{comparison.label}</small>
          ) : (
            <small className="cr-metric-sub">Filtered reporting period</small>
          )}
        </div>
      </article>

      {/* 2. Completion Rate */}
      <article className="cr-metric-card is-blue">
        <div className="cr-metric-top">
          <span className="cr-metric-icon" aria-hidden="true">
            <CircleCheck size={19} strokeWidth={2} />
          </span>
          {metrics.completionRate !== null && (
            <CircularProgress percent={metrics.completionRate} color="#2563A6" />
          )}
        </div>
        <div className="cr-metric-body">
          <span className="cr-metric-label">Completion rate</span>
          <strong className="cr-metric-val tabular-nums">
            {metrics.completionRate !== null ? `${metrics.completionRate}%` : '—'}
          </strong>
          <small className="cr-metric-sub tabular-nums">
            {metrics.total > 0
              ? `${metrics.completed} of ${metrics.total} requests completed`
              : 'No requests in range'}
          </small>
        </div>
      </article>

      {/* 3. Average Resolution Time */}
      <article className="cr-metric-card is-purple">
        <div className="cr-metric-top">
          <span className="cr-metric-icon" aria-hidden="true">
            <Clock size={19} strokeWidth={2} />
          </span>
        </div>
        <div className="cr-metric-body">
          <span className="cr-metric-label">Average resolution time</span>
          <strong className="cr-metric-val tabular-nums">
            {metrics.avgResolutionHours !== null
              ? formatResolutionDuration(metrics.avgResolutionHours)
              : '—'}
          </strong>
          <small className="cr-metric-sub tabular-nums">
            {metrics.resolutionSampleCount > 0
              ? resolutionLabel
              : 'No valid completion timestamps'}
          </small>
        </div>
      </article>

      {/* 4. Outstanding Invoices */}
      <Link to="/client/invoices" className="cr-metric-card is-amber is-interactive">
        <div className="cr-metric-top">
          <span className="cr-metric-icon" aria-hidden="true">
            <IndianRupee size={19} strokeWidth={2} />
          </span>
          <span className="cr-metric-cta">
            <span>View invoices</span>
            <ArrowRight size={13} aria-hidden="true" />
          </span>
        </div>
        <div className="cr-metric-body">
          <span className="cr-metric-label">Outstanding invoices</span>
          <strong className="cr-metric-val tabular-nums">
            {formatInr(metrics.outstandingAmount)}
          </strong>
          <small className="cr-metric-sub tabular-nums">
            {metrics.outstandingInvoiceCount > 0
              ? `${metrics.outstandingInvoiceCount} unpaid ${metrics.outstandingInvoiceCount === 1 ? 'invoice' : 'invoices'}`
              : 'No unpaid invoices in filter'}
          </small>
        </div>
      </Link>
    </section>
  )
}
