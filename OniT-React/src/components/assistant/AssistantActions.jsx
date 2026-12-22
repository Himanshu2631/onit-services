import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react'
import { getServiceById } from '../../data/catalog'
import { usePlatform } from '../../context/AppContext'
import { ServiceGlyph, StatusBadge } from '../common/DashboardUI'

function CancelConfirmCard({ card, onFeedback }) {
  const { state, actions } = usePlatform()
  const [done, setDone] = useState(false)
  const liveJob = state.jobs.find((j) => j.id === card.job.id)
  const stillCancellable = liveJob && !['completed', 'cancelled'].includes(liveJob.status)

  if (done) {
    return (
      <div className="assist-card info-success text-xs flex items-center gap-2">
        <CheckCircle2 size={15} className="shrink-0" aria-hidden="true" />
        <span>Cancellation submitted for #{card.job.ref}.</span>
      </div>
    )
  }

  return (
    <div className="assist-card grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <strong className="text-xs text-ink tabular-nums">#{card.job.ref} · {card.serviceName}</strong>
        <StatusBadge status={liveJob?.status || card.job.status} />
      </div>
      <small className="text-xs text-muted tabular-nums">
        Scheduled: {liveJob?.scheduledDate || card.job.scheduledDate} · {liveJob?.scheduledSlot || card.job.scheduledSlot}
      </small>
      {!stillCancellable ? (
        <p className="text-xs font-bold text-warning-fg">
          This booking status changed ({liveJob?.status || 'unavailable'}) and can no longer be cancelled.
        </p>
      ) : (
        <div className="flex gap-2 mt-1">
          <button
            type="button"
            className="danger-btn py-1.5 px-3 min-h-[36px] text-xs flex-1"
            onClick={() => {
              // Revalidate live status right before mutation
              const fresh = state.jobs.find((j) => j.id === card.job.id)
              if (!fresh || ['completed', 'cancelled'].includes(fresh.status)) {
                onFeedback?.(`Booking #${card.job.ref} can no longer be cancelled.`)
                return
              }
              actions.cancelBooking(fresh.id, 'Cancelled via OniT Assist')
              setDone(true)
              onFeedback?.(`Booking #${fresh.ref} has been cancelled.`)
            }}
          >
            Confirm cancel
          </button>
          <button
            type="button"
            className="outline-btn py-1.5 px-3 min-h-[36px] text-xs flex-1"
            onClick={() => onFeedback?.(`Kept booking #${card.job.ref} active.`)}
          >
            Keep booking
          </button>
        </div>
      )}
    </div>
  )
}

