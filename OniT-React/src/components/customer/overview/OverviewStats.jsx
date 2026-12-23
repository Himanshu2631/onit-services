import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarClock,
  CircleCheck,
  MessageSquareWarning,
  Star,
} from 'lucide-react'

export default function OverviewStats({ metrics }) {
  const activeCount = metrics.openJobs ?? 0
  const completedCount = metrics.completedJobs ?? 0
  const complaintCount = metrics.openComplaints ?? 0
  const reviewCount = metrics.pendingReviews ?? 0

  const cards = [
    {
      id: 'active',
      label: activeCount === 0 ? 'No active bookings' : 'Active bookings',
      actionLabel: activeCount === 0 ? 'Book a service' : 'Track bookings',
      value: activeCount,
      to: activeCount === 0 ? '/services' : '/customer/bookings?tab=active',
      Icon: CalendarClock,
      muted: activeCount === 0,
    },
    {
      id: 'completed',
      label: completedCount === 0 ? 'No completed services' : 'Completed services',
      actionLabel: completedCount === 0 ? 'View bookings' : 'View history',
      value: completedCount,
      to: completedCount === 0 ? '/customer/bookings' : '/customer/bookings?tab=completed',
      Icon: CircleCheck,
      muted: completedCount === 0,
    },
    {
      id: 'complaints',
      label: complaintCount === 0 ? 'No open complaints' : 'Open complaints',
      actionLabel: complaintCount === 0 ? 'Get support' : 'View complaints',
      value: complaintCount,
      to: complaintCount === 0 ? '/customer/support' : '/customer/support?status=open',
      Icon: MessageSquareWarning,
      muted: complaintCount === 0,
    },
    {
      id: 'reviews',
      label: reviewCount === 0 ? 'No pending reviews' : 'Pending reviews',
      actionLabel: reviewCount === 0 ? 'View reviews' : 'Write review',
      value: reviewCount,
      to: reviewCount === 0 ? '/customer/reviews' : '/customer/reviews#pending-reviews-heading',
      Icon: Star,
      muted: reviewCount === 0,
    },
  ]

  return (
    <nav className="co-stats-grid" aria-label="Booking summary statistics">
      {cards.map(({ id, label, actionLabel, value, to, Icon, muted }) => (
        <Link
          key={id}
          to={to}
          className={`co-stat-card is-${id}${muted ? ' is-zero-muted' : ''}`}
        >
          <span className="co-stat-card-icon" aria-hidden="true">
            <Icon size={23} strokeWidth={2} />
          </span>

          <span className="co-stat-card-body">
            <strong className="co-stat-card-val tabular-nums">{value}</strong>
            <span className="co-stat-card-label">{label}</span>
            <span className="co-stat-card-action">
              <span>{actionLabel}</span>
              <ArrowRight
                size={14}
                strokeWidth={2.2}
                className="co-stat-card-arrow"
                aria-hidden="true"
              />
            </span>
          </span>
        </Link>
      ))}
    </nav>
  )
}
