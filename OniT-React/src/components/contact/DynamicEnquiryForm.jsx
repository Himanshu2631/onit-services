import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Info,
  MessageSquareWarning,
} from 'lucide-react'
import OniTAssistMascot from '../assistant/OniTAssistMascot'
import { getServiceById } from '../../data/catalog'
import { cleanMobile } from '../../utils/auth'
import {
  CONTACT_MAX_MESSAGE,
  CONTACT_ROLE_IDS,
  buildEnquirySummary,
  extractActiveCustomerBooking,
  extractEligibleCustomerBookings,
  getRoleConfig,
  validateContactForm,
} from '../../utils/contactPage'
import { useApp } from '../../context/AppContext'

const STAGE_ORDER = ['requested', 'assigned', 'accepted', 'in_progress', 'completed']
const STAGE_LABELS = {
  requested: 'Requested',
  under_review: 'Under review',
  assigned: 'Assigned',
  accepted: 'Accepted',
  in_progress: 'In progress',
  completed: 'Completed',
}

export default function DynamicEnquiryForm({
  roleId,
  draft,
  onUpdateDraft,
  onResetDraft,
}) {
  const { state, session } = useApp()
  const navigate = useNavigate()

  const [mode, setMode] = useState('form') // 'form' | 'preview' | 'done'
  const [quickOpen, setQuickOpen] = useState('') // '' | 'track' | 'issue'
  const [errors, setErrors] = useState({})
  const messageRef = useRef(null)
  const headingRef = useRef(null)

  const config = getRoleConfig(roleId)
  const isCustomerTab = roleId === CONTACT_ROLE_IDS.CUSTOMER
  const isSignedInCustomer = session?.role === 'customer' && Boolean(session?.userId)

  const activeBooking = isSignedInCustomer
    ? extractActiveCustomerBooking(state.jobs, session)
    : null
  const eligibleBookings = isSignedInCustomer
    ? extractEligibleCustomerBookings(state.jobs, session)
    : []

  // Reset validation/view mode cleanly when switching role tabs (draft stays preserved!)
  useEffect(() => {
    setMode('form')
    setErrors({})
    setQuickOpen('')
  }, [roleId])

  useEffect(() => {
    if (mode !== 'form') {
      headingRef.current?.focus()
    }
  }, [mode])

  function handleFieldChange(field, rawValue) {
    let nextValue = rawValue
    if (field.type === 'tel') nextValue = cleanMobile(rawValue)
    if (field.type === 'pin') nextValue = String(rawValue || '').replace(/\D/g, '').slice(0, 6)
    onUpdateDraft(roleId, { [field.name]: nextValue })
    if (errors[field.name]) {
      setErrors((prev) => ({ ...prev, [field.name]: '' }))
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    const check = validateContactForm(roleId, draft)
    if (!check.valid) {
      setErrors(check.errors)
      return
    }
    setErrors({})
    setMode('preview')
  }

  function handleFinishDemo() {
    onResetDraft(roleId)
    setErrors({})
    setQuickOpen('')
    setMode('done')
  }

  function handleQuickTrack() {
    if (!isSignedInCustomer) {
      setQuickOpen((prev) => (prev === 'track' ? '' : 'track'))
      return
    }
    setQuickOpen((prev) => (prev === 'track' ? '' : 'track'))
  }

  function handleQuickIssue() {
    onUpdateDraft(roleId, { topic: 'Report a recurring issue' })
    setQuickOpen((prev) => (prev === 'issue' ? '' : 'issue'))
    window.setTimeout(() => messageRef.current?.focus(), 20)
  }

  function handleOpenAssist() {
    window.dispatchEvent(
      new CustomEvent('onit:open-assist', {
        detail: {
          prompt: isCustomerTab
            ? 'I need help with a booking or service issue'
            : `I have a question about ${config.tabLabel}`,
        },
      }),
    )
  }

  function prefillBookingForIssue(job) {
    const svc = getServiceById(job.serviceId)
    const ref = job.ref || job.id
    const prefix = `Booking #${ref} (${svc?.name || 'Service'} — ${job.taskLabel || ''}): `
    const currentMsg = String(draft?.message || '')
    if (!currentMsg.includes(`#${ref}`)) {
      onUpdateDraft(roleId, {
        topic: 'Report a recurring issue',
        message: (prefix + currentMsg).slice(0, CONTACT_MAX_MESSAGE),
      })
    }
    messageRef.current?.focus()
  }

  if (mode === 'preview') {
    const summaryRows = buildEnquirySummary(roleId, draft)
    return (
      <section
        id="ct-enquiry-panel"
        role="tabpanel"
        aria-labelledby={`ct-tab-${roleId}`}
        className="ct-card"
        key={`${roleId}-preview`}
      >
        <div className="ct-summary">
          <div className="ct-eyebrow">DEMO · {config.tabLabel.toUpperCase()}</div>
          <h2 ref={headingRef} tabIndex={-1} className="outline-none">
            Review your enquiry
          </h2>
          <p className="ct-card-sub">
            This preview stays on this page. Nothing has been sent.
          </p>
          <dl>
            {summaryRows.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
          <div className="ct-line">
            <button type="button" className="ct-textlink" onClick={() => setMode('form')}>
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Edit details</span>
            </button>
            <button type="button" className="ct-primary" onClick={handleFinishDemo}>
              Finish demo
            </button>
          </div>
        </div>
      </section>
    )
  }

  if (mode === 'done') {
    return (
      <section
        id="ct-enquiry-panel"
        role="tabpanel"
        aria-labelledby={`ct-tab-${roleId}`}
        className="ct-card"
        key={`${roleId}-done`}
      >
        <div className="ct-summary">
          <span className="ct-done-icon" aria-hidden="true">
            <CheckCircle2 size={24} />
          </span>
          <h2 ref={headingRef} tabIndex={-1} className="outline-none">
            Demo complete
          </h2>
          <p className="ct-card-sub">
            Your sample draft has been cleared and no real enquiry was transmitted. For genuine
            support, please use the phone or email details on this page.
          </p>
          <button type="button" className="ct-primary" onClick={() => setMode('form')}>
            Start another enquiry
          </button>
        </div>
      </section>
    )
  }

  const activeStageIdx = activeBooking
    ? Math.max(0, STAGE_ORDER.indexOf(activeBooking.status))
    : 0
  const activeService = activeBooking ? getServiceById(activeBooking.serviceId) : null

  return (
    <section
      id="ct-enquiry-panel"
      role="tabpanel"
      aria-labelledby={`ct-tab-${roleId}`}
      className="ct-card"
      key={roleId}
    >
      <h2>{config.heading}</h2>
      <p className="ct-card-sub">{config.subheading}</p>

      {/* Customer Support Quick Actions wired to real app workflows */}
      {isCustomerTab && (
        <>
          <div className="ct-quick">
            <button
              type="button"
              className="ct-quick-btn"
              aria-pressed={quickOpen === 'track'}
              onClick={handleQuickTrack}
            >
              <CalendarCheck size={17} aria-hidden="true" />
              <span>Track booking</span>
            </button>
            <button
              type="button"
              className="ct-quick-btn"
              aria-pressed={quickOpen === 'issue'}
              onClick={handleQuickIssue}
            >
              <MessageSquareWarning size={17} aria-hidden="true" />
              <span>Report issue</span>
            </button>
            <button type="button" className="ct-quick-btn" onClick={handleOpenAssist}>
              <OniTAssistMascot size="button" />
              <span>OniT Assist</span>
            </button>
          </div>

          {quickOpen === 'track' && (
            <div className="ct-inset" aria-live="polite">
              {isSignedInCustomer ? (
                activeBooking ? (
                  <>
                    <div className="ct-line">
                      <strong>
                        {activeService?.name || 'Service'} · #{activeBooking.ref || activeBooking.id}
                      </strong>
                      <span className="ct-badge">
                        {STAGE_LABELS[activeBooking.status] || activeBooking.status}
                      </span>
                    </div>
                    <p>
                      {activeBooking.taskLabel}
                      {activeBooking.scheduledDate ? ` · ${activeBooking.scheduledDate}` : ''}
                    </p>
                    <div className="ct-steps" aria-hidden="true">
                      {STAGE_ORDER.map((s, idx) => (
                        <i key={s} className={idx <= activeStageIdx ? 'is-done' : ''} />
                      ))}
                    </div>
                    <button
                      type="button"
                      className="ct-textlink"
                      onClick={() => navigate(`/customer/track/${activeBooking.id}`)}
                    >
                      <span>Open live tracking</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <>
                    <strong>No active bookings right now</strong>
                    <p>View your completed and past visits in My Bookings.</p>
                    <Link to="/customer/bookings" className="ct-textlink">
                      <span>Go to My Bookings</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </>
                )
              ) : (
                <>
                  <strong>Sign in to track your bookings</strong>
                  <p>
                    Booking details are private. Sign in to the customer portal to check your own
                    active visits.
                  </p>
                  <button
                    type="button"
                    className="ct-textlink"
                    onClick={() =>
                      navigate('/login/customer?next=/customer/bookings', {
                        state: { from: '/customer/bookings' },
                      })
                    }
                  >
                    <span>Customer sign in</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          )}

          {quickOpen === 'issue' && (
            <div className="ct-inset" aria-live="polite">
              <strong>Tell us what happened</strong>
              <p>
                Include the booking ID, original issue and what has changed. Formal complaints and
                repeat-issue checks are handled inside My Bookings without creating duplicates.
              </p>
              {isSignedInCustomer && eligibleBookings.length > 0 && (
                <div className="ct-booking-select">
                  {eligibleBookings.slice(0, 3).map((job) => {
                    const svc = getServiceById(job.serviceId)
                    return (
                      <button
                        key={job.id}
                        type="button"
                        className="ct-booking-option"
                        onClick={() => prefillBookingForIssue(job)}
                      >
                        <span className="truncate">
                          <strong>#{job.ref || job.id}</strong> · {svc?.name || 'Service'} —{' '}
                          {job.taskLabel}
                        </span>
                        <span className="text-xs font-bold text-brand shrink-0">Use</span>
                      </button>
                    )
                  })}
                  <Link to="/customer/bookings" className="ct-textlink">
                    <span>Open My Bookings for repeat-issue review</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              )}
              {!isSignedInCustomer && (
                <button
                  type="button"
                  className="ct-textlink"
                  onClick={() =>
                    navigate('/login/customer?next=/customer/bookings', {
                      state: { from: '/customer/bookings' },
                    })
                  }
                >
                  <span>Sign in to select a booking</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </>
      )}

      <form onSubmit={handleSubmit} noValidate autoComplete="off">
        <div className="ct-fields">
          {config.fields.map((field) => {
            const val = draft?.[field.name] ?? ''
            const err = errors[field.name]
            const errId = `ct-err-${roleId}-${field.name}`

            return (
              <label key={field.name} className="ct-field-label">
                <span>{field.label}</span>
                {field.type === 'select' ? (
                  <select
                    name={field.name}
                    value={val}
                    aria-invalid={Boolean(err)}
                    aria-describedby={err ? errId : undefined}
                    onChange={(e) => handleFieldChange(field, e.target.value)}
                  >
                    {field.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={
                      field.type === 'pin'
                        ? 'text'
                        : field.type === 'email'
                          ? 'email'
                          : field.type === 'tel'
                            ? 'tel'
                            : field.type === 'number'
                              ? 'number'
                              : 'text'
                    }
                    inputMode={
                      field.type === 'tel' || field.type === 'pin' || field.type === 'number'
                        ? 'numeric'
                        : undefined
                    }
                    name={field.name}
                    min={field.min}
                    max={field.max}
                    maxLength={field.maxLength}
                    placeholder={field.placeholder}
                    value={val}
                    aria-invalid={Boolean(err)}
                    aria-describedby={err ? errId : undefined}
                    onChange={(e) => handleFieldChange(field, e.target.value)}
                  />
                )}
                {err && (
                  <span id={errId} className="ct-field-error" role="alert">
                    {err}
                  </span>
                )}
              </label>
            )
          })}

          <label className="ct-field-label ct-full">
            <span className="ct-line">
              <span>Message</span>
              <span className="ct-counter tabular-nums">
                {String(draft?.message ?? '').length}/{CONTACT_MAX_MESSAGE}
              </span>
            </span>
            <textarea
              ref={messageRef}
              name="message"
              maxLength={CONTACT_MAX_MESSAGE}
              placeholder={config.messagePlaceholder}
              value={draft?.message ?? ''}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? `ct-err-${roleId}-message` : undefined}
              onChange={(e) => {
                onUpdateDraft(roleId, { message: e.target.value })
                if (errors.message) setErrors((prev) => ({ ...prev, message: '' }))
              }}
            />
            {errors.message && (
              <span id={`ct-err-${roleId}-message`} className="ct-field-error" role="alert">
                {errors.message}
              </span>
            )}
          </label>
        </div>

        <div className="ct-note" role="note">
          <Info size={16} aria-hidden="true" />
          <span>
            Demo only. Use sample details. Nothing is sent. Drafts clear when you leave the page.
          </span>
        </div>

        <button type="submit" className="ct-primary is-wide">
          <span>Preview enquiry</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>
    </section>
  )
}
