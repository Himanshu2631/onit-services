import { BriefcaseBusiness, CalendarDays, CalendarRange, Wallet } from 'lucide-react'
import { formatInr } from '../../../utils/providerEarnings'

export default function EarningsSnapshotCard({ snapshot, hideAmounts }) {
  const cells = [
    { key: 'today', label: 'Today', value: formatInr(snapshot.today, hideAmounts), Icon: CalendarDays },
    { key: 'week', label: 'This week', value: formatInr(snapshot.thisWeek, hideAmounts), Icon: CalendarRange },
    { key: 'month', label: 'This month', value: formatInr(snapshot.thisMonth, hideAmounts), Icon: Wallet },
    {
      key: 'avg',
      label: 'Average per job',
      value: snapshot.avgPerJob !== null ? formatInr(snapshot.avgPerJob, hideAmounts) : '—',
      Icon: BriefcaseBusiness,
    },
  ]

  return (
    <section className="pea-card pea-snap-card" aria-labelledby="pea-snap-heading">
      <div className="pea-snap-head">
        <h2 id="pea-snap-heading">Earnings at a glance</h2>
        <small>Calendar periods</small>
      </div>

      <dl className="pea-snap-grid">
        {cells.map(({ key, label, value, Icon }) => (
          <div key={key} className="pea-snap-cell">
            <span className="pea-snap-icon" aria-hidden="true">
              <Icon size={17} strokeWidth={2} />
            </span>
            <div>
              <dt>{label}</dt>
              <dd className="tabular-nums">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  )
}
