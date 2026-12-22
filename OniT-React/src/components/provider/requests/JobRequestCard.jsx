import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Wallet,
} from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { formatInr } from '../../../utils/providerEarnings'

export default function JobRequestCard({
  request,
  busyId = '',
  onViewDetails,
  onAcceptPrompt,
  onDeclinePrompt,
}) {
  const isBusy = busyId === request.id
  const hasConflict = request.scheduleCheck?.conflicts?.length > 0
  const firstConflict = hasConflict ? request.scheduleCheck.conflicts[0] : null

  return (
    <article className="prq-card">
      {/* Top Section */}
      <div className="prq-card-top">
        <div className="prq-card-id">
          <span className="prq-thumb" aria-hidden="true">
            <ServiceThumbnail
              serviceId={request.serviceId}
              size={54}
              className="prq-thumb-img"
              fallbackClassName="prq-thumb-fallback"
            />
          </span>
          <div className="min-w-0">
            <h3>{request.taskLabel}</h3>
            <span className="prq-cat">{request.serviceName}</span>
            <small className="prq-ref tabular-nums">
              #{request.ref} · {request.sourceLabel}
            </small>
          </div>
        </div>

        <div className="prq-card-earn">
          <strong className="tabular-nums">
            {request.earningsInfo?.isUnavailable
              ? 'Pending calculation'
              : formatInr(request.earningsInfo?.amount ?? request.estimatedEarnings)}
          </strong>
          <span className="prq-earn-lbl">
            <Wallet size={12} aria-hidden="true" />
            {request.earningsInfo?.isUnavailable ? 'Provider earnings' : 'Est. earnings (demo)'}
          </span>
          <span className={`prq-prio is-${request.priority.toLowerCase()}`}>
            {request.priority} priority
          </span>
        </div>
      </div>

      {/* Appointment Information Panel */}
      <dl className="prq-info-strip">
        <div>
          <dt><MapPin size={14} aria-hidden="true" />Location</dt>
          <dd>
            {request.locality}
            {request.city ? `, ${request.city}` : ''}
            {request.pincode && <small className="tabular-nums">PIN {request.pincode}</small>}
          </dd>
        </div>

        <div>
          <dt><CalendarDays size={14} aria-hidden="true" />Service date</dt>
          <dd className="tabular-nums">
            {request.scheduledDate || 'TBD'}
            {request.relativeDay && (
              <span className="prq-rel-badge">{request.relativeDay}</span>
            )}
          </dd>
        </div>

        <div>
          <dt><Clock size={14} aria-hidden="true" />Time slot</dt>
          <dd className="prq-slot tabular-nums">{request.scheduledSlot || 'TBD'}</dd>
        </div>
      </dl>

      {/* Work Required */}
      {request.publicWorkDesc && (
        <div className="prq-work-row">
          <span>Work required</span>
          <p>{request.publicWorkDesc}</p>
        </div>
      )}

      {/* Schedule Conflict Warning */}
      {hasConflict && firstConflict && (
        <div className="prq-conflict-box" role="alert">
          <AlertTriangle size={17} aria-hidden="true" />
          <div>
            <strong>Schedule overlap detected</strong>
            <p className="tabular-nums">
              You already have a confirmed appointment from {firstConflict.scheduledSlot}.
            </p>
            <Link to="/provider/jobs" className="prq-conflict-link">
              <span>View schedule</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {/* Profile Match Checks (strictly data-backed, zero fake scores) */}
      {request.matchChecks?.length > 0 && (
        <div className="prq-match-box">
          <span className="prq-match-title">Why this job matches your profile</span>
          <ul className="prq-match-list">
            {request.matchChecks.map((check) => (
              <li key={check.key}>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>{check.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Balanced Action Footer */}
      <div className="prq-card-foot">
        <button
          type="button"
          className="prq-details-btn"
          onClick={() => onViewDetails(request)}
        >
          <span>View details</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>

        <div className="prq-decision-btns">
          <button
            type="button"
            className="prq-btn-decline"
            disabled={isBusy}
            onClick={() => onDeclinePrompt(request)}
          >
            Decline
          </button>
          <button
            type="button"
            className="prq-btn-accept"
            disabled={isBusy}
            onClick={() => onAcceptPrompt(request)}
          >
            <Check size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>Accept job</span>
          </button>
        </div>
      </div>
    </article>
  )
}
