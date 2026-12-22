import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Clock, MapPin, Navigation, Wallet } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { formatInr } from '../../../utils/providerEarnings'
import JobStatusPill from './JobStatusPill'

export default function JobCard({
  job,
  acceptingId = '',
  onAccept,
  onStartOrContinue,
  onViewDetails,
  onDirections,
}) {
  const isAccepting = acceptingId === job.id

  return (
    <article className="pjb-card">
      <div className="pjb-card-top">
        <div className="pjb-card-svc">
          <span className="pjb-thumb-box" aria-hidden="true">
            <ServiceThumbnail
              serviceId={job.serviceId}
              size={50}
              className="pjb-thumb-img"
              fallbackClassName="pjb-thumb-fallback"
            />
          </span>

          <div className="min-w-0">
            <h3>{job.serviceName}</h3>
            <p className="pjb-card-task">{job.taskLabel}</p>
            <small className="pjb-card-ref tabular-nums">
              #{job.ref} · {job.sourceLabel}
            </small>
          </div>
        </div>

        <div className="pjb-card-badges">
          <JobStatusPill status={job.status} />
          {job.isPastSlot && <span className="pjb-past-tag">Time passed</span>}
        </div>
      </div>

      <dl className="pjb-card-meta">
        <div>
          <dt><CalendarDays size={14} aria-hidden="true" />Date</dt>
          <dd className="tabular-nums">{job.scheduledDate || 'Not scheduled'}</dd>
        </div>
        <div>
          <dt><Clock size={14} aria-hidden="true" />Time</dt>
          <dd className="tabular-nums">{job.scheduledSlot || '—'}</dd>
        </div>
        <div className="is-full">
          <dt><MapPin size={14} aria-hidden="true" />Location</dt>
          <dd>{job.locationText}</dd>
        </div>
      </dl>

      <div className="pjb-card-earn">
        <span>
          <Wallet size={14} aria-hidden="true" />
          {job.earningsInfo?.isUnavailable
            ? 'Provider earnings'
            : job.earningsInfo?.label || 'Estimated earnings'}
        </span>
        <strong className="tabular-nums">
          {job.status === 'cancelled'
            ? '—'
            : job.earningsInfo?.isUnavailable
              ? 'Pending calculation'
              : formatInr(job.earningsInfo?.amount ?? job.estimatedEarnings)}
        </strong>
      </div>

      <div className="pjb-card-foot">
        <button
          type="button"
          className="pjb-btn-outline"
          onClick={() => onViewDetails(job)}
        >
          View details
        </button>

        {job.status === 'assigned' && (
          <button
            type="button"
            className="pjb-btn-primary"
            disabled={isAccepting}
            onClick={() => onAccept(job)}
          >
            <span>{isAccepting ? 'Accepting...' : 'Accept job'}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        )}

        {job.status === 'accepted' && (
          <div className="pjb-inline-pair">
            <button
              type="button"
              className="pjb-icon-action"
              aria-label={`Get directions for #${job.ref}`}
              title="Get directions"
              onClick={() => onDirections(job)}
            >
              <Navigation size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pjb-btn-primary"
              onClick={() => onStartOrContinue(job)}
            >
              <span>Start service</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        {job.status === 'in_progress' && (
          <button
            type="button"
            className="pjb-btn-primary"
            onClick={() => onStartOrContinue(job)}
          >
            <span>Continue service</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        )}

        {job.status === 'completed' && job.earning && (
          <Link to="/provider/earnings" className="pjb-btn-ghost">
            <span>View earnings</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  )
}
