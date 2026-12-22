import { Activity, CircleCheck, ClipboardList, UserRoundSearch } from 'lucide-react'

export default function RequestSummaryCards({
  summary,
  statusFilter = 'all',
  onSelectStatus,
}) {
  const cards = [
    {
      key: 'all',
      label: 'Total requests',
      value: summary.total ?? 0,
      Icon: ClipboardList,
    },
    {
      key: 'awaiting_assignment',
      label: 'Awaiting assignment',
      value: summary.awaitingAssignment ?? 0,
      Icon: UserRoundSearch,
    },
    {
      key: 'in_progress',
      label: 'In progress',
      value: summary.inProgress ?? 0,
      Icon: Activity,
    },
    {
      key: 'completed',
      label: 'Completed',
      value: summary.completed ?? 0,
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
    <div className="crq-stats-grid" role="group" aria-label="Quick filter service requests">
      {cards.map(({ key, label, value, Icon }) => {
        const selected = statusFilter === key
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            className={`crq-stat-card is-${key}${selected ? ' is-selected' : ''}`}
            onClick={() => handleClick(key)}
          >
            <span className="crq-stat-icon" aria-hidden="true">
              <Icon size={20} strokeWidth={2} />
            </span>
            <strong className="crq-stat-val tabular-nums">{value}</strong>
            <span className="crq-stat-label">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
