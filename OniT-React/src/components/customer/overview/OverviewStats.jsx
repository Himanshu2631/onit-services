import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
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
      label: 'Active bookings',
      value: activeCount,
      to: '/customer/bookings?tab=active',
      Icon: CalendarClock,
      muted: false,
    },
    {
      id: 'completed',
      label: 'Completed services',
      value: completedCount,
      to: '/customer/bookings?tab=completed',
      Icon: CircleCheck,
      muted: false,
    },
    {
      id: 'complaints',
      label: 'Open complaints',
      value: complaintCount,
      to: '/customer/support',
      Icon: MessageSquareWarning,
      muted: complaintCount === 0,
    },
    {
      id: 'reviews',
      label: 'Pending reviews',
      value: reviewCount,
      to: '/customer/reviews',
      Icon: Star,
      muted: reviewCount === 0,
    },
  ]

  return (
    <nav className="co-stats-grid" aria-label="Booking summary statistics">
      {cards.map(({ id, label, value, to, Icon, muted }) => (
        <Link
          key={id}
          to={to}
          className={`co-stat-card is-${id}${muted ? ' is-zero-muted' : ''}`}
        >
          <span className="co-stat-card-top">
            <span className="co-stat-card-icon" aria-hidden="true">
              <Icon size={20} strokeWidth={2} />
            </span>
            <ArrowUpRight
              size={17}
              strokeWidth={2}
              className="co-stat-card-arrow"
              aria-hidden="true"
            />
          </span>
          <strong className="co-stat-card-val tabular-nums">{value}</strong>
          <span className="co-stat-card-label">{label}</span>
        </Link>
      ))}
    </nav>
  )
}
