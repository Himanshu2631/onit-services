import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  Check,
  MapPin,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react'
import {
  getServiceById,
  warrantyDays,
} from '../../data/catalog'
import {
  addDaysToIsoDate,
  BOOKING_TIME_SLOTS,
  evaluateSlotsForDate,
  formatBookingDateLabel,
  getIstNowParts,
} from '../../utils/scheduling'
import { usePlatform } from '../../context/AppContext'
import { getBookingActions } from '../../utils/customerBookings'
import { StatusBadge } from '../common/DashboardUI'
import ServiceThumbnail from '../common/ServiceThumbnail'

const PROGRESS_STEPS = [
  { key: 'requested', label: 'Requested', tsKey: 'createdAt' },
  { key: 'assigned', label: 'Assigned', tsKey: null },
  { key: 'accepted', label: 'Accepted', tsKey: 'acceptedAt' },
  { key: 'in_progress', label: 'In Progress', tsKey: 'startedAt' },
  { key: 'completed', label: 'Completed', tsKey: 'completedAt' },
]

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'OT'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function fmtTimestamp(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return ''
  return new Date(ts).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function BookingDetailsDrawer({
  job,
  pendingReviewIds = new Set(),
  initialPanel = '',
  onClose,
  onFeedback,
}) {
  const { state, selectors, actions, open } = usePlatform()
  const navigate = useNavigate()
  const titleId = useId()
  const panelRef = useRef(null)
  const closeBtnRef = useRef(null)
  const prevFocusRef = useRef(null)

  const [mode, setMode] = useState(initialPanel) // '', 'reschedule', 'cancel', 'invoice'
  const [newDateIso, setNewDateIso] = useState(() => addDaysToIsoDate(getIstNowParts().isoDate, 1))
  const [newSlot, setNewSlot] = useState('')

  useEffect(() => {
    setMode(initialPanel || '')
  }, [job?.id, initialPanel])

  useEffect(() => {
    if (!job) return
    prevFocusRef.current = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeBtnRef.current?.focus(), 20)

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
      prevFocusRef.current?.focus?.()
    }
  }, [job, onClose])

  if (!job) return null

  const svc = getServiceById(job.serviceId)
  const provider = job.assignedProviderId
    ? state.serviceProviders.find((p) => p.id === job.assignedProviderId)
    : null
  const invoice = state.invoices.find((inv) => inv.jobId === job.id && inv.status !== 'void') || null
  const perms = getBookingActions(job, { pendingReviewIds, warrantyDays })
  const reachedIdx =
    job.status === 'under_review'
      ? 0
      : PROGRESS_STEPS.findIndex((s) => s.key === job.status)
  const rescheduleDays = useMemo(() => {
    const todayIso = getIstNowParts().isoDate
    return [0, 1, 2, 3, 4, 5, 6]
      .map((offset) => addDaysToIsoDate(todayIso, offset))
      .filter((iso) =>
        evaluateSlotsForDate({
          isoDate: iso,
          service: { id: job?.serviceId },
          pincode: job?.pincode,
          areaIndex: job?.areaIndex,
          providers: state.serviceProviders,
          jobs: state.jobs,
        }).some((s) => s.available),
      )
  }, [job?.serviceId, job?.pincode, job?.areaIndex, state.serviceProviders, state.jobs])

  const activeDateIso = rescheduleDays.includes(newDateIso)
    ? newDateIso
    : rescheduleDays[0] || getIstNowParts().isoDate

  const activeSlots = useMemo(
    () =>
      evaluateSlotsForDate({
        isoDate: activeDateIso,
        service: { id: job?.serviceId },
        pincode: job?.pincode,
        areaIndex: job?.areaIndex,
        providers: state.serviceProviders,
        jobs: state.jobs,
      }).filter((s) => s.available),
    [activeDateIso, job?.serviceId, job?.pincode, job?.areaIndex, state.serviceProviders, state.jobs],
  )

  const activeSlotLabel = activeSlots.some((s) => s.label === newSlot)
    ? newSlot
    : activeSlots[0]?.label || BOOKING_TIME_SLOTS[0].label

  const partsCost = Number.isFinite(invoice?.partsCost) ? invoice.partsCost : 0
  const visitCharge = Number.isFinite(invoice?.serviceCharge) ? invoice.serviceCharge : (job.amount || 0)
  const totalAmount = Number.isFinite(invoice?.total) ? invoice.total : null

  return (
    <div className="bk-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="bk-drawer-backdrop"
        aria-label="Close booking details"
        onClick={onClose}
      />
      <aside className="bk-drawer-panel" ref={panelRef}>
        {/* A. Service Overview Header */}
        <header className="bk-drawer-head">
          <div className="flex items-center gap-3 min-w-0">
            <span className="track-glyph">
              <ServiceThumbnail
                serviceId={job}
                size={52}
                className="bk-thumb-img"
                fallbackClassName="bk-thumb-fallback"
              />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id={titleId} className="text-lg font-bold text-ink truncate">
                  {svc?.name || job.serviceId}
                </h2>
                <StatusBadge status={job.status} />
              </div>
              <small className="text-xs font-bold text-muted tabular-nums">
                #{job.ref} · {job.taskLabel}
              </small>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="close"
            aria-label="Close booking details"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="bk-drawer-body">
          {/* B. Service Progression */}
          <section className="bk-drawer-section" aria-label="Service progression">
            <h3 className="bk-drawer-sec-title">Service progress</h3>
            {job.status === 'cancelled' ? (
              <div className="info info-error text-xs">
                Booking cancelled{job.cancelReason ? `: ${job.cancelReason}` : '.'}
              </div>
            ) : job.status === 'under_review' ? (
              <div className="info info-warning text-xs">
                Your follow-up request is under review before a technician is assigned.
              </div>
            ) : (
              <ol className="bk-v-timeline">
                {PROGRESS_STEPS.map((step, idx) => {
                  const done = idx < reachedIdx || (job.status === 'completed' && idx === reachedIdx)
                  const current = idx === reachedIdx && job.status !== 'completed'
                  const ts = step.tsKey ? job[step.tsKey] : null
                  return (
                    <li
                      key={step.key}
                      className={'bk-v-step' + (done ? ' is-done' : '') + (current ? ' is-current' : '')}
                      aria-current={current ? 'step' : undefined}
                    >
                      <span className="bk-v-dot" aria-hidden="true">
                        {done ? <Check size={11} /> : idx + 1}
                      </span>
                      <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">{step.label}</span>
                        {ts && <small className="text-xs text-muted tabular-nums">{fmtTimestamp(ts)}</small>}
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>

          {/* C. Assigned Professional */}
          <section className="bk-drawer-section" aria-label="Assigned professional">
            <h3 className="bk-drawer-sec-title">Assigned professional</h3>
            {provider ? (
              <div className="flex items-center gap-3">
                <div className="bk-pro-avatar" aria-hidden="true">
                  {getInitials(provider.name)}
                </div>
                <div className="min-w-0">
                  <strong className="text-sm text-ink block">{provider.name}</strong>
                  <small className="text-xs text-muted block">
                    {(provider.skills || [])
                      .slice(0, 3)
                      .map((id) => getServiceById(id)?.name || id)
                      .join(', ')}
                  </small>
                  {provider.sampleRating && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-ink mt-1 tabular-nums">
                      <Star size={12} fill="#f5b233" stroke="#d99316" aria-hidden="true" />
                      {provider.sampleRating} sample rating
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">
                {job.preferredProviderNote || 'Awaiting technician assignment.'}
              </p>
            )}
          </section>

          {/* D. Appointment Information */}
          <section className="bk-drawer-section" aria-label="Appointment information">
            <h3 className="bk-drawer-sec-title">Appointment details</h3>
            <div className="grid gap-2.5 text-sm">
              <div className="flex items-start gap-2.5 text-ink-secondary">
                <CalendarDays size={16} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
                <span className="tabular-nums">
                  <strong>{job.scheduledDate}</strong> · {job.scheduledSlot}
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-ink-secondary">
                <MapPin size={16} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
                <span className="break-words">
                  {job.siteLabel} ({job.pincode})
                </span>
              </div>
              {job.description && (
                <p className="text-xs text-muted bg-surface-subtle border border-line rounded-xl p-3 mt-1 leading-relaxed">
                  {job.description}
                </p>
              )}
            </div>
          </section>

          {/* E. Price Breakdown */}
          <section className="bk-drawer-section" aria-label="Price breakdown">
            <h3 className="bk-drawer-sec-title">Price breakdown (sample)</h3>
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Estimated visit charge</dt>
                <dd className="font-bold text-ink tabular-nums">₹{visitCharge}</dd>
              </div>
              {partsCost > 0 && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Parts charges</dt>
                  <dd className="font-bold text-ink tabular-nums">₹{partsCost}</dd>
                </div>
              )}
              {totalAmount !== null && (
                <div className="flex justify-between gap-2 pt-2 border-t border-line">
                  <dt className="font-bold text-ink">Recorded total</dt>
                  <dd className="font-bold text-brand tabular-nums">₹{totalAmount}</dd>
                </div>
              )}
              {invoice?.status && (
                <div className="flex justify-between gap-2 items-center">
                  <dt className="text-muted">Payment status</dt>
                  <dd>
                    <StatusBadge status={invoice.status} />
                  </dd>
                </div>
              )}
            </dl>
            {mode === 'invoice' && invoice && (
              <div className="mt-3 p-3 rounded-xl bg-surface-subtle border border-line text-xs grid gap-1 tabular-nums">
                <strong className="text-ink">Sample invoice #{invoice.id}</strong>
                <span>Advance paid: ₹{invoice.advancePaid || 0}</span>
                <span>Balance due: ₹{invoice.balanceDue || 0}</span>
                <small className="text-muted">Demonstration billing record only.</small>
              </div>
            )}
          </section>

          {/* F. Warranty & Follow-up */}
          {job.status === 'completed' && (
            <section className="bk-drawer-section" aria-label="Warranty and follow-up">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <h3 className="bk-drawer-sec-title mb-0 inline-flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-brand" aria-hidden="true" />
                  Follow-up review window
                </h3>
                {perms.repeatDaysLeft !== null && (
                  <span className={'badge ' + (perms.canRepeat ? 'badge-completed' : 'badge-pending')}>
                    {perms.canRepeat ? `${perms.repeatDaysLeft}d left` : 'Ended'}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted leading-relaxed">
                {perms.canRepeat
                  ? `This completed visit is inside the ${warrantyDays}-day sample review window. Support confirms final eligibility — free repair is never guaranteed automatically.`
                  : `This visit is outside the ${warrantyDays}-day sample review window. You can still request manual support review or book a fresh visit.`}
              </p>
              <button
                type="button"
                className="action text-xs mt-2"
                onClick={() => {
                  onClose()
                  open('booking', { previous: job, q: 'Same issue after my last visit' })
                }}
              >
                {perms.canRepeat ? 'Request follow-up inspection' : 'Request manual review'}
              </button>
            </section>
          )}

          {/* Inline Reschedule Panel */}
          {mode === 'reschedule' && perms.canReschedule && (
            <section className="bk-drawer-inline-box">
              <strong className="text-sm text-ink">Pick a new date &amp; slot</strong>
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="ds-select min-h-[40px] text-xs"
                  aria-label="New appointment date"
                  value={activeDateIso}
                  onChange={(e) => {
                    const nextIso = e.target.value
                    setNewDateIso(nextIso)
                    const nextAvail = evaluateSlotsForDate({
                      isoDate: nextIso,
                      service: { id: job?.serviceId },
                      pincode: job?.pincode,
                      areaIndex: job?.areaIndex,
                      providers: state.serviceProviders,
                      jobs: state.jobs,
                    }).find((s) => s.available)
                    setNewSlot(nextAvail?.label || '')
                  }}
                >
                  {rescheduleDays.map((iso) => (
                    <option key={iso} value={iso}>
                      {formatBookingDateLabel(iso)}
                    </option>
                  ))}
                </select>
                <select
                  className="ds-select min-h-[40px] text-xs"
                  aria-label="New time slot"
                  value={activeSlotLabel}
                  onChange={(e) => setNewSlot(e.target.value)}
                >
                  {activeSlots.map((s) => (
                    <option key={s.id} value={s.label}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn py-2 px-3 min-h-[38px] text-xs flex-1"
                  onClick={() => {
                    const formattedDate = formatBookingDateLabel(activeDateIso)
                    actions.rescheduleBooking(job.id, formattedDate, activeSlotLabel)
                    setMode('')
                    onFeedback?.(`Booking #${job.ref} rescheduled to ${formattedDate} · ${activeSlotLabel}.`)
                  }}
                >
                  Save schedule
                </button>
                <button
                  type="button"
                  className="outline-btn py-2 px-3 min-h-[38px] text-xs"
                  onClick={() => setMode('')}
                >
                  Cancel
                </button>
              </div>
            </section>
          )}

          {/* Inline Cancel Confirmation */}
          {mode === 'cancel' && perms.canCancel && (
            <section className="bk-drawer-inline-box is-danger">
              <strong className="text-sm text-error-fg">Cancel booking #{job.ref}?</strong>
              <p className="text-xs text-error-fg">
                This will cancel your scheduled appointment. You can rebook anytime.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="danger-btn py-2 px-3 min-h-[38px] text-xs flex-1"
                  onClick={() => {
                    actions.cancelBooking(job.id, 'Cancelled by customer')
                    setMode('')
                    onFeedback?.(`Booking #${job.ref} has been cancelled.`)
                  }}
                >
                  Confirm cancel
                </button>
                <button
                  type="button"
                  className="outline-btn py-2 px-3 min-h-[38px] text-xs"
                  onClick={() => setMode('')}
                >
                  Keep booking
                </button>
              </div>
            </section>
          )}
        </div>

        {/* G. Contextual Footer Actions */}
        <footer className="bk-drawer-foot">
          <div className="flex flex-wrap gap-2">
            {perms.canTrack && (
              <Link
                to={'/customer/track/' + job.id}
                className="btn py-2 px-4 min-h-[40px] text-sm flex-1"
                onClick={onClose}
              >
                Track service
              </Link>
            )}
            {perms.canRebook && (
              <button
                type="button"
                className="btn py-2 px-4 min-h-[40px] text-sm flex-1"
                onClick={() => {
                  onClose()
                  open('booking', { rebookJob: job })
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                Rebook
              </button>
            )}
            {perms.canReschedule && mode !== 'reschedule' && (
              <button
                type="button"
                className="outline-btn py-2 px-3 min-h-[40px] text-xs"
                onClick={() => setMode('reschedule')}
              >
                Reschedule
              </button>
            )}
            {perms.canReview && (
              <button
                type="button"
                className="outline-btn py-2 px-3 min-h-[40px] text-xs"
                onClick={() => {
                  onClose()
                  navigate('/customer/reviews?jobId=' + encodeURIComponent(job.id))
                }}
              >
                Write review
              </button>
            )}
            {invoice && (
              <button
                type="button"
                className="outline-btn py-2 px-3 min-h-[40px] text-xs"
                onClick={() => setMode(mode === 'invoice' ? '' : 'invoice')}
              >
                <Receipt size={13} aria-hidden="true" />
                {mode === 'invoice' ? 'Hide invoice' : 'View invoice'}
              </button>
            )}
            <Link
              to="/customer/support"
              className="outline-btn py-2 px-3 min-h-[40px] text-xs"
              onClick={onClose}
            >
              Raise complaint
            </Link>
            {perms.canCancel && mode !== 'cancel' && (
              <button
                type="button"
                className="danger-btn py-2 px-3 min-h-[40px] text-xs ml-auto"
                onClick={() => setMode('cancel')}
              >
                Cancel booking
              </button>
            )}
          </div>
          {selectors.complaintsForSession(state.session).some((c) => c.jobId === job.id) && (
            <small className="text-xs text-muted block mt-2">
              A support complaint is linked to this booking.
            </small>
          )}
        </footer>
      </aside>
    </div>
  )
}
