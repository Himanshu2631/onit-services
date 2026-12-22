import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Check, Clock, Copy, ShieldCheck, ShieldOff, X } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { StatusBadge } from '../../common/DashboardUI'
import WarrantyTimeline from './WarrantyTimeline'

export default function WarrantyDetailsDrawer({ row, onClose, onViewTicket }) {
  const titleId = useId()
  const closeRef = useRef(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!row) return undefined
    setCopied(false)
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
  }, [row, onClose])

  if (!row) return null

  const refLabel = `#${row.job.ref}`
  const isIn = row.status === 'in_warranty'
  const isOut = row.status === 'out_of_warranty'
  const Icon = isIn ? ShieldCheck : isOut ? ShieldOff : Clock
  const tone = isIn ? 'is-in' : isOut ? 'is-out' : 'is-pending'

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(refLabel)
    } catch {
      /* clipboard may be restricted */
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <div className="owm-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="owm-drawer-backdrop"
        aria-label="Close warranty details"
        onClick={onClose}
      />
      <aside className="owm-drawer-panel">
        <header className="owm-drawer-head">
          <div>
            <h2 id={titleId} className="owm-drawer-title">
              Warranty details
            </h2>
            <div className="owm-drawer-meta">
              <strong className="tabular-nums">{refLabel}</strong>
              <button type="button" className="owm-copy-btn" onClick={handleCopy}>
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="owm-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="owm-drawer-body">
          {/* Section 1: Product Information */}
          <section className="owm-d-card">
            <span className="owm-d-label">Product information</span>
            <div className="owm-prod-cell">
              <span className="owm-thumb is-lg" aria-hidden="true">
                <ServiceThumbnail
                  serviceId={row.job.serviceId}
                  size={30}
                  className="owm-thumb-img"
                  fallbackClassName="owm-thumb-fallback"
                />
              </span>
              <div>
                <strong>{row.productName}</strong>
                <small className="tabular-nums">
                  {row.productSku ? `${row.productSku} · ` : ''}
                  {row.categoryName}
                </small>
                {row.job.serialNumber && (
                  <small className="tabular-nums">Serial: {row.job.serialNumber}</small>
                )}
              </div>
            </div>
          </section>

          {/* Section 2: Warranty Status Panel */}
          <section className={`owm-d-status ${tone}`}>
            <div className="owm-d-status-top">
              <Icon size={20} aria-hidden="true" />
              <strong>{row.statusLabel}</strong>
            </div>
            <dl className="owm-d-dl">
              <div>
                <dt>Purchase date</dt>
                <dd className="tabular-nums">{row.purchaseDateText}</dd>
              </div>
              <div>
                <dt>Warranty duration</dt>
                <dd className="tabular-nums">{row.warrantyPeriodText}</dd>
              </div>
              <div>
                <dt>Warranty expiry</dt>
                <dd className="tabular-nums">{row.expiryText}</dd>
              </div>
              <div>
                <dt>Service request date</dt>
                <dd className="tabular-nums">{row.requestDateText}</dd>
              </div>
              <div>
                <dt>Assessment source</dt>
                <dd>{row.assessmentSource}</dd>
              </div>
            </dl>
          </section>

          {/* Section 3: Visual Warranty Timeline (only when real dates exist) */}
          {row.hasPurchaseDate && row.expiresAt && row.requestDateMs && (
            <section className="owm-d-card">
              <span className="owm-d-label">Warranty timeline</span>
              <WarrantyTimeline
                purchaseDate={row.purchaseDateRaw}
                requestDateMs={row.requestDateMs}
                expiresAt={row.expiresAt}
              />
            </section>
          )}

          {/* Section 4: Assessment Reason */}
          <section className="owm-d-card">
            <span className="owm-d-label">Assessment reason</span>
            <p className="owm-d-text">{row.reasonText}</p>
            {row.isLegacyMetadata && (
              <p className="owm-d-legacy">
                Warranty status was recorded with the original service request. Purchase date is
                unavailable.
              </p>
            )}
          </section>

          {/* Section 5: Related Service Ticket */}
          <section className="owm-d-card">
            <span className="owm-d-label">Related service ticket</span>
            <dl className="owm-d-dl">
              <div>
                <dt>Ticket reference</dt>
                <dd className="tabular-nums">{refLabel}</dd>
              </div>
              <div>
                <dt>Service type</dt>
                <dd>{row.job.serviceType || 'Repair'}</dd>
              </div>
              <div>
                <dt>Ticket status</dt>
                <dd><StatusBadge status={row.job.status} /></dd>
              </div>
              {row.providerName && (
                <div>
                  <dt>Assigned technician</dt>
                  <dd>{row.providerName}</dd>
                </div>
              )}
            </dl>
            <button
              type="button"
              className="owm-d-cta"
              onClick={() => onViewTicket(row.job)}
            >
              <span>View service ticket</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </section>

          {/* Section 6: Important Warranty Information */}
          <p className="owm-d-disclaimer">
            Manufacturer warranty eligibility is separate from the 30-day repeat-service review
            window. Repair and replacement coverage remains subject to applicable terms and
            inspection.
          </p>
        </div>
      </aside>
    </div>
  )
}
