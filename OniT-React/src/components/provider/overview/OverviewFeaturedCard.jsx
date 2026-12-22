import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Headset,
  MapPin,
  Navigation,
  Sparkles,
  WifiOff,
} from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { formatInr } from '../../../utils/providerOverview'
import JobStatusPill from '../jobs/JobStatusPill'

export default function OverviewFeaturedCard({
  job,
  dashState,
  completedTodayCount = 0,
  todayEarnings = 0,
  hideAmounts = false,
  onStartOrContinue,
  onViewDetails,
  onDirections,
  onGoOnline,
  onReviewTopRequest,
}) {
  if (!job) {
    if (dashState === 'offline') {
      return (
        <section className="pov-state-card is-offline" aria-label="Availability status">
          <span className="pov-state-icon" aria-hidden="true">
            <WifiOff size={22} />
          </span>
          <div>
            <h2>You&apos;re currently offline.</h2>
            <p>Update your availability to receive new eligible job requests.</p>
          </div>
          <button type="button" className="pov-btn-teal" onClick={onGoOnline}>
            Go online
          </button>
        </section>
      )
    }
    if (dashState === 'incoming_only') {
      return (
        <section className="pov-state-card" aria-label="Incoming request available">
          <span className="pov-state-icon" aria-hidden="true">
            <Sparkles size={22} />
          </span>
          <div>
            <h2>No confirmed appointment yet</h2>
            <p>Review your incoming request to add a job to your schedule.</p>
          </div>
          <button type="button" className="pov-btn-teal" onClick={onReviewTopRequest}>
            <span>Review request</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </section>
      )
    }
    if (dashState === 'done_today') {
      return (
        <section className="pov-state-card" aria-label="Daily status">
          <span className="pov-state-icon" aria-hidden="true">
            <CheckCircle2 size={22} />
          </span>
          <div>
            <h2>You&apos;re done for today.</h2>
            <p className="tabular-nums">
              {completedTodayCount} completed {completedTodayCount === 1 ? 'job' : 'jobs'} ·{' '}
              {formatInr(todayEarnings, hideAmounts)} earned today
            </p>
          </div>
        </section>
      )
    }
    return (
      <section className="pov-state-card" aria-label="Ready for requests">
        <span className="pov-state-icon" aria-hidden="true">
          <CheckCircle2 size={22} />
        </span>
        <div>
          <h2>You&apos;re ready for new requests.</h2>
          <p>Eligible job requests matching your skills and service areas will appear here.</p>
          <div className="pov-state-links">
            <Link to="/provider/skills">Manage skills</Link>
            <Link to="/provider/areas">Manage service areas</Link>
          </div>
        </div>
      </section>
    )
  }

  const isInProgress = job.status === 'in_progress'
  const isPastDue = job.featureKind === 'past_due'
  const eyebrow = isInProgress
    ? 'SERVICE IN PROGRESS'
    : isPastDue
      ? 'APPOINTMENT TIME PASSED'
      : 'NEXT APPOINTMENT'

  return (
    <section className="pov-featured" aria-label={eyebrow}>
      <svg className="pov-feat-arcs" viewBox="0 0 360 250" fill="none" aria-hidden="true">
        <circle cx="320" cy="40" r="125" stroke="rgba(101, 224, 204, 0.09)" strokeWidth="1.5" />
        <circle cx="320" cy="40" r="185" stroke="rgba(101, 224, 204, 0.05)" strokeWidth="1" />
      </svg>

      <div className="pov-feat-top">
        <span className={'pov-feat-eyebrow' + (isPastDue ? ' is-amber' : '')}>{eyebrow}</span>
        <JobStatusPill status={job.status} dark />
      </div>

      <div className="pov-feat-mid">
        <div className="pov-feat-id">
          <span className="pov-feat-thumb" aria-hidden="true">
            <ServiceThumbnail
              serviceId={job.serviceId}
              size={72}
              className="pov-thumb-img"
              fallbackClassName="pov-thumb-fallback"
            />
          </span>

          <div className="min-w-0">
            <h2>{job.serviceName}</h2>
            <p className="pov-feat-task">{job.taskLabel}</p>
            <span className="pov-feat-ref tabular-nums">
              #{job.ref} · {job.sourceLabel}
            </span>
          </div>
        </div>

        <div className="pov-feat-earn">
          <span>
            {job.earningsInfo?.isUnavailable
              ? 'Provider earnings'
              : `${job.earningsInfo?.label || 'Estimated earnings'} (demo)`}
          </span>
          <strong className={job.earningsInfo?.isUnavailable ? 'is-pending' : 'tabular-nums'}>
            {job.earningsInfo?.isUnavailable
              ? 'Pending calculation'
              : formatInr(job.earningsInfo?.amount ?? job.estimatedEarnings, hideAmounts)}
          </strong>
        </div>
      </div>

      <ul className="pov-feat-meta">
        <li>
          <CalendarDays size={15} aria-hidden="true" />
          <span className="tabular-nums">{job.scheduledDate}</span>
        </li>
        <li>
          <Clock size={15} aria-hidden="true" />
          <span className="tabular-nums">{job.scheduledSlot}</span>
        </li>
        <li>
          <MapPin size={15} aria-hidden="true" />
          <span>{job.locationText}</span>
        </li>
      </ul>

      <div className="pov-feat-actions">
        <button
          type="button"
          className="pov-btn-white"
          onClick={() => onStartOrContinue(job)}
        >
          <span>{isInProgress ? 'Continue service' : 'Start service'}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="pov-btn-dark-ghost"
          onClick={() => onViewDetails(job)}
        >
          View details
        </button>

        {isInProgress ? (
          <Link to="/provider/support" className="pov-btn-dark-ghost">
            <Headset size={14} aria-hidden="true" />
            <span>Get help</span>
          </Link>
        ) : (
          <button
            type="button"
            className="pov-btn-dark-ghost"
            onClick={() => onDirections(job)}
          >
            <Navigation size={14} aria-hidden="true" />
            <span>Get directions</span>
          </button>
        )}
      </div>
    </section>
  )
}
