import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Headset,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { formatInr } from '../../../utils/providerOverview'
import JobStatusPill from '../jobs/JobStatusPill'

export function OverviewIncomingRequests({
  requests = [],
  total = 0,
  hideAmounts = false,
  onReviewRequest,
}) {
  if (total === 0) return null

  return (
    <section className="pov-card" aria-labelledby="pov-req-heading">
      <div className="pov-sec-head">
        <div className="pov-title-row">
          <h2 id="pov-req-heading">New job requests</h2>
          <span className="pov-count-pill tabular-nums">{total}</span>
        </div>
        <Link to="/provider/requests" className="pov-link-cta">
          <span>View all</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <ul className="pov-req-list">
        {requests.map((req) => (
          <li key={req.id} className="pov-req-item">
            <span className="pov-thumb is-md" aria-hidden="true">
              <ServiceThumbnail
                serviceId={req.serviceId}
                size={46}
                className="pov-thumb-img"
                fallbackClassName="pov-thumb-fallback"
              />
            </span>

            <div className="pov-req-body">
              <div className="pov-req-top">
                <strong>{req.taskLabel}</strong>
                <strong className="pov-req-amt tabular-nums">
                  {req.earningsInfo?.isUnavailable
                    ? 'Pending calculation'
                    : formatInr(req.earningsInfo?.amount ?? req.estimatedEarnings, hideAmounts)}
                </strong>
              </div>
              <small className="tabular-nums">
                #{req.ref} · {req.sourceLabel} · {req.locality} ({req.pincode})
              </small>
              <div className="pov-req-meta-row">
                <span className="tabular-nums">
                  <Clock size={12} aria-hidden="true" />
                  {req.scheduledDate} · {req.scheduledSlot}
                </span>
                {req.scheduleCheck?.conflicts?.length > 0 && (
                  <span className="pov-conflict-tag">
                    <AlertTriangle size={11} aria-hidden="true" />
                    Overlap
                  </span>
                )}
              </div>
              <button
                type="button"
                className="pov-review-btn"
                onClick={() => onReviewRequest(req)}
              >
                <span>Review request</span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function OverviewTodaysSchedule({ schedule = [], featuredJobId = '' }) {
  const isEmpty = schedule.length === 0

  return (
    <section
      className={'pov-card' + (isEmpty ? ' pov-schedule-empty' : '')}
      aria-labelledby="pov-sched-heading"
    >
      <div className="pov-sec-head">
        <div className="pov-title-row">
          <h2 id="pov-sched-heading">Today&apos;s schedule</h2>
          <span className="pov-count-pill is-neutral tabular-nums">{schedule.length}</span>
        </div>
      </div>

      {isEmpty ? (
        <p className="pov-muted">No confirmed appointments scheduled for today.</p>
      ) : (
        <ol className="pov-tl">
          {schedule.map((item) => {
            const isFeatured = item.id === featuredJobId
            const isDone = item.status === 'completed'
            const isLive = item.status === 'in_progress'
            return (
              <li
                key={item.id}
                className={
                  'pov-tl-item' +
                  (isFeatured ? ' is-featured' : '') +
                  (isDone ? ' is-done' : '') +
                  (isLive ? ' is-live' : '')
                }
              >
                <div className="pov-tl-rail" aria-hidden="true">
                  <span className="pov-tl-dot">
                    {isDone && <Check size={9} strokeWidth={3} />}
                  </span>
                  <span className="pov-tl-line" />
                </div>

                <div className="pov-tl-body">
                  <strong className="pov-tl-time tabular-nums">{item.scheduledSlot}</strong>
                  <div className="pov-tl-svc">
                    <span className="pov-thumb is-xs" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={item.serviceId}
                        size={26}
                        className="pov-thumb-img"
                        fallbackClassName="pov-thumb-fallback"
                      />
                    </span>
                    <div className="min-w-0">
                      <strong>{item.serviceName}</strong>
                      <small>{item.taskLabel}</small>
                    </div>
                  </div>
                  <div className="pov-tl-foot">
                    <span>{item.areaName || item.pincode}</span>
                    <span className="pov-tl-status">
                      {item.isPastSlot ? 'Time passed' : item.statusMeta.label}
                    </span>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      <Link to="/provider/jobs" className="pov-link-cta">
        <CalendarDays size={14} aria-hidden="true" />
        <span>View full schedule</span>
        <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  )
}

export function OverviewRecentJobs({ jobs = [], hideAmounts = false, onOpenJob }) {
  if (jobs.length === 0) return null

  return (
    <section className="pov-card" aria-labelledby="pov-recent-heading">
      <div className="pov-sec-head">
        <h2 id="pov-recent-heading">Recent jobs</h2>
        <Link to="/provider/jobs" className="pov-link-cta">
          <span>All jobs</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <ul className="pov-recent-list">
        {jobs.map((job) => (
          <li key={job.id}>
            <button
              type="button"
              className="pov-recent-row"
              onClick={() => onOpenJob(job)}
            >
              <span className="pov-thumb is-sm" aria-hidden="true">
                <ServiceThumbnail
                  serviceId={job.serviceId}
                  size={34}
                  className="pov-thumb-img"
                  fallbackClassName="pov-thumb-fallback"
                />
              </span>

              <div className="pov-rec-copy">
                <strong>{job.serviceName}</strong>
                <small className="tabular-nums">
                  #{job.ref} · {job.scheduledDate}
                </small>
              </div>

              <div className="pov-rec-status">
                <JobStatusPill status={job.status} />
              </div>

              <div className="pov-rec-amt-col">
                {job.status === 'cancelled' ? (
                  <span className="pov-rec-amt-na" aria-label="Not applicable">
                    —
                  </span>
                ) : job.earningsInfo?.isUnavailable ? (
                  <span className="pov-rec-amt-pending">Pending calculation</span>
                ) : (
                  <div className="pov-rec-amt-stack">
                    <strong className="pov-rec-amt tabular-nums">
                      {formatInr(job.earningsInfo?.amount ?? job.estimatedEarnings, hideAmounts)}
                    </strong>
                    {job.earningsInfo?.shortLabel && (
                      <small className={`pov-rec-amt-state is-${job.earningsInfo.state}`}>
                        {job.earningsInfo.shortLabel}
                      </small>
                    )}
                  </div>
                )}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

const ATT_ICONS = {
  conflict: AlertTriangle,
  pending_payment: Clock,
  open_support: Headset,
  kyc_review: ShieldCheck,
}

export function OverviewAttentionCard({ items = [], hideAmounts = false }) {
  return (
    <section className="pov-card" aria-labelledby="pov-att-heading">
      <div className="pov-sec-head">
        <h2 id="pov-att-heading">Needs your attention</h2>
      </div>

      {items.length === 0 ? (
        <p className="pov-muted">All caught up — no urgent actions right now.</p>
      ) : (
        <ul className="pov-att-list">
          {items.map((item) => {
            const Icon = ATT_ICONS[item.key] || Clock
            return (
              <li key={item.key}>
                <Link to={item.to} className="pov-att-row">
                  <span className={`pov-att-icon is-${item.tone}`} aria-hidden="true">
                    <Icon size={16} />
                  </span>
                  <div className="min-w-0">
                    <strong>{item.title}</strong>
                    <p>
                      {item.key === 'pending_payment'
                        ? `${formatInr(item.amount, hideAmounts)} awaiting demo settlement.`
                        : item.desc}
                    </p>
                    <span className="pov-att-cta">
                      <span>{item.cta}</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <Link to="/provider/notifications" className="pov-link-cta">
        <span>View notifications</span>
        <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  )
}

export function OverviewProfileReadiness({ completeness }) {
  const missing = (completeness?.items || []).filter((i) => !i.done)
  if (!missing.length) return null

  const pct = Math.max(0, Math.min(100, Number(completeness?.pct) || 0))

  return (
    <section className="pov-readiness" aria-labelledby="pov-ready-heading">
      <div className="pov-ready-head">
        <span className="pov-sum-icon pov-ready-icon" aria-hidden="true">
          <UserRound size={17} />
        </span>
        <div className="pov-ready-copy">
          <h2 id="pov-ready-heading">Complete your professional profile</h2>
          <div
            className="pov-progress-track"
            role="progressbar"
            aria-label="Professional profile completion"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            title={`${pct}% complete`}
          >
            <span className="pov-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <ul className="pov-ready-list">
        {missing.slice(0, 3).map((item) => (
          <li key={item.key}>{item.label}</li>
        ))}
      </ul>

      <Link to="/provider/profile" className="pov-link-cta">
        <span>Complete profile</span>
        <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  )
}
