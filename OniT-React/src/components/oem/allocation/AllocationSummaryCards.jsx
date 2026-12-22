import { ClipboardList, Timer, TriangleAlert, Users } from 'lucide-react'

export default function AllocationSummaryCards({
  summary,
  activeCard = '',
  onSelectCard,
}) {
  const cards = [
    {
      key: 'unassigned',
      label: 'Unassigned tickets',
      value: summary.unassignedCount,
      sub: 'Awaiting technician assignment',
      tone: 'is-teal',
      Icon: ClipboardList,
    },
    {
      key: 'urgent',
      label: 'Urgent requests',
      value: summary.urgentCount,
      sub: 'Urgent unassigned tickets',
      tone: 'is-red',
      Icon: TriangleAlert,
    },
    {
      key: 'eligible',
      label: 'Eligible technicians',
      value: summary.eligibleTechniciansCount,
      sub: 'Distinct matching pros',
      tone: 'is-blue',
      Icon: Users,
    },
    {
      key: 'at_risk',
      label: 'At risk & overdue',
      value: summary.atRiskOrOverdueCount,
      sub: 'Based on TAT targets',
      tone: 'is-amber',
      Icon: Timer,
    },
  ]

  return (
    <section className="oal-summary-grid" aria-label="Allocation summary">
      {cards.map(({ key, label, value, sub, tone, Icon }) => {
        const selected = activeCard === key
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            className={`oal-kpi-card ${tone}${selected ? ' is-selected' : ''}`}
            onClick={() => onSelectCard(key)}
          >
            <span className="oal-kpi-icon" aria-hidden="true">
              <Icon size={18} strokeWidth={2} />
            </span>
            <div className="oal-kpi-body">
              <span className="oal-kpi-label">{label}</span>
              <strong className="oal-kpi-val tabular-nums">{value}</strong>
              <small className="oal-kpi-sub">{sub}</small>
            </div>
          </button>
        )
      })}
    </section>
  )
}
