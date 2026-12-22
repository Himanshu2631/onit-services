import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Copy,
  MapPin,
  Receipt,
  Star,
  UserRound,
  X,
} from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import { usePlatform } from '../../../context/AppContext'
import {
  formatShortDate,
  getPersonInitials,
} from '../../../utils/corporateRequests'
import { StatusBadge } from '../../common/DashboardUI'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import RequestProgressTimeline from './RequestProgressTimeline'
import { RequestPriorityBadge, RequestStatusBadge } from './RequestTable'

async function copySafe(text) {
  if (!text) return false
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fallback
    }
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export default function RequestDetailsDrawer({
  job,
  complaints = [],
  invoices = [],
  onClose,
}) {
  const { state, actions } = usePlatform()
  const titleId = useId()
  const panelRef = useRef(null)
  const closeBtnRef = useRef(null)
  const [copied, setCopied] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)

  useEffect(() => {
    setCopied(false)
    setConfirmCancel(false)
  }, [job?.id])

  useEffect(() => {
    if (!job) return undefined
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
    }
  }, [job, onClose])

  if (!job) return null

  const svc = getServiceById(job.serviceId)
  const provider = job.assignedProviderId
    ? state.serviceProviders.find((p) => p.id === job.assignedProviderId)
    : null
  const linkedComplaints = (Array.isArray(complaints) ? complaints : []).filter(
    (c) => c.jobId === job.id,
  )
  const linkedInvoice = (Array.isArray(invoices) ? invoices : []).find(
    (inv) => inv.jobId === job.id && inv.status !== 'void',
  )
  const canCancel = !['completed', 'cancelled', 'in_progress'].includes(job.status)

  async function handleCopyRef() {
    const ok = await copySafe(`#${job.ref}`)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className="crq-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="crq-drawer-backdrop"
        aria-label="Close service request details"
        onClick={onClose}
      />
      <aside className="crq-drawer-panel" ref={panelRef}>
        <header className="crq-drawer-head">
          <div className="min-w-0">
            <h2 id={titleId} className="crq-drawer-title">
              Service request
            </h2>
            <div className="crq-drawer-head-meta">
              <span className="crq-drawer-ref tabular-nums">#{job.ref}</span>
              <button
                type="button"
                className="crq-copy-ref-btn"
                aria-label={copied ? 'Ticket reference copied' : 'Copy ticket reference'}
                onClick={handleCopyRef}
              >
                {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              </button>
              <RequestStatusBadge status={job.status} />
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="crq-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="crq-drawer-body">
          {/* 1. Service Summary */}
          <section className="crq-drawer-sec">
            <h3 className="crq-sec-label">Service summary</h3>
            <div className="crq-summary-box">
              <span className="crq-svc-thumb is-lg" aria-hidden="true">
                <ServiceThumbnail
                  serviceId={job.serviceId}
                  size={38}
                  className="crq-svc-img is-lg"
                  fallbackClassName="crq-svc-fallback"
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="crq-sum-title">{svc?.name || job.serviceId}</strong>
                  <RequestPriorityBadge priority={job.priority} />
                </div>
                <span className="crq-sum-task">{job.taskLabel}</span>
              </div>
            </div>
            {job.description && <p className="crq-desc-box">{job.description}</p>}
          </section>

          {/* 2. Job Progress */}
          <section className="crq-drawer-sec">
            <h3 className="crq-sec-label">Job progress</h3>
            <RequestProgressTimeline job={job} />
          </section>

          {/* 3. Customer & Location */}
          <section className="crq-drawer-sec">
            <h3 className="crq-sec-label">Customer &amp; location</h3>
            <div className="crq-info-list">
              {job.customerName && (
                <div className="crq-info-row">
                  <UserRound size={15} aria-hidden="true" />
                  <span>{job.customerName}</span>
                </div>
              )}
              <div className="crq-info-row">
                <MapPin size={15} aria-hidden="true" />
                <span>
                  {job.siteLabel || '—'}
                  {job.pincode ? ` (${job.pincode})` : ''}
                </span>
              </div>
            </div>
          </section>

          {/* 4. Appointment Details */}
          <section className="crq-drawer-sec">
            <h3 className="crq-sec-label">Appointment details</h3>
            <dl className="crq-dl-grid">
              <div>
                <dt>Created</dt>
                <dd className="tabular-nums">{formatShortDate(job.createdAt) || '—'}</dd>
              </div>
              <div>
                <dt>Scheduled visit</dt>
                <dd className="tabular-nums">
                  {job.scheduledDate ? (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={13} className="text-brand" aria-hidden="true" />
                      {job.scheduledDate}
                    </span>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              {job.scheduledSlot && (
                <div>
                  <dt>Preferred slot</dt>
                  <dd className="tabular-nums">{job.scheduledSlot}</dd>
                </div>
              )}
              <div>
                <dt>Source</dt>
                <dd>{job.bulkBatchId ? 'Bulk upload' : 'Direct request'}</dd>
              </div>
            </dl>
          </section>

          {/* 5. Assigned Professional */}
          <section className="crq-drawer-sec">
            <h3 className="crq-sec-label">Assigned professional</h3>
            {provider ? (
              <div className="crq-pro-card">
                <span className="crq-pro-avatar is-lg" aria-hidden="true">
                  {getPersonInitials(provider.name)}
                </span>
                <div className="min-w-0">
                  <strong>{provider.name}</strong>
                  {provider.specialty && <small>{provider.specialty}</small>}
                  {provider.sampleRating && (
                    <span className="crq-pro-rating tabular-nums">
                      <Star size={12} fill="#f5b233" stroke="#d99316" aria-hidden="true" />
                      {provider.sampleRating} sample rating
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="crq-unassigned-box">
                <Clock size={15} aria-hidden="true" />
                <span>Awaiting professional assignment.</span>
              </p>
            )}
          </section>

          {/* 6. Related Records */}
          {(linkedInvoice || linkedComplaints.length > 0 || job.bulkBatchId) && (
            <section className="crq-drawer-sec">
              <h3 className="crq-sec-label">Related records</h3>
              <div className="crq-linked-list">
                {linkedInvoice && (
                  <Link to="/client/invoices" className="crq-linked-row" onClick={onClose}>
                    <Receipt size={15} aria-hidden="true" />
                    <span className="min-w-0 flex-1 tabular-nums">
                      Invoice #{linkedInvoice.id}
                    </span>
                    <StatusBadge status={linkedInvoice.status} />
                  </Link>
                )}
                {linkedComplaints.map((c) => (
                  <Link key={c.id} to="/client/complaints" className="crq-linked-row" onClick={onClose}>
                    <AlertTriangle size={15} aria-hidden="true" />
                    <span className="min-w-0 flex-1 tabular-nums">
                      Complaint #{String(c.id).toUpperCase()}
                    </span>
                    <StatusBadge status={c.status} />
                  </Link>
                ))}
                {job.bulkBatchId && (
                  <div className="crq-linked-row is-static">
                    <span className="min-w-0 flex-1 tabular-nums">
                      Bulk batch: {job.bulkBatchId}
                    </span>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Cancel Confirmation */}
          {confirmCancel && canCancel && (
            <div className="crq-cancel-confirm" role="alertdialog" aria-label="Cancel request">
              <strong>Cancel ticket #{job.ref}?</strong>
              <p>This request will be marked cancelled in your corporate history.</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="crq-btn-danger is-sm"
                  onClick={() => {
                    actions.cancelBooking(job.id, 'Cancelled from Corporate Portal')
                    setConfirmCancel(false)
                    onClose()
                  }}
                >
                  Confirm cancel
                </button>
                <button
                  type="button"
                  className="crq-btn-outline is-sm"
                  onClick={() => setConfirmCancel(false)}
                >
                  Keep request
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 7. Authorised Actions */}
        <footer className="crq-drawer-foot">
          <Link to="/client/complaints" className="crq-btn-outline" onClick={onClose}>
            <span>Raise complaint</span>
          </Link>
          {linkedInvoice && (
            <Link to="/client/invoices" className="crq-btn-primary" onClick={onClose}>
              <span>View invoice</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
          {canCancel && !confirmCancel && (
            <button
              type="button"
              className="crq-btn-danger-ghost"
              onClick={() => setConfirmCancel(true)}
            >
              Cancel request
            </button>
          )}
        </footer>
      </aside>
    </div>
  )
}
