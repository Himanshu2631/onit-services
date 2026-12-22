import { Boxes, ClipboardList, IndianRupee, Package } from 'lucide-react'
import { formatInrExact } from '../../../utils/oemParts'

export default function PartsSummaryCards({ summary }) {
  const cards = [
    {
      label: 'Parts consumed',
      value: summary.totalQuantity,
      sub:
        summary.recordCount > 0
          ? `Across ${summary.recordCount} consumption ${summary.recordCount === 1 ? 'record' : 'records'}`
          : 'No usage recorded yet',
      tone: 'is-teal',
      Icon: Package,
    },
    {
      label: 'Total expenditure',
      value: formatInrExact(summary.totalExpenditure),
      sub: 'Reconciled recorded cost',
      tone: 'is-blue',
      Icon: IndianRupee,
    },
    {
      label: 'Linked tickets',
      value: summary.uniqueTickets,
      sub: 'Unique service tickets',
      tone: 'is-purple',
      Icon: ClipboardList,
    },
    {
      label: 'Unique parts used',
      value: summary.uniqueParts,
      sub: 'Distinct spare part IDs',
      tone: 'is-amber',
      Icon: Boxes,
    },
  ]

  return (
    <section className="opm-summary-grid" aria-label="Parts consumption summary">
      {cards.map(({ label, value, sub, tone, Icon }) => (
        <article key={label} className={`opm-kpi-card ${tone}`}>
          <div className="opm-kpi-top">
            <span className="opm-kpi-icon" aria-hidden="true">
              <Icon size={18} strokeWidth={2} />
            </span>
          </div>
          <div className="opm-kpi-body">
            <span className="opm-kpi-label">{label}</span>
            <strong className="opm-kpi-val tabular-nums">{value}</strong>
            <small className="opm-kpi-sub">{sub}</small>
          </div>
        </article>
      ))}
    </section>
  )
}
