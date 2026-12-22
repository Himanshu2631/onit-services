import { Link } from 'react-router-dom'
import { CalendarDays, Check, MapPin, Star, Wrench } from 'lucide-react'
import { getServiceById } from '../../data/catalog'
import { usePlatform } from '../../context/AppContext'
import { ServiceGlyph, StatusBadge } from '../common/DashboardUI'

const TIMELINE_STEPS = [
  { key: 'requested', label: 'Requested' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
]

function stepIndexForStatus(status) {
  if (status === 'under_review') return 0
  const idx = TIMELINE_STEPS.findIndex((s) => s.key === status)
  return idx >= 0 ? idx : -1
}

export default function ActiveTrackingCard({
  job,
  onReschedule,
  onCancel,
  onReview,
  onRepeat,
  compact = false,
}) {
  const { state } = usePlatform()
  if (!job) return null

  const svc = getServiceById(job.serviceId)
  const provider = job.assignedProviderId
    ? state.serviceProviders.find((p) => p.id === job.assignedProviderId)
    : null
  const isCancelled = job.status === 'cancelled'
  const isCompleted = job.status === 'completed'
  const isActive = !isCancelled && !isCompleted
  const reachedIndex = stepIndexForStatus(job.status)

  return (
    <article className="track-card">
      <div className="track-card-head">
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="track-glyph">
            <ServiceGlyph service={svc} size={26} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-ink text-base">{svc?.name || job.serviceId}</strong>
              <span className="text-xs font-bold text-muted tabular-nums">#{job.ref}</span>
            </div>
            <p className="text-sm text-ink-secondary truncate">{job.taskLabel}</p>
          </div>
        </div>
        <StatusBadge status={job.status} />
      </div>

      {job.description && !compact && (
        <p className="text-sm text-muted mt-3">{job.description}</p>
      )}

      <div className="track-meta-grid">
        <div className="track-meta-item">
          <CalendarDays size={15} className="text-brand shrink-0" aria-hidden="true" />
          <span className="tabular-nums">
            {job.scheduledDate} · {job.scheduledSlot}
          </span>
        </div>
        <div className="track-meta-item">
          <MapPin size={15} className="text-brand shrink-0 self-start mt-0.5" aria-hidden="true" />
          <span className="break-words leading-snug">
            {job.siteLabel} ({job.pincode})
          </span>
        </div>
        <div className="track-meta-item">
          <Wrench size={15} className="text-brand shrink-0" aria-hidden="true" />
          <span className="truncate">
            {provider ? (
              <>
                <strong>{provider.name}</strong>
                {provider.sampleRating && (
                  <span className="inline-flex items-center gap-0.5 ml-1.5 text-xs font-bold tabular-nums">
                    <Star size={11} fill="#f5b233" stroke="#d99316" aria-hidden="true" />
                    {provider.sampleRating} sample
                  </span>
                )}
              </>
            ) : (
              job.preferredProviderNote || 'Awaiting technician assignment'
            )}
          </span>
        </div>
      </div>

      {/* Honest Workflow Timeline — never invents progress */}
      {isCancelled ? (
        <div className="info info-error text-xs mt-4">
          This booking was cancelled{job.cancelReason ? `: ${job.cancelReason}` : '.'}
        </div>
      ) : (
        <ol className="track-timeline" aria-label="Booking progress">
          {TIMELINE_STEPS.map((step, idx) => {
            const done = idx < reachedIndex || (isCompleted && idx === reachedIndex)
            const current = idx === reachedIndex && !isCompleted
            const label = idx === 0 && job.status === 'under_review' ? 'Under Review' : step.label
            return (
              <li
                key={step.key}
                className={'track-step' + (done ? ' is-done' : '') + (current ? ' is-current' : '')}
              >
                <span className="track-dot" aria-hidden="true">
                  {done ? <Check size={11} /> : idx + 1}
                </span>
                <span className="track-step-label">{label}</span>
              </li>
            )
          })}
        </ol>
      )}

      <div className="track-actions">
        <Link to={'/customer/track/' + job.id} className="outline-btn track-btn">
          {compact ? 'Track service' : 'View details'}
        </Link>

        {isActive && onReschedule && (
          <button type="button" className="outline-btn track-btn" onClick={() => onReschedule(job)}>
            Reschedule
          </button>
        )}
        {isActive && onCancel && (
          <button type="button" className="danger-btn track-btn" onClick={() => onCancel(job)}>
            Cancel
          </button>
        )}
        {isCompleted && onRepeat && (
          <button type="button" className="outline-btn track-btn" onClick={() => onRepeat(job)}>
            Report repeat issue
          </button>
        )}
        {isCompleted && onReview && (
          <button type="button" className="btn track-btn" onClick={() => onReview(job)}>
            Submit feedback
          </button>
        )}
        <Link to="/customer/support" className="action text-sm ml-auto">
          Get help
        </Link>
      </div>
    </article>
  )
}
