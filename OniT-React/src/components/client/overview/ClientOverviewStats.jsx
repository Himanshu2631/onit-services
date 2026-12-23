import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CircleCheck,
  ClipboardList,
  Clock,
  ReceiptIndianRupee,
} from 'lucide-react'
import './clientOverviewStats.css'

export default function ClientOverviewStats({ kpis }) {
  const totalCount = kpis?.total ?? 0
  const activeCount = kpis?.active ?? 0
  const resolvedCount = kpis?.resolved ?? 0
  const outstandingAmount = kpis?.outstandingAmount ?? 0
  const overdueCount = kpis?.overdueCount ?? 0

  const formattedOutstanding = `₹${Number(outstandingAmount || 0).toLocaleString('en-IN')}`

  const cards = [
    {
      id: 'total',
      label: 'Total service requests',
      actionLabel: 'View requests',
      value: totalCount,
      badge: '',
      to: '/client/tickets',
      Icon: ClipboardList,
      isCurrency: false,
      muted: false,
    },
    {
      id: 'active',
      label: 'Active tickets',
      actionLabel: 'Track tickets',
      value: activeCount,
      badge: '',
      to: '/client/tickets?tab=active',
      Icon: Clock,
      isCurrency: false,
      muted: false,
    },
    {
      id: 'resolved',
      label: 'Resolved tickets',
      actionLabel: 'View history',
      value: resolvedCount,
      badge: '',
      to: '/client/tickets?tab=completed',
      Icon: CircleCheck,
      isCurrency: false,
      muted: false,
    },
    {
      id: 'invoices',
      label: 'Outstanding invoices',
      actionLabel: 'View invoices',
      value: formattedOutstanding,
      badge: overdueCount > 0 ? `${overdueCount} overdue` : '',
      to: outstandingAmount > 0 ? '/client/invoices?status=outstanding' : '/client/invoices',
      Icon: ReceiptIndianRupee,
      isCurrency: true,
      muted: outstandingAmount === 0 && overdueCount === 0,
    },
  ]

  return (
    <nav className="cl-stats-grid" aria-label="Operations summary statistics">
      {cards.map(({ id, label, actionLabel, value, badge, to, Icon, isCurrency, muted }) => (
        <Link
          key={id}
          to={to}
          className={`cl-stat-card is-${id}${muted ? ' is-zero-muted' : ''}`}
        >
          <span className="cl-stat-card-icon" aria-hidden="true">
            <Icon size={23} strokeWidth={2} />
          </span>

          <span className="cl-stat-card-body">
            <span className="cl-stat-val-row">
              <strong className={'cl-stat-card-val tabular-nums' + (isCurrency ? ' is-currency' : '')}>
                {value}
              </strong>
              {badge && (
                <span className="cl-stat-overdue-badge tabular-nums">{badge}</span>
              )}
            </span>
            <span className="cl-stat-card-label">{label}</span>
            <span className="cl-stat-card-action">
              <span>{actionLabel}</span>
              <ArrowRight
                size={14}
                strokeWidth={2.2}
                className="cl-stat-card-arrow"
                aria-hidden="true"
              />
            </span>
          </span>
        </Link>
      ))}
    </nav>
  )
}
