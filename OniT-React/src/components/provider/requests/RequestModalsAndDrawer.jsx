import { useEffect, useId, useRef, useState } from 'react'
import { AlertTriangle, CalendarDays, Check, Clock, MapPin, ShieldCheck, Wallet, X } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { formatInr } from '../../../utils/providerEarnings'
import { DECLINE_REASONS } from '../../../utils/providerRequests'

export function AcceptJobModal({ request, onBack, onConfirm }) {
  const titleId = useId()
  const backRef = useRef(null)

  useEffect(() => {
    if (!request) return undefined
    window.setTimeout(() => backRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onBack()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [request, onBack])

  if (!request) return null
  const hasConflict = request.scheduleCheck?.conflicts?.length > 0

  return (
    <div className="prq-modal-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="prq-backdrop" aria-label="Go back" onClick={onBack} />
      <div className="prq-modal-card">
        <h2 id={titleId}>Accept this job?</h2>
        <p className="prq-modal-sub">This job will be added to your schedule.</p>

        <dl className="prq-modal-summary">
          <div><dt>Service</dt><dd>{request.serviceName} · {request.taskLabel}</dd></div>
          <div><dt>Locality</dt><dd>{request.locality} ({request.pincode})</dd></div>
          <div><dt>Date</dt><dd className="tabular-nums">{request.scheduledDate}</dd></div>
          <div><dt>Time slot</dt><dd className="tabular-nums">{request.scheduledSlot}</dd></div>
          <div className="is-emph"><dt>Est. earnings</dt><dd className="tabular-nums">{formatInr(request.estimatedEarnings)}</dd></div>
        </dl>

        {hasConflict && (
          <div className="prq-conflict-box" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <div>
              <strong>Schedule overlap detected</strong>
              <p className="tabular-nums">
                Overlaps with confirmed appointment ({request.scheduleCheck.conflicts[0].scheduledSlot}).
              </p>
            </div>
          </div>
        )}

        <div className="prq-modal-actions">
          <button ref={backRef} type="button" className="prq-btn-outline" onClick={onBack}>
            Go back
          </button>
          <button type="button" className="prq-btn-accept" onClick={() => onConfirm(request)}>
            <Check size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>Confirm acceptance</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export function DeclineJobModal({ request, onKeep, onConfirm }) {
  const titleId = useId()
  const keepRef = useRef(null)
  const [reason, setReason] = useState('')

  useEffect(() => {
    setReason('')
    if (!request) return undefined
    window.setTimeout(() => keepRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onKeep()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [request, onKeep])

  if (!request) return null

  return (
    <div className="prq-modal-layer" role="alertdialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="prq-backdrop" aria-label="Keep request" onClick={onKeep} />
      <div className="prq-modal-card">
        <h2 id={titleId}>Decline this request?</h2>
        <p className="prq-modal-sub">
          The customer&apos;s booking remains active and will return to the queue for reassignment.
        </p>

        <label className="prq-field">
          <span>Reason (optional)</span>
          <select value={reason} onChange={(e) => setReason(e.target.value)}>
            <option value="">No reason specified</option>
            {DECLINE_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <div className="prq-modal-actions">
          <button ref={keepRef} type="button" className="prq-btn-outline" onClick={onKeep}>
            Keep request
          </button>
          <button type="button" className="prq-btn-decline-solid" onClick={() => onConfirm(request, reason)}>
            Confirm decline
          </button>
        </div>
      </div>
    </div>
  )
}

export function RequestDetailsDrawer({ request, onClose, onAcceptPrompt, onDeclinePrompt }) {
  const titleId = useId()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!request) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [request, onClose])

  if (!request) return null
  const hasConflict = request.scheduleCheck?.conflicts?.length > 0

  return (
    <div className="prq-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="prq-backdrop" aria-label="Close" onClick={onClose} />
      <aside className="prq-drawer-panel">
        <header className="prq-drawer-head">
          <div>
            <span className="prq-cat tabular-nums">#{request.ref} · {request.sourceLabel}</span>
            <h2 id={titleId}>{request.taskLabel}</h2>
          </div>
          <button ref={closeRef} type="button" className="prq-drawer-close" aria-label="Close" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="prq-drawer-body">
          <div className="prq-d-hero">
            <span className="prq-thumb" aria-hidden="true">
              <ServiceThumbnail
                serviceId={request.serviceId}
                size={48}
                className="prq-thumb-img"
                fallbackClassName="prq-thumb-fallback"
              />
            </span>
            <div className="min-w-0">
              <strong>{request.serviceName}</strong>
              <span className={`prq-prio is-${request.priority.toLowerCase()}`}>
                {request.priority} priority
              </span>
            </div>
            <div className="prq-d-earn">
              <strong className="tabular-nums">{formatInr(request.estimatedEarnings)}</strong>
              <small><Wallet size={11} aria-hidden="true" /> Est. earnings</small>
            </div>
          </div>

          <section className="prq-d-card">
            <h3>Appointment &amp; locality</h3>
            <dl className="prq-d-dl">
              <div><dt><CalendarDays size={14} aria-hidden="true" /> Date</dt><dd className="tabular-nums">{request.scheduledDate}</dd></div>
              <div><dt><Clock size={14} aria-hidden="true" /> Time slot</dt><dd className="tabular-nums">{request.scheduledSlot}</dd></div>
              <div><dt><MapPin size={14} aria-hidden="true" /> Area</dt><dd>{request.locality}{request.city ? `, ${request.city}` : ''} · {request.pincode}</dd></div>
            </dl>
          </section>

          <section className="prq-d-card">
            <h3>Work required</h3>
            <p>{request.publicWorkDesc || request.serviceName}</p>
          </section>

          {hasConflict && (
            <div className="prq-conflict-box" role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <div>
                <strong>Schedule overlap detected</strong>
                <p className="tabular-nums">
                  Overlaps with confirmed appointment ({request.scheduleCheck.conflicts[0].scheduledSlot}).
                </p>
              </div>
            </div>
          )}

          <div className="prq-privacy-strip is-compact" role="note">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Full customer details will be available after acceptance.</span>
          </div>
        </div>

        <footer className="prq-drawer-foot">
          <button
            type="button"
            className="prq-btn-decline"
            onClick={() => {
              onClose()
              onDeclinePrompt(request)
            }}
          >
            Decline
          </button>
          <button
            type="button"
            className="prq-btn-accept"
            onClick={() => {
              onClose()
              onAcceptPrompt(request)
            }}
          >
            <Check size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>Accept job</span>
          </button>
        </footer>
      </aside>
    </div>
  )
}
