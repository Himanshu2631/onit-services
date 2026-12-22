import { CircleAlert, CircleCheck, MessagesSquare, SearchCheck } from 'lucide-react'

export default function ComplaintSummaryCards({
  counts,
  statusFilter = 'all',
  onSelectStatus,
}) {
  const cards = [
    {
      key: 'all',
      label: 'Total complaints',
      value: counts.total ?? 0,
      Icon: MessagesSquare,
    },
    {
      key: 'open',
      label: 'Open',
      value: counts.open ?? 0,
      Icon: CircleAlert,
    },
    {
      key: 'investigating',
      label: 'Investigating',
      value: counts.investigating ?? 0,
      Icon: SearchCheck,
    },
    {
      key: 'resolved',
      label: 'Resolved',
      value: counts.resolved ?? 0,
      Icon: CircleCheck,
    },
  ]

  function handleClick(key) {
    if (key === 'all' || statusFilter === key) {
      onSelectStatus('all')
    } else {
      onSelectStatus(key)
    }
  }

  return (
    <div className="cc-stats-grid" role="group" aria-label="Filter complaints by status">
      {cards.map(({ key, label, value, Icon }) => {
        const selected = statusFilter === key
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            className={`cc-stat-card is-${key}${selected ? ' is-selected' : ''}`}
            onClick={() => handleClick(key)}
          >
            <span className="cc-stat-top">
              <span className="cc-stat-icon" aria-hidden="true">
                <Icon size={20} strokeWidth={2} />
              </span>
            </span>
            <strong className="cc-stat-val tabular-nums">{value}</strong>
            <span className="cc-stat-label">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
