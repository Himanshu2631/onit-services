import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, CalendarDays, Check, Copy, MapPin, X } from 'lucide-react'
import { formatShortDate } from '../../../utils/corporateComplaints'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import ComplaintProgressTimeline from './ComplaintProgressTimeline'
import { ComplaintStatusBadge } from './ComplaintTable'

async function copySafe(text) {
  if (!text) return false
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fallback below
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

export default function ComplaintDetailsDrawer({
  complaint,
  onClose,
  onViewRequest,
}) {
  const titleId = useId()
  const panelRef = useRef(null)
  const closeBtnRef = useRef(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setCopied(false)
  }, [complaint?.id])

  useEffect(() => {
    if (!complaint) return undefined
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
  }, [complaint, onClose])

  if (!complaint) return null

  const isResolved = complaint.status === 'resolved'
  const dateRaised = formatShortDate(complaint.createdAt)
  const resolvedDate = isResolved ? formatShortDate(complaint.updatedAt) : ''

  async function handleCopyId() {
    const ok = await copySafe(complaint.refLabel)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className="cc-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="cc-drawer-backdrop"
        aria-label="Close complaint details"
        onClick={onClose}
      />
      <aside className="cc-drawer-panel" ref={panelRef}>
        <header className="cc-drawer-head">
          <div className="min-w-0">
            <h2 id={titleId} className="cc-drawer-title">
              Complaint details
            </h2>
            <div className="cc-drawer-head-meta">
              <span className="cc-drawer-ref tabular-nums">{complaint.refLabel}</span>
              <ComplaintStatusBadge statusMeta={complaint.statusMeta} />
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="cc-drawer-close"
            aria-label="Close complaint details"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="cc-drawer-body">
          {/* Section 1: Related Service */}
          <section className="cc-drawer-section" aria-label="Related service">
            <h3 className="cc-drawer-sec-label">Related service</h3>
            <div className="cc-related-box">
              {complaint.serviceId && (
                <span className="cc-svc-thumb is-lg" aria-hidden="true">
                  <ServiceThumbnail
                    serviceId={complaint.serviceId}
                    size={38}
                    className="cc-svc-img is-lg"
                    fallbackClassName="cc-svc-fallback"
                  />
                </span>
              )}
              <div className="cc-related-body">
                <strong>{complaint.serviceName || 'Service request'}</strong>
                {complaint.jobRef && (
                  <span className="tabular-nums cc-related-ref">#{complaint.jobRef}</span>
                )}
                {complaint.siteName && (
                  <span className="cc-related-meta">
                    <MapPin size={13} aria-hidden="true" />
                    <span>{complaint.siteName}</span>
                  </span>
                )}
                {complaint.job?.scheduledDate && (
                  <span className="cc-related-meta tabular-nums">
                    <CalendarDays size={13} aria-hidden="true" />
                    <span>{complaint.job.scheduledDate}</span>
                  </span>
                )}
              </div>
            </div>

            {complaint.job && (
              <button
                type="button"
                className="cc-inline-link"
                onClick={() => onViewRequest?.(complaint.job)}
              >
                <span>View service request</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </section>

          {/* Section 2: Reported Issue */}
          <section className="cc-drawer-section" aria-label="Reported issue">
            <h3 className="cc-drawer-sec-label">Reported issue</h3>
            <div className="cc-issue-meta">
              <span className="cc-cat-pill">{complaint.category}</span>
              {dateRaised && (
                <span className="cc-date-cell tabular-nums">Raised {dateRaised}</span>
              )}
            </div>
            <p className="cc-issue-desc">{complaint.description}</p>
          </section>

          {/* Section 3: Resolution Progress */}
          <section className="cc-drawer-section" aria-label="Resolution progress">
            <h3 className="cc-drawer-sec-label">Resolution progress</h3>
            <ComplaintProgressTimeline complaint={complaint} />
          </section>

          {/* Section 4: Resolution Details (when resolved) */}
          {isResolved && (
            <section className="cc-drawer-section" aria-label="Resolution details">
              <h3 className="cc-drawer-sec-label">Resolution details</h3>
              <div className="cc-resolution-box">
                <strong>Marked resolved</strong>
                {resolvedDate && (
                  <span className="tabular-nums cc-date-cell">{resolvedDate}</span>
                )}
                {complaint.resolutionRemarks ? (
                  <p>{complaint.resolutionRemarks}</p>
                ) : (
                  <p className="is-muted">No additional resolution remarks recorded.</p>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Section 5: Supported Actions */}
        <footer className="cc-drawer-foot">
          <button type="button" className="cc-btn-outline" onClick={handleCopyId}>
            {copied ? (
              <>
                <Check size={15} aria-hidden="true" />
                <span>ID copied</span>
              </>
            ) : (
              <>
                <Copy size={15} aria-hidden="true" />
                <span>Copy complaint ID</span>
              </>
            )}
          </button>

          {complaint.job && (
            <button
              type="button"
              className="cc-btn-primary"
              onClick={() => onViewRequest?.(complaint.job)}
            >
              <span>View request</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
        </footer>
      </aside>
    </div>
  )
}
