import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ClipboardList,
  Clock,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { formatDurationHm } from '../../../utils/oemOverview'

export default function OEMOverviewMetrics({ kpis }) {
  const avgTat = kpis.avgTatHours !== null ? formatDurationHm(kpis.avgTatHours) : '—'
  const overdueCount = kpis.overdue ?? 0
  const warrantyTotal = kpis.total ?? 0
  const warrantyCalls = kpis.warrantyCalls ?? 0

  const cards = [
    {
      id: 'active',
      label: 'Active service tickets',
      actionLabel: 'View tickets',
      value: kpis.active ?? 0,
      to: '/oem/tickets?status=active',
      Icon: ClipboardList,
      isDuration: false,
      muted: false,
      meta: '',
      ariaLabel: `Active service tickets: ${kpis.active ?? 0}. View tickets`,
    },
    {
      id: 'warranty',
      label: 'In-warranty calls',
      actionLabel: 'View warranty',
      value: warrantyCalls,
      to: '/oem/warranty?status=in_warranty',
      Icon: ShieldCheck,
      isDuration: false,
      muted: false,
      meta: warrantyTotal > 0 ? `of ${warrantyTotal}` : '',
      ariaLabel: `In-warranty calls: ${warrantyCalls} of ${warrantyTotal} total calls. View warranty`,
    },
    {
      id: 'tat',
      label: 'Average turnaround time',
      actionLabel: 'View TAT',
      value: avgTat,
      to: '/oem/tat',
      Icon: Clock,
      isDuration: true,
      muted: false,
      meta: '',
      ariaLabel: `Average turnaround time: ${avgTat}, based on completed tickets. View TAT`,
    },
    {
      id: 'overdue',
      label: 'Overdue tickets',
      actionLabel: 'Review delays',
      value: overdueCount,
      to: '/oem/tat?filter=overdue',
      Icon: TriangleAlert,
      isDuration: false,
      muted: overdueCount === 0,
      meta: '',
      ariaLabel: `Overdue tickets: ${overdueCount}. Review delays`,
    },
  ]

  return (
    <nav className="oo-kpi-grid" aria-label="Key operational metrics">
      {cards.map(({ id, label, actionLabel, value, to, Icon, isDuration, muted, meta, ariaLabel }) => (
        <Link
          key={id}
          to={to}
          aria-label={ariaLabel}
          className={`oo-kpi-card is-${id}${muted ? ' is-zero-muted' : ''}`}
        >
          <span className="oo-kpi-icon" aria-hidden="true">
            <Icon size={23} strokeWidth={2} />
          </span>

          <span className="oo-kpi-body">
            <span className="oo-kpi-val-row">
              <strong className={'oo-kpi-val tabular-nums' + (isDuration ? ' is-duration' : '')}>
                {value}
              </strong>
              {meta && (
                <span className="oo-kpi-meta tabular-nums">{meta}</span>
              )}
            </span>
            <span className="oo-kpi-label">{label}</span>
            <span className="oo-kpi-action">
              <span>{actionLabel}</span>
              <ArrowRight
                size={14}
                strokeWidth={2.2}
                className="oo-cta-arrow"
                aria-hidden="true"
              />
            </span>
          </span>
        </Link>
      ))}
    </nav>
  )
}
