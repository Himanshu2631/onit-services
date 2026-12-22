import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CalendarDays, MapPin, Star } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import { getInitials } from '../../../utils/homepageFollowUp'
import { getBookingActions } from '../../../utils/customerBookings'
import {
  formatSlotDisplay,
  getShortProviderLabel,
  getStatusBannerLabel,
  isBookingOverdue,
} from '../../../utils/customerOverview'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import ServiceProgressTracker from './ServiceProgressTracker'

function DecorativeArcs() {
  return (
    <svg
      className="co-panel-arcs"
      viewBox="0 0 320 220"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="290" cy="10" r="105" stroke="currentColor" strokeWidth="1" />
      <circle cx="290" cy="10" r="158" stroke="currentColor" strokeWidth="1" />
      <circle cx="290" cy="10" r="212" stroke="currentColor" strokeWidth="1" />
    </svg>
  )
}

export default function ActiveServiceCard({
  job,
  providers = [],
  onOpenDetails,
}) {
  if (!job) {
    return (
      <section aria-labelledby="co-active-heading">
        <div className="co-sec-head">
          <h2 id="co-active-heading">Active service</h2>
        </div>
        <div className="co-active-panel co-active-empty">
          <DecorativeArcs />
          <div className="co-active-empty-body">
            <strong>No active service right now</strong>
            <p>
              When you book a home service, real-time tracking and assigned professional
              details appear here.
            </p>
            <Link to="/services" className="co-panel-btn-primary">
              <span>Browse Services</span>
              <ArrowRight size={15} className="co-cta-arrow" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const svc = getServiceById(job.serviceId)
  const provider = job.assignedProviderId
    ? providers.find((p) => p.id === job.assignedProviderId)
    : null
  const allowed = getBookingActions(job)
  const overdue = isBookingOverdue(job)
  const statusBanner = getStatusBannerLabel(job.status)
  const formattedSlot = formatSlotDisplay(job.scheduledSlot)

  return (
    <section aria-labelledby="co-active-heading">
      <div className="co-sec-head">
        <h2 id="co-active-heading">Active service</h2>
        <Link to="/customer/bookings?tab=active" className="co-sec-link">
          <span>All active</span>
          <ArrowRight size={14} className="co-cta-arrow" aria-hidden="true" />
        </Link>
      </div>

      <article className="co-active-panel" id="co-active-service-panel">
        <DecorativeArcs />

        {/* Top Row: Status + Heading + Realistic Thumbnail */}
        <div className="co-panel-top">
          <div className="co-panel-heading-col">
            <div className="co-panel-status-row">
              <span className="co-panel-status-pill">
                <span className="co-panel-status-dot" aria-hidden="true" />
                {statusBanner}
              </span>
              <span className="co-panel-ref tabular-nums">#{job.ref}</span>
            </div>

            <h3 className="co-panel-task">{job.taskLabel || svc?.name || job.serviceId}</h3>
            <p className="co-panel-category">{svc?.name || job.serviceId}</p>
          </div>

          <span className="co-panel-thumb" aria-hidden="true">
            <ServiceThumbnail
              serviceId={job.serviceId}
              size={64}
              className="co-panel-thumb-img"
              fallbackClassName="co-panel-thumb-fallback"
            />
          </span>
        </div>

        {/* Overdue Contextual Notice */}
        {overdue && (
          <div className="co-panel-overdue" role="status">
            <AlertTriangle size={15} aria-hidden="true" />
            <span>Scheduled visit window has passed. Check the latest status.</span>
          </div>
        )}

        {/* Schedule & Address */}
        <div className="co-panel-meta">
          <span className="co-panel-meta-item">
            <CalendarDays size={15} aria-hidden="true" />
            <span className="tabular-nums">
              {job.scheduledDate}
              {formattedSlot ? ` · ${formattedSlot}` : ''}
            </span>
          </span>
          <span className="co-panel-meta-item">
            <MapPin size={15} aria-hidden="true" />
            <span>
              {job.siteLabel}
              {job.pincode ? ` (${job.pincode})` : ''}
            </span>
          </span>
        </div>

        {/* Integrated Professional Row */}
        <div className="co-panel-pro">
          {provider ? (
            <>
              <span className="co-panel-pro-avatar" aria-hidden="true">
                {getInitials(provider.name)}
              </span>
              <div className="min-w-0">
                <strong className="co-panel-pro-name">{provider.name}</strong>
                <span className="co-panel-pro-meta">
                  <span>{getShortProviderLabel(provider, svc?.name)}</span>
                  {provider.sampleRating && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="co-panel-pro-rating tabular-nums">
                        <Star size={12} fill="#f5c04f" stroke="#f5c04f" aria-hidden="true" />
                        {provider.sampleRating} sample
                      </span>
                    </>
                  )}
                </span>
              </div>
            </>
          ) : (
            <p className="co-panel-unassigned">
              {job.preferredProviderNote ||
                'Awaiting professional assignment for this booking.'}
            </p>
          )}
        </div>

        {/* Connected 5-Stage Progress Tracker */}
        <ServiceProgressTracker status={job.status} theme="dark" />

        {/* Action Row — strictly follows getBookingActions rules */}
        <div className="co-panel-actions">
          <Link to={'/customer/track/' + job.id} className="co-panel-btn-primary">
            <span>Track service</span>
            <ArrowRight size={15} className="co-cta-arrow" aria-hidden="true" />
          </Link>

          <Link
            to={`/customer/support?jobId=${encodeURIComponent(job.id)}`}
            className="co-panel-btn-ghost"
          >
            Get help
          </Link>

          {allowed.canReschedule && (
            <button
              type="button"
              className="co-panel-btn-text"
              onClick={() => onOpenDetails?.(job, 'reschedule')}
            >
              Reschedule
            </button>
          )}

          {allowed.canCancel && (
            <button
              type="button"
              className="co-panel-btn-text is-danger"
              onClick={() => onOpenDetails?.(job, 'cancel')}
            >
              Cancel
            </button>
          )}
        </div>
      </article>
    </section>
  )
}
