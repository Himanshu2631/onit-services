import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Copy, X } from 'lucide-react'
import { formatDurationHm, formatInrExact, formatShortDate } from '../../../utils/oemTickets'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { StatusPill, WarrantyPill } from './TicketTable'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'activity', label: 'Activity' },
  { id: 'warranty', label: 'Warranty' },
  { id: 'billing', label: 'Parts & Billing' },
]

const LIFECYCLE_STAGES = [
  { key: 'requested', label: 'Ticket created' },
  { key: 'under_review', label: 'Under review' },
  { key: 'assigned', label: 'Technician assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in_progress', label: 'Service in progress' },
  { key: 'completed', label: 'Completed' },
]

function formatDateTime(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return null
  return new Date(ts).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function TicketDetailsDrawer({
  row,
  initialTab = 'overview',
  onClose,
}) {
  const titleId = useId()
  const closeRef = useRef(null)
  const [activeTab, setActiveTab] = useState(initialTab)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setActiveTab(initialTab)
  }, [initialTab, row?.id])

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

  const { job, tat, warrantyRecord, usedParts, invoiceInfo } = row
  const refLabel = `#${job.ref}`
  const reachedIdx = Math.max(0, LIFECYCLE_STAGES.findIndex((s) => s.key === job.status))

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(refLabel)
    } catch {
      /* restricted clipboard */
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <div className="otk-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="otk-drawer-backdrop"
        aria-label="Close service ticket details"
        onClick={onClose}
      />

      <aside className="otk-drawer-panel">
        <header className="otk-drawer-head">
          <div>
            <h2 id={titleId} className="otk-drawer-title">
              Service ticket
            </h2>
            <div className="otk-drawer-meta">
              <strong className="tabular-nums">{refLabel}</strong>
              <button type="button" className="otk-copy-btn" onClick={handleCopy}>
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <StatusPill tone={row.statusTone} label={row.statusLabel} />
              <span className={`otk-prio-pill is-${row.priority.toLowerCase()}`}>
                {row.priority}
              </span>
            </div>
          </div>

          <button
            ref={closeRef}
            type="button"
            className="otk-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {/* Compact Dark Teal Product Identity Banner */}
        <div className="otk-d-hero">
          <span className="otk-d-hero-thumb" aria-hidden="true">
            <ServiceThumbnail
              serviceId={job.serviceId}
              size={34}
              className="otk-thumb-img"
              fallbackClassName="otk-thumb-fallback"
            />
          </span>
          <div className="otk-d-hero-info">
            <strong>{row.productSku || row.categoryName}</strong>
            <small className="tabular-nums">
              {row.serviceType}
              {job.serialNumber ? ` · Serial: ${job.serialNumber}` : ''}
            </small>
            <div className="otk-d-hero-tags">
              <WarrantyPill warrantyKey={row.warrantyKey} label={row.warrantyLabel} />
              <span className={`otk-d-hero-tat tabular-nums`}>{row.tatBadge.text}</span>
            </div>
          </div>
        </div>

        {/* 4 Drawer Tabs */}
        <div className="otk-d-tabs" role="tablist" aria-label="Ticket details sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={'otk-d-tab' + (activeTab === t.id ? ' is-active' : '')}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="otk-drawer-body">
          {activeTab === 'overview' && (
            <>
              <section className="otk-d-card">
                <span className="otk-d-label">Product information</span>
                <dl className="otk-d-dl">
                  <div><dt>Product name</dt><dd>{row.productName}</dd></div>
                  <div><dt>Model number</dt><dd className="tabular-nums">{row.productSku || '—'}</dd></div>
                  <div><dt>Serial number</dt><dd className="tabular-nums">{job.serialNumber || 'Not recorded'}</dd></div>
                  <div><dt>Category</dt><dd>{row.categoryName}</dd></div>
                </dl>
              </section>

              <section className="otk-d-card">
                <span className="otk-d-label">Service information</span>
                <dl className="otk-d-dl">
                  <div><dt>Service type</dt><dd>{row.serviceType}</dd></div>
                  <div><dt>Priority</dt><dd>{row.priority}</dd></div>
                  <div><dt>Created</dt><dd className="tabular-nums">{formatDateTime(job.createdAt) || '—'}</dd></div>
                  {job.scheduledDate && (
                    <div><dt>Scheduled</dt><dd>{job.scheduledDate}{job.scheduledSlot ? ` · ${job.scheduledSlot}` : ''}</dd></div>
                  )}
                </dl>
                {job.description && <p className="otk-d-desc">{job.description}</p>}
              </section>

              <section className="otk-d-card">
                <span className="otk-d-label">Customer &amp; location</span>
                <dl className="otk-d-dl">
                  <div><dt>Customer</dt><dd>{job.customerName || '—'}</dd></div>
                  <div><dt>Location</dt><dd>{job.siteLabel || '—'}</dd></div>
                  <div><dt>PIN code</dt><dd className="tabular-nums">{job.pincode}</dd></div>
                </dl>
              </section>

              <section className="otk-d-card">
                <span className="otk-d-label">Assigned technician</span>
                {row.providerName ? (
                  <div className="otk-tech-cell">
                    <span className="otk-avatar is-lg" aria-hidden="true">{row.providerInitials}</span>
                    <div>
                      <strong>{row.providerName}</strong>
                      <small>{row.categoryName} service professional</small>
                    </div>
                  </div>
                ) : (
                  <div className="otk-d-unassigned">
                    <p>No technician assigned yet.</p>
                    <Link to="/oem/allocation" className="otk-d-link">
                      <span>Find eligible technician</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === 'activity' && (
            <>
              <section className="otk-d-card">
                <span className="otk-d-label">Ticket lifecycle</span>
                {job.status === 'cancelled' ? (
                  <p className="otk-d-desc">This ticket was cancelled.</p>
                ) : (
                  <ol className="otk-timeline">
                    {LIFECYCLE_STAGES.map((stage, idx) => {
                      const done = idx < reachedIdx || (job.status === 'completed' && idx === reachedIdx)
                      const curr = idx === reachedIdx && job.status !== 'completed'
                      let ts = null
                      if (stage.key === 'requested') ts = formatDateTime(job.createdAt)
                      if (stage.key === 'completed' && job.status === 'completed') ts = formatDateTime(job.completedAt)
                      return (
                        <li
                          key={stage.key}
                          className={'otk-tl-step' + (done ? ' is-done' : '') + (curr ? ' is-current' : '')}
                        >
                          <span className="otk-tl-dot">{done ? <Check size={11} /> : idx + 1}</span>
                          <div>
                            <strong>{stage.label}</strong>
                            {ts && <small className="tabular-nums">{ts}</small>}
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                )}
              </section>

              <section className="otk-d-card">
                <span className="otk-d-label">Turnaround summary</span>
                <dl className="otk-d-dl">
                  <div><dt>TAT target</dt><dd className="tabular-nums">{tat.targetHours ? `${tat.targetHours}h` : '—'}</dd></div>
                  <div><dt>Elapsed time</dt><dd className="tabular-nums">{formatDurationHm(tat.elapsedHours)}</dd></div>
                  <div><dt>Status</dt><dd className="tabular-nums">{row.tatBadge.text}</dd></div>
                  {tat.deadlineAt && (
                    <div><dt>Deadline</dt><dd className="tabular-nums">{formatDateTime(tat.deadlineAt)}</dd></div>
                  )}
                </dl>
                <Link to="/oem/tat" className="otk-d-link">
                  <span>View TAT monitoring</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </section>
            </>
          )}

          {activeTab === 'warranty' && (
            <section className="otk-d-card">
              <span className="otk-d-label">Warranty assessment</span>
              <WarrantyPill warrantyKey={row.warrantyKey} label={row.warrantyLabel} />
              <dl className="otk-d-dl">
                <div><dt>Purchase date</dt><dd className="tabular-nums">{warrantyRecord?.purchaseDateText || 'Not recorded'}</dd></div>
                <div><dt>Warranty duration</dt><dd className="tabular-nums">{warrantyRecord?.warrantyPeriodText || '—'}</dd></div>
                <div><dt>Warranty expiry</dt><dd className="tabular-nums">{warrantyRecord?.expiryText || '—'}</dd></div>
                <div><dt>Request date</dt><dd className="tabular-nums">{warrantyRecord?.requestDateText || '—'}</dd></div>
                <div><dt>Source</dt><dd>{warrantyRecord?.assessmentSource || '—'}</dd></div>
              </dl>
              <p className="otk-d-desc">{warrantyRecord?.reasonText}</p>
              <small className="otk-d-note">
                Manufacturer warranty eligibility is separate from the 30-day repeat-service review
                window. In-warranty status does not automatically guarantee free repairs or parts.
              </small>
              <Link to="/oem/warranty" className="otk-d-link">
                <span>View warranty details</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </section>
          )}

          {activeTab === 'billing' && (
            <>
              <section className="otk-d-card">
                <span className="otk-d-label">Parts used ({usedParts.length})</span>
                {usedParts.length === 0 ? (
                  <p className="otk-d-muted">No parts recorded for this ticket.</p>
                ) : (
                  <ul className="otk-parts-list">
                    {usedParts.map((p) => (
                      <li key={p.id}>
                        <div>
                          <strong>{p.partName}</strong>
                          <small className="tabular-nums">
                            Qty {p.quantity} × {formatInrExact(p.unitCost)}
                          </small>
                        </div>
                        <strong className="tabular-nums">{formatInrExact(p.totalCost)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
                <Link to="/oem/parts" className="otk-d-link">
                  <span>View parts &amp; materials</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </section>

              <section className="otk-d-card">
                <span className="otk-d-label">Invoice information</span>
                {!invoiceInfo ? (
                  <p className="otk-d-muted">No invoice issued yet.</p>
                ) : (
                  <dl className="otk-d-dl">
                    <div><dt>Invoice ref</dt><dd className="tabular-nums">{invoiceInfo.refLabel}</dd></div>
                    <div><dt>Service charge</dt><dd className="tabular-nums">{formatInrExact(invoiceInfo.serviceCharge)}</dd></div>
                    <div><dt>Parts charge</dt><dd className="tabular-nums">{formatInrExact(invoiceInfo.partsCost)}</dd></div>
                    <div className="is-emph"><dt>Total invoice</dt><dd className="tabular-nums">{formatInrExact(invoiceInfo.totalAmount)}</dd></div>
                    <div><dt>Status</dt><dd>{invoiceInfo.displayStatus.charAt(0).toUpperCase() + invoiceInfo.displayStatus.slice(1)}</dd></div>
                    {invoiceInfo.dueDate && (
                      <div><dt>Due date</dt><dd className="tabular-nums">{formatShortDate(invoiceInfo.dueDate)}</dd></div>
                    )}
                  </dl>
                )}
                <Link to="/oem/invoices" className="otk-d-link">
                  <span>View invoice</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </section>
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
