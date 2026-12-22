import { ClipboardList, FileClock, ShieldCheck, ShieldOff } from 'lucide-react'

export default function WarrantySummaryCards({
  summary,
  statusFilter,
  onSelectStatus,
}) {
  const cards = [
    {
      key: 'all',
      label: 'Total OEM calls',
      value: summary.total,
      sub: 'Click to view all records',
      tone: 'is-blue',
      Icon: ClipboardList,
    },
    {
      key: 'in_warranty',
      label: 'In warranty',
      value: summary.inWarranty,
      sub:
        summary.inWarrantyPct !== null
          ? `${summary.inWarrantyPct}% of OEM calls`
          : '—',
      tone: 'is-teal',
      Icon: ShieldCheck,
    },
    {
      key: 'out_of_warranty',
      label: 'Expired / non-warranty',
      value: summary.outOfWarranty,
      sub:
        summary.outOfWarrantyPct !== null
          ? `${summary.outOfWarrantyPct}% of OEM calls`
          : '—',
      tone: 'is-neutral',
      Icon: ShieldOff,
    },
    {
      key: 'pending_verification',
      label: 'Pending verification',
      value: summary.pending,
      sub:
        summary.pendingPct !== null
          ? `${summary.pendingPct}% requiring check`
          : '—',
      tone: 'is-amber',
      Icon: FileClock,
    },
  ]

  return (
    <section className="owm-summary-grid" aria-label="Warranty classification summary">
      {cards.map(({ key, label, value, sub, tone, Icon }) => {
        const selected = key !== 'all' && statusFilter === key
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            className={`owm-kpi-card ${tone}${selected ? ' is-selected' : ''}`}
            onClick={() => onSelectStatus(key === statusFilter ? 'all' : key)}
          >
            <span className="owm-kpi-icon" aria-hidden="true">
              <Icon size={18} strokeWidth={2} />
            </span>
            <div className="owm-kpi-body">
              <span className="owm-kpi-label">{label}</span>
              <strong className="owm-kpi-val tabular-nums">{value}</strong>
              <small className="owm-kpi-sub tabular-nums">{sub}</small>
            </div>
          </button>
        )
      })}
    </section>
  )
}
