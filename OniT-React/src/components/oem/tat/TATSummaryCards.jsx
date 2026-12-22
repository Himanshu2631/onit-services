import { CircleCheck, ClockAlert, Target, TriangleAlert } from 'lucide-react'

function CircularProgress({ percent = 0, color = '#2563A6' }) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0))
  const r = 15
  const c = 2 * Math.PI * r
  const offset = c - (clamped / 100) * c
  return (
    <svg
      className="otat-ring"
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
      />
    </svg>
  )
}

export default function TATSummaryCards({ summary, activeStateFilter, onSelectCard }) {
  const cards = [
    {
      key: 'on_track',
      label: 'On track',
      value: summary.onTrack,
      sub: 'Within turnaround window',
      tone: 'is-teal',
      Icon: CircleCheck,
    },
    {
      key: 'at_risk',
      label: 'At risk',
      value: summary.atRisk,
      sub: 'Approaching deadline',
      tone: 'is-amber',
      Icon: ClockAlert,
    },
    {
      key: 'overdue',
      label: 'Overdue',
      value: summary.overdue,
      sub: 'Active tickets past target',
      tone: 'is-red',
      Icon: TriangleAlert,
    },
    {
      key: 'resolved_within_target',
      label: 'Resolved within target',
      value: summary.withinTargetPct !== null ? `${summary.withinTargetPct}%` : '—',
      sub:
        summary.resolvedTotal > 0
          ? `${summary.resolvedWithin} of ${summary.resolvedTotal} completed`
          : 'No resolved timestamps',
      tone: 'is-blue',
      Icon: Target,
      showRing: summary.withinTargetPct !== null,
      ringPct: summary.withinTargetPct || 0,
    },
  ]

  return (
    <section className="otat-summary-grid" aria-label="Turnaround time summary">
      {cards.map(({ key, label, value, sub, tone, Icon, showRing, ringPct }) => {
        const selected = activeStateFilter === key
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            className={`otat-kpi-card ${tone}${selected ? ' is-selected' : ''}`}
            onClick={() => onSelectCard(key)}
          >
            <div className="otat-kpi-top">
              <span className="otat-kpi-icon" aria-hidden="true">
                <Icon size={19} strokeWidth={2} />
              </span>
              {showRing && <CircularProgress percent={ringPct} color="#2563A6" />}
            </div>
            <div className="otat-kpi-body">
              <span className="otat-kpi-label">{label}</span>
              <strong className="otat-kpi-val tabular-nums">{value}</strong>
              <small className="otat-kpi-sub tabular-nums">{sub}</small>
            </div>
          </button>
        )
      })}
    </section>
  )
}
