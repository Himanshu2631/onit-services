import { ArrowRight, CalendarDays, Clock, MapPin, Navigation } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { formatInr } from '../../../utils/providerEarnings'
import JobStatusPill from './JobStatusPill'

export default function FeaturedJobCard({
  job,
  onStartOrContinue,
  onDirections,
  onViewDetails,
}) {
  if (!job) return null
  const isInProgress = job.status === 'in_progress'

  return (
    <section className="pjb-featured" aria-label={isInProgress ? 'Service in progress' : 'Next appointment'}>
      <svg className="pjb-feat-arcs" viewBox="0 0 360 240" fill="none" aria-hidden="true">
        <circle cx="320" cy="40" r="120" stroke="rgba(101, 224, 204, 0.09)" strokeWidth="1.5" />
        <circle cx="320" cy="40" r="175" stroke="rgba(101, 224, 204, 0.05)" strokeWidth="1" />
      </svg>

      <div className="pjb-feat-inner">
        <div className="pjb-feat-left">
          <span className="pjb-feat-eyebrow">
            {isInProgress ? 'SERVICE IN PROGRESS' : 'NEXT APPOINTMENT'}
          </span>

          <div className="pjb-feat-id">
            <span className="pjb-feat-thumb" aria-hidden="true">
              <ServiceThumbnail
                serviceId={job.serviceId}
                size={68}
                className="pjb-thumb-img"
                fallbackClassName="pjb-thumb-fallback"
              />
            </span>

            <div className="min-w-0">
              <h2>{job.serviceName}</h2>
              <p className="pjb-feat-task">{job.taskLabel}</p>
              <span className="pjb-feat-ref tabular-nums">
                #{job.ref} · {job.sourceLabel}
              </span>
            </div>
          </div>

          <ul className="pjb-feat-meta">
            <li>
              <CalendarDays size={15} aria-hidden="true" />
              <span className="tabular-nums">{job.scheduledDate}</span>
            </li>
            <li>
              <Clock size={15} aria-hidden="true" />
              <span className="tabular-nums">{job.scheduledSlot}</span>
            </li>
            <li className="is-full">
              <MapPin size={15} aria-hidden="true" />
              <span>{job.locationText}</span>
            </li>
          </ul>
        </div>

        <div className="pjb-feat-right">
          <div className="pjb-feat-status-row">
            <JobStatusPill status={job.status} dark />
          </div>

          <div className="pjb-feat-earn">
            <span>
              {job.earningsInfo?.isUnavailable
                ? 'Provider earnings'
                : job.earningsInfo?.label || 'Estimated earnings'}
            </span>
            <strong className="tabular-nums">
              {job.earningsInfo?.isUnavailable
                ? 'Pending calculation'
                : formatInr(job.earningsInfo?.amount ?? job.estimatedEarnings)}
            </strong>
          </div>

          <div className="pjb-feat-actions">
            <button
              type="button"
              className="pjb-btn-white"
              onClick={() => onStartOrContinue(job)}
            >
              <span>{isInProgress ? 'Continue service' : 'Start service'}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>

            <div className="pjb-feat-sub-actions">
              <button
                type="button"
                className="pjb-btn-dark-ghost"
                onClick={() => onDirections(job)}
              >
                <Navigation size={14} aria-hidden="true" />
                <span>Get directions</span>
              </button>
              <button
                type="button"
                className="pjb-btn-dark-ghost"
                onClick={() => onViewDetails(job)}
              >
                <span>View details</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
