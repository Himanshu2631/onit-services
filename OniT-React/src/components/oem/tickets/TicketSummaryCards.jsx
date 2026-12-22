import { Activity, ClipboardList, TriangleAlert, UserRoundSearch } from 'lucide-react'

export default function TicketSummaryCards({ summary, quickFilter, onSelect }) {
  const cards = [
    {
      key: 'all',
      label: 'Total tickets',
      value: summary.total,
      sub: 'In current category scope',
      tone: 'is-teal',
      Icon: ClipboardList,
    },
    {
      key: 'awaiting',
      label: 'Awaiting assignment',
      value: summary.awaitingAssignment,
      sub: 'Active unassigned requests',
      tone: 'is-amber',
      Icon: UserRoundSearch,
    },
    {
      key: 'in_progress',
      label: 'In progress',
      value: summary.inProgress,
      sub: 'Currently being serviced',
      tone: 'is-blue',
      Icon: Activity,
    },
    {
      key: 'overdue',
      label: 'Overdue',
      value: summary.overdue,
      sub: 'Active tickets past TAT target',
      tone: 'is-red',
      Icon: TriangleAlert,
    },
  ]

  return (
    <section className="otk-summary-grid" aria-label="Service ticket summary">
      {cards.map(({ key, label, value, sub, tone, Icon }) => {
        const selected = key !== 'all' && quickFilter === key
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            className={`otk-kpi-card ${tone}${selected ? ' is-selected' : ''}`}
            onClick={() => onSelect(key === quickFilter ? 'all' : key)}
          >
            <span className="otk-kpi-icon" aria-hidden="true">
              <Icon size={18} strokeWidth={2} />
            </span>
            <div className="otk-kpi-body">
              <span className="otk-kpi-label">{label}</span>
              <strong className="otk-kpi-val tabular-nums">{value}</strong>
              <small className="otk-kpi-sub">{sub}</small>
            </div>
          </button>
        )
      })}
    </section>
  )
}