function RescheduleCard({ card, onFeedback }) {
  const { state, actions } = usePlatform()
  const [dayIdx, setDayIdx] = useState(0)
  const [slotIdx, setSlotIdx] = useState(0)
  const [done, setDone] = useState(false)
  const liveJob = state.jobs.find((j) => j.id === card.job.id)
  const activeDay = card.options[dayIdx] || card.options[0]
  const activeSlot = activeDay?.slots[slotIdx] || activeDay?.slots[0]
  const canEdit = liveJob && !['completed', 'cancelled'].includes(liveJob.status)

  if (done) {
    return (
      <div className="assist-card info-success text-xs flex items-center gap-2">
        <CheckCircle2 size={15} className="shrink-0" aria-hidden="true" />
        <span>
          Rescheduled #{card.job.ref} to {activeDay?.dateLabel} · {activeSlot?.label}.
        </span>
      </div>
    )
  }

  return (
    <div className="assist-card grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <strong className="text-xs text-ink tabular-nums">#{card.job.ref} · {card.serviceName}</strong>
        <StatusBadge status={liveJob?.status || card.job.status} />
      </div>
      {!canEdit ? (
        <p className="text-xs font-bold text-warning-fg">
          This booking status changed ({liveJob?.status || 'unavailable'}) and cannot be rescheduled.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <select
              className="ds-select min-h-[36px] text-xs"
              aria-label="New date"
              value={dayIdx}
              onChange={(e) => {
                setDayIdx(Number(e.target.value))
                setSlotIdx(0)
              }}
            >
              {card.options.map((opt, idx) => (
                <option key={opt.dateLabel} value={idx}>
                  {opt.dateLabel}
                </option>
              ))}
            </select>
            <select
              className="ds-select min-h-[36px] text-xs"
              aria-label="New time slot"
              value={slotIdx}
              onChange={(e) => setSlotIdx(Number(e.target.value))}
            >
              {(activeDay?.slots || []).map((sl, idx) => (
                <option key={sl.label} value={idx}>
                  {sl.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn py-1.5 px-3 min-h-[36px] text-xs w-full"
            onClick={() => {
              const fresh = state.jobs.find((j) => j.id === card.job.id)
              if (!fresh || ['completed', 'cancelled'].includes(fresh.status)) {
                onFeedback?.(`Booking #${card.job.ref} can no longer be rescheduled.`)
                return
              }
              actions.rescheduleBooking(fresh.id, activeDay.dateLabel, activeSlot.label)
              setDone(true)
              onFeedback?.(`Booking #${fresh.ref} rescheduled to ${activeDay.dateLabel} · ${activeSlot.label}.`)
            }}
          >
            Confirm reschedule
          </button>
        </>
      )}
    </div>
  )
}

function ComplaintCard({ card, onFeedback }) {
  const { state, session, actions } = usePlatform()
  const [jobId, setJobId] = useState(card.defaultJobId || card.bookings[0]?.id || '')
  const [category, setCategory] = useState('Service quality')
  const [description, setDescription] = useState('')
  const [reviewing, setReviewing] = useState(false)
  const [submissionKey, setSubmissionKey] = useState('')
  const [error, setError] = useState('')
  const submitLockRef = useRef(false)
  const notifiedRef = useRef(false)

  // Look up the actual created complaint record from shared state using submissionKey
  const createdComplaint = submissionKey
    ? state.complaints.find((c) => c.submissionKey === submissionKey) || null
    : null

  useEffect(() => {
    if (createdComplaint && !notifiedRef.current) {
      notifiedRef.current = true
      onFeedback?.(`Complaint registered under reference #${createdComplaint.id}.`)
    }
  }, [createdComplaint, onFeedback])

  if (createdComplaint) {
    return (
      <div className="assist-card info-success grid gap-1.5 text-xs">
        <strong className="flex items-center gap-1.5">
          <CheckCircle2 size={14} aria-hidden="true" />
          Complaint saved · Ref #{createdComplaint.id}
        </strong>
        <div className="flex flex-wrap gap-3 mt-1">
          <Link to="/customer/support" className="action text-xs">
            View complaint
          </Link>
          <Link to="/contact" className="action text-xs">
            Contact support
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="assist-card grid gap-2">
      <strong className="text-xs text-ink">Register complaint</strong>
      {!reviewing ? (
        <>
          <select
            className="ds-select min-h-[36px] text-xs"
            aria-label="Booking"
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
          >
            {card.bookings.map((b) => (
              <option key={b.id} value={b.id}>
                #{b.ref} — {b.serviceName}
              </option>
            ))}
          </select>
          <select
            className="ds-select min-h-[36px] text-xs"
            aria-label="Complaint category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="Service quality">Service quality</option>
            <option value="Follow-up check">Follow-up check</option>
            <option value="Billing question">Billing question</option>
            <option value="Scheduling delay">Scheduling delay</option>
          </select>
          <textarea
            rows="2"
            className="ds-select py-1.5 text-xs"
            placeholder="Describe the issue (at least 6 characters)…"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value)
              if (error) setError('')
            }}
          />
          {error && <small className="text-xs font-bold text-error-fg">{error}</small>}
          <button
            type="button"
            className="btn py-1.5 px-3 min-h-[36px] text-xs"
            onClick={() => {
              if (description.trim().length < 6) {
                setError('Please describe the issue briefly (6+ characters).')
                return
              }
              setReviewing(true)
            }}
          >
            Review complaint
          </button>
        </>
      ) : (
        <>
          <p className="text-xs text-ink-secondary">
            <strong>{category}</strong> on #{card.bookings.find((b) => b.id === jobId)?.ref}:{' '}
            {description.trim()}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn py-1.5 px-3 min-h-[36px] text-xs flex-1"
              disabled={Boolean(submissionKey)}
              onClick={() => {
                if (submitLockRef.current || submissionKey || !session?.userId) return
                submitLockRef.current = true
                const key = `cmp-sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
                setSubmissionKey(key)
                actions.raiseComplaint({
                  jobId,
                  raisedByRole: session.role,
                  raisedById: session.userId,
                  category,
                  description: description.trim(),
                  submissionKey: key,
                })
              }}
            >
              Confirm &amp; submit
            </button>
            <button
              type="button"
              className="outline-btn py-1.5 px-3 min-h-[36px] text-xs"
              disabled={Boolean(submissionKey)}
              onClick={() => setReviewing(false)}
            >
              Edit
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default function AssistantActions({ cards = [], onSendQuick, onClosePanel, onFeedback }) {
  const { open } = usePlatform()
  if (!cards.length) return null

  return (
    <div className="grid gap-2 mt-2">
      {cards.map((card, idx) => {
        if (card.type === 'service') {
          const svc = getServiceById(card.serviceId)
          return (
            <div key={idx} className="assist-card grid gap-2">
              <div className="flex items-center gap-2.5">
                <span className="assist-glyph">
                  <ServiceGlyph service={svc} size={18} />
                </span>
                <div className="min-w-0">
                  <strong className="text-sm text-ink block">{card.name}</strong>
                  <small className="text-xs text-muted">Sample visit charges</small>
                </div>
              </div>
              <ul className="grid gap-1 text-xs text-ink-secondary">
                {(card.tasks || []).slice(0, 3).map((t) => (
                  <li key={t.id} className="flex justify-between gap-2">
                    <span>{t.name}</span>
                    <strong className="tabular-nums">₹{t.price}</strong>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  className="btn py-1.5 px-3 min-h-[36px] text-xs flex-1"
                  onClick={() => {
                    onClosePanel?.()
                    open('booking', {
                      serviceId: card.serviceId,
                      q: card.issueText || '',
                      pincode: card.pincode || '',
                    })
                  }}
                >
                  Book service
                </button>
                <button
                  type="button"
                  className="outline-btn py-1.5 px-3 min-h-[36px] text-xs"
                  onClick={() =>
                    onSendQuick?.(
                      card.pincode
                        ? `Check ${card.name} in ${card.pincode}`
                        : `Check ${card.name} availability`,
                    )
                  }
                >
                  Find pros
                </button>
              </div>
            </div>
          )
        }

        if (card.type === 'professionals') {
          return (
            <div key={idx} className="assist-card grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-xs text-ink">
                  {card.areaName} ({card.pincode})
                </strong>
                <span className="badge badge-completed tabular-nums">
                  {card.technicians.length} available
                </span>
              </div>
              {card.technicians.length === 0 ? (
                <button
                  type="button"
                  className="btn py-1.5 px-3 min-h-[36px] text-xs"
                  onClick={() => {
                    onClosePanel?.()
                    open('booking', {
                      serviceId: card.serviceId,
                      pincode: card.pincode,
                      q: card.issueText || '',
                    })
                  }}
                >
                  Submit request for assignment
                </button>
              ) : (
                <div className="grid gap-1.5">
                  {card.technicians.map((pro) => (
                    <div
                      key={pro.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-surface-subtle border border-line"
                    >
                      <div className="min-w-0">
                        <strong className="text-xs text-ink block truncate">{pro.name}</strong>
                        <small className="text-[11px] text-muted inline-flex items-center gap-1 tabular-nums">
                          {pro.sampleRating && (
                            <>
                              <Star size={10} fill="#f5b233" stroke="#d99316" aria-hidden="true" />
                              {pro.sampleRating} sample
                            </>
                          )}
                          · Available
                        </small>
                      </div>
                      <button
                        type="button"
                        className="outline-btn py-1 px-2.5 min-h-[32px] text-[11px] shrink-0"
                        onClick={() => {
                          onClosePanel?.()
                          open('booking', {
                            serviceId: card.serviceId,
                            pincode: card.pincode,
                            providerId: pro.id,
                            q: card.issueText || '',
                          })
                        }}
                      >
                        Select
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <small className="text-[10px] text-muted">
                Demo technician records — no personal contact details exposed.
              </small>
            </div>
          )
        }

        if (card.type === 'unsupported_pin') {
          return (
            <div key={idx} className="assist-card grid gap-2 text-xs">
              <strong className="flex items-center gap-1.5 text-warning-fg">
                <AlertTriangle size={14} aria-hidden="true" />
                PIN {card.pincode} outside demo coverage
              </strong>
              <div className="flex flex-wrap gap-1.5">
                {card.supportedPins.map(({ pin, area }) => (
                  <button
                    key={pin}
                    type="button"
                    className="ds-filter-btn min-h-[30px] px-2.5 text-[11px] tabular-nums"
                    onClick={() => onSendQuick?.(pin)}
                  >
                    {area} ({pin})
                  </button>
                ))}
              </div>
            </div>
          )
        }

        if (card.type === 'booking') {
          return (
            <div key={idx} className="assist-card grid gap-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <strong className="tabular-nums">#{card.job.ref} · {card.serviceName}</strong>
                <StatusBadge status={card.job.status} />
              </div>
              <span className="text-ink-secondary flex items-center gap-1.5 tabular-nums">
                <CalendarDays size={12} className="text-brand" aria-hidden="true" />
                {card.job.scheduledDate} · {card.job.scheduledSlot}
              </span>
              <span className="text-muted flex items-center gap-1.5">
                <Wrench size={12} className="text-brand" aria-hidden="true" />
                {card.providerName}
              </span>
              <div className="flex flex-wrap gap-2 pt-1.5 border-t border-line">
                <Link
                  to={'/customer/track/' + card.job.id}
                  className="btn py-1 px-2.5 min-h-[32px] text-[11px]"
                  onClick={() => onClosePanel?.()}
                >
                  Track service
                </Link>
                {!['completed', 'cancelled'].includes(card.job.status) && (
                  <>
                    <button
                      type="button"
                      className="outline-btn py-1 px-2.5 min-h-[32px] text-[11px]"
                      onClick={() => onSendQuick?.(`Reschedule #${card.job.ref}`)}
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      className="action text-[11px]"
                      onClick={() => onSendQuick?.(`Cancel #${card.job.ref}`)}
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        }

        if (card.type === 'cancel_confirm') {
          return <CancelConfirmCard key={idx} card={card} onFeedback={onFeedback} />
        }

        if (card.type === 'reschedule') {
          return <RescheduleCard key={idx} card={card} onFeedback={onFeedback} />
        }

        if (card.type === 'complaint_form') {
          return <ComplaintCard key={idx} card={card} onFeedback={onFeedback} />
        }

        if (card.type === 'warranty') {
          return (
            <div key={idx} className="assist-card grid gap-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <strong className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-brand" aria-hidden="true" />
                  #{card.job.ref} · {card.serviceName}
                </strong>
                <span className={'badge ' + (card.eligible ? 'badge-completed' : 'badge-pending')}>
                  {card.eligible ? `${card.daysRemaining}d left` : 'Window ended'}
                </span>
              </div>
              <small className="text-muted">Completed: {card.completedLabel}</small>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  className="btn py-1.5 px-3 min-h-[34px] text-[11px]"
                  onClick={() => {
                    onClosePanel?.()
                    open('booking', {
                      previous: card.job,
                      q: 'Same issue after my last visit',
                    })
                  }}
                >
                  {card.eligible ? 'Request follow-up' : 'Request manual review'}
                </button>
                <button
                  type="button"
                  className="outline-btn py-1.5 px-3 min-h-[34px] text-[11px]"
                  onClick={() => {
                    onClosePanel?.()
                    open('booking', { serviceId: card.job.serviceId })
                  }}
                >
                  Book new service
                </button>
              </div>
            </div>
          )
        }

        if (card.type === 'support') {
          return (
            <div key={idx} className="assist-card grid gap-2 text-xs">
              <strong>Verified support options</strong>
              <a href={card.phoneHref} className="flex items-center gap-2 text-brand font-bold">
                <Phone size={13} aria-hidden="true" /> {card.phoneDisplay}
              </a>
              <a href={`mailto:${card.email}`} className="flex items-center gap-2 text-brand font-bold">
                <Mail size={13} aria-hidden="true" /> {card.email}
              </a>
              <span className="flex items-start gap-2 text-muted">
                <MapPin size={13} className="shrink-0 mt-0.5" aria-hidden="true" />
                {card.address}
              </span>
              <div className="flex flex-wrap gap-2 pt-1">
                {card.isCustomer && (
                  <Link
                    to="/customer/support"
                    className="btn py-1.5 px-3 min-h-[34px] text-[11px]"
                    onClick={() => onClosePanel?.()}
                  >
                    Open Support
                  </Link>
                )}
                <Link
                  to="/contact"
                  className="outline-btn py-1.5 px-3 min-h-[34px] text-[11px]"
                  onClick={() => onClosePanel?.()}
                >
                  Contact Us
                </Link>
              </div>
            </div>
          )
        }

        if (card.type === 'catalog_info') {
          return (
            <div key={idx} className="assist-card grid gap-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                {card.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className="text-left p-2 rounded-lg bg-surface-subtle border border-line hover:border-brand text-[11px]"
                    onClick={() => onSendQuick?.(cat.name)}
                  >
                    <strong className="block text-ink truncate">{cat.name}</strong>
                    <span className="text-muted tabular-nums">From ₹{cat.startingPrice}</span>
                  </button>
                ))}
              </div>
            </div>
          )
        }

        if (card.type === 'auth_required') {
          return (
            <div key={idx} className="assist-card flex flex-wrap gap-2">
              <Link
                to={card.target}
                className="btn py-1.5 px-3 min-h-[36px] text-xs flex-1"
                onClick={() => onClosePanel?.()}
              >
                Open customer demo login
              </Link>
            </div>
          )
        }

        if (card.type === 'role_nav') {
          return (
            <div key={idx} className="assist-card assist-role-card">
              {card.title && <strong className="text-xs text-ink">{card.title}</strong>}
              {card.stats?.length > 0 && (
                <div className="assist-role-stats">
                  {card.stats.map((st) => (
                    <div key={st.label} className="assist-role-stat">
                      <span>{st.label}</span>
                      <strong className="tabular-nums">{st.value}</strong>
                    </div>
                  ))}
                </div>
              )}
              {card.actions?.length > 0 && (
                <div className="assist-role-actions">
                  {card.actions.map((act) => {
                    const cls = act.primary
                      ? 'btn py-1.5 px-3 min-h-[34px] text-[11px]'
                      : 'outline-btn py-1.5 px-3 min-h-[34px] text-[11px]'
                    if (act.portalAction) {
                      return (
                        <button
                          key={act.label}
                          type="button"
                          className={cls}
                          onClick={() => {
                            onClosePanel?.()
                            window.dispatchEvent(
                              new CustomEvent('onit:portal-action', { detail: act.portalAction }),
                            )
                          }}
                        >
                          {act.label}
                        </button>
                      )
                    }
                    return (
                      <Link
                        key={act.label}
                        to={act.to}
                        className={cls}
                        onClick={() => onClosePanel?.()}
                      >
                        {act.label}
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        }

        if (card.type === 'fallback') {
          return (
            <div key={idx} className="assist-card flex flex-wrap gap-2">
              <Link
                to="/services"
                className="outline-btn py-1.5 px-3 min-h-[34px] text-xs flex-1"
                onClick={() => onClosePanel?.()}
              >
                Browse services
              </Link>
              <Link
                to="/contact"
                className="outline-btn py-1.5 px-3 min-h-[34px] text-xs flex-1"
                onClick={() => onClosePanel?.()}
              >
                Contact support
              </Link>
            </div>
          )
        }

        return null
      })}
    </div>
  )
}
