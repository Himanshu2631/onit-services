import { ArrowRight, CalendarDays, MapPin } from 'lucide-react'
import { formatLongDateLabel, parseSlotStartMinutes } from '../../../utils/providerJobs'
import { formatInr } from '../../../utils/providerEarnings'
import JobStatusPill from './JobStatusPill'

export default function ScheduleTimelineView({
  dateKey,
  jobs = [],
  nextAppointmentDate = '',
  onJumpToDate,
  onViewDetails,
  onAccept,
  onStartOrContinue,
}) {
  const sorted = [...jobs].sort(
    (a, b) => parseSlotStartMinutes(a.scheduledSlot) - parseSlotStartMinutes(b.scheduledSlot),
  )

  return (
    <section className="pjb-schedule-card" aria-label="Daily appointment timeline">
      <div className="pjb-sched-head">
        <h2>{dateKey ? formatLongDateLabel(dateKey) : 'All scheduled appointments'}</h2>
        <span className="pjb-count-pill tabular-nums">
          {sorted.length} {sorted.length === 1 ? 'job' : 'jobs'}
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="pjb-empty is-compact">
          <CalendarDays size={24} aria-hidden="true" />
          <h3>No jobs scheduled for this day.</h3>
          {nextAppointmentDate && (
            <button
              type="button"
              className="pjb-btn-outline"
              onClick={() => onJumpToDate(nextAppointmentDate)}
            >
              View next appointment
            </button>
          )}
        </div>
      ) : (
        <ol className="pjb-timeline">
          {sorted.map((job) => (
            <li key={job.id} className={`pjb-tl-item is-${job.status}`}>
              <div className="pjb-tl-rail" aria-hidden="true">
                <span className={`pjb-tl-dot is-${job.status}`} />
                <span className="pjb-tl-line" />
              </div>

              <article className="pjb-tl-card">
                <div className="pjb-tl-top">
                  <div>
                    <strong className="pjb-tl-time tabular-nums">
                      {!dateKey && job.scheduledDate ? `${job.scheduledDate} · ` : ''}
                      {job.scheduledSlot || 'Time TBD'}
                    </strong>
                    <h3>{job.serviceName}</h3>
                    <p>{job.taskLabel} · <span className="tabular-nums">#{job.ref}</span></p>
                  </div>
                  <div className="pjb-card-badges">
                    <JobStatusPill status={job.status} />
                    {job.isPastSlot && <span className="pjb-past-tag">Time passed</span>}
                  </div>
                </div>

                <div className="pjb-tl-meta">
                  <span className="pjb-tl-loc">
                    <MapPin size={13} aria-hidden="true" />
                    <span>{job.locationText}</span>
                  </span>
                  <strong className="pjb-tl-amt tabular-nums">
                    {formatInr(job.estimatedEarnings)}
                  </strong>
                </div>

                <div className="pjb-tl-actions">
                  <button type="button" className="pjb-btn-outline" onClick={() => onViewDetails(job)}>
                    View details
                  </button>
                  {job.status === 'assigned' && (
                    <button type="button" className="pjb-btn-primary" onClick={() => onAccept(job)}>
                      <span>Accept job</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  )}
                  {['accepted', 'in_progress'].includes(job.status) && (
                    <button
                      type="button"
                      className="pjb-btn-primary"
                      onClick={() => onStartOrContinue(job)}
                    >
                      <span>{job.status === 'in_progress' ? 'Continue service' : 'Start service'}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
