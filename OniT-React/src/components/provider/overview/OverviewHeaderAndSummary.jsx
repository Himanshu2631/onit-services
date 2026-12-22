import { Link } from 'react-router-dom'
import {
  BriefcaseBusiness,
  CalendarDays,
  CircleCheck,
  ClipboardList,
  Star,
} from 'lucide-react'
import { getFirstName, getTimeBasedGreeting } from '../../../utils/providerOverview'

export default function OverviewHeaderAndSummary({
  providerName,
  summarySentence,
  todayLabel,
  kpis,
}) {
  const greeting = getTimeBasedGreeting()
  const firstName = getFirstName(providerName)
  const ratingText =
    kpis.rating !== null && kpis.rating !== undefined
      ? `${kpis.rating.toFixed(1)}/5`
      : '—'

  return (
    <>
      <header className="pov-header">
        <div className="min-w-0">
          <h1>
            {greeting}, <span>{firstName}</span>
          </h1>
          <p>{summarySentence}</p>
        </div>

        <span className="pov-date-pill tabular-nums">
          <CalendarDays size={15} aria-hidden="true" />
          <span>{todayLabel}</span>
        </span>
      </header>

      <nav className="pov-summary-strip" aria-label="Daily partner summary">
        <Link to="/provider/requests" className="pov-sum-cell">
          <span className="pov-sum-icon" aria-hidden="true">
            <ClipboardList size={19} strokeWidth={2} />
          </span>
          <div className="pov-sum-copy">
            <strong className="tabular-nums">{kpis.newRequests}</strong>
            <span>New requests</span>
          </div>
        </Link>

        <Link to="/provider/jobs" className="pov-sum-cell">
          <span className="pov-sum-icon" aria-hidden="true">
            <BriefcaseBusiness size={19} strokeWidth={2} />
          </span>
          <div className="pov-sum-copy">
            <strong className="tabular-nums">{kpis.activeJobs}</strong>
            <span>Active jobs</span>
          </div>
        </Link>

        <Link to="/provider/jobs" className="pov-sum-cell">
          <span className="pov-sum-icon" aria-hidden="true">
            <CircleCheck size={19} strokeWidth={2} />
          </span>
          <div className="pov-sum-copy">
            <strong className="tabular-nums">{kpis.completedToday}</strong>
            <span>Completed today</span>
          </div>
        </Link>

        <Link to="/provider/reviews" className="pov-sum-cell">
          <span className="pov-sum-icon is-gold" aria-hidden="true">
            <Star size={19} fill="#F5A623" stroke="#F5A623" />
          </span>
          <div className="pov-sum-copy">
            <strong className="tabular-nums">{ratingText}</strong>
            <span>Customer rating</span>
          </div>
        </Link>
      </nav>
    </>
  )
}
