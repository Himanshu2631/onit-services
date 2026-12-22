import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Copy, Wrench, X } from 'lucide-react'
import { formatDurationHm } from '../../../utils/oemTat'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { StatusBadge } from '../../common/DashboardUI'

const LIFECYCLE_STAGES = [
  { key: 'requested', label: 'Ticket created' },
  { key: 'assigned', label: 'Technician assigned' },
  { key: 'accepted', label: 'Request accepted' },
  { key: 'in_progress', label: 'Service in progress' },
  { key: 'completed', label: 'Service completed' },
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

function StatePill({ state, label }) {
  const tone =
    state === 'overdue'
      ? 'is-overdue'
      : state === 'at_risk' || state === 'resolved_late'
        ? 'is-amber'
        : state === 'resolved_within_target' || state === 'on_track'
          ? 'is-teal'
          : 'is-muted'
  return <span className={`otat-state-pill ${tone}`}>{label}</span>
}

export default function TATDetailsDrawer({ row, onClose, onViewTicket }) {
  const titleId = useId()
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!row) return undefined
    setCopied(false)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 25)

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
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
  }, [row, onClose])

  if (!row) return null

  const { job, tat } = row
  const refLabel = `#${job.ref}`
  const reachedIdx =
    job.status === 'under_review'
      ? 0
      : Math.max(
          0,
          LIFECYCLE_STAGES.findIndex((s) => s.key === job.status),
        )

  async function handleCopyRef() {
    try {
      await navigator.clipboard?.writeText(refLabel)
    } catch {
      /* clipboard may be restricted */
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <div className="otat-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="otat-drawer-backdrop"
        aria-label="Close turnaround details"
        onClick={onClose}
      />
      <aside className="otat-drawer-panel" ref={panelRef}>
        <header className="otat-drawer-head">
          <div className="min-w-0">
            <h2 id={titleId} className="otat-drawer-title">
              Turnaround details
            </h2>
            <div className="otat-drawer-meta">
              <strong className="tabular-nums">{refLabel}</strong>
              <button
                type="button"
                className="otat-copy-btn"
                aria-label={`Copy ticket reference ${refLabel}`}
                onClick={handleCopyRef}
              >
                {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <StatePill state={tat.state} label={tat.label} />
            </div>
          </div>

          <button
            ref={closeRef}
            type="button"
            className="otat-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="otat-drawer-body">
          {/* Section 1: Product & Service */}
          <section className="otat-d-card">
            <span className="otat-d-label">Product and service</span>
            <div className="otat-d-prod">
              <span className="otat-thumb is-lg" aria-hidden="true">
                <ServiceThumbnail
                  serviceId={job.serviceId}
                  size={30}
                  className="otat-thumb-img"
                  fallbackClassName="otat-thumb-fallback"
                />
              </span>
              <div className="min-w-0">
                <strong>{row.productName}</strong>
                <small>
                  {row.productSku ? `${row.productSku} · ` : ''}
                  {job.serviceType || 'Repair'}
                </small>
                <div className="otat-d-badges">
                  <span className={`otat-prio is-${row.priority.toLowerCase()}`}>
                    {row.priority}
                  </span>
                  <StatusBadge status={job.status} />
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Turnaround Summary */}
          <section className="otat-d-card">
            <span className="otat-d-label">Turnaround summary</span>
            <dl className="otat-d-summary">
              <div>
                <dt>Target time</dt>
                <dd className="tabular-nums">
                  {tat.targetHours ? `${tat.targetHours}h` : '—'}
                </dd>
              </div>
              <div>
                <dt>{row.isCompleted ? 'Final turnaround' : 'Elapsed time'}</dt>
                <dd className="tabular-nums">{formatDurationHm(tat.elapsedHours)}</dd>
              </div>
              <div>
                <dt>
                  {tat.state === 'overdue'
                    ? 'Exceeded by'
                    : tat.state === 'resolved_late'
                      ? 'Resolved late by'
                      : 'Time remaining'}
                </dt>
                <dd
                  className={
                    'tabular-nums ' +
                    (tat.state === 'overdue'
                      ? 'is-overdue-txt'
                      : tat.state === 'resolved_late' || tat.state === 'at_risk'
                        ? 'is-amber-txt'
                        : 'is-teal-txt')
                  }
                >
                  {tat.state === 'overdue' || tat.state === 'resolved_late'
                    ? formatDurationHm(tat.overdueHours)
                    : tat.state === 'resolved_within_target'
                      ? 'Within target'
                      : tat.remainingHours > 0
                        ? formatDurationHm(tat.remainingHours)
                        : '—'}
                </dd>
              </div>
              <div>
                <dt>Allowance used</dt>
                <dd className="tabular-nums">
                  {row.consumptionPct !== null ? `${row.consumptionPct}%` : '—'}
                </dd>
              </div>
            </dl>
            {tat.deadlineAt && (
              <p className="otat-d-deadline tabular-nums">
                Calculated deadline: <strong>{formatDateTime(tat.deadlineAt)}</strong>
              </p>
            )}
          </section>

          {/* Section 3: Assigned Professional */}
          <section className="otat-d-card">
            <span className="otat-d-label">Assigned professional</span>
            {row.providerName ? (
              <div className="otat-d-tech">
                <span className="otat-avatar is-lg" aria-hidden="true">
                  {row.providerInitials}
                </span>
                <div>
                  <strong>{row.providerName}</strong>
                  <small>
                    {row.provider?.availability
                      ? `Availability: ${row.provider.availability}`
                      : 'Assigned OEM technician'}
                    {job.assignedAt ? ` · Assigned ${formatDateTime(job.assignedAt)}` : ''}
                  </small>
                </div>
              </div>
            ) : (
              <p className="otat-d-muted">
                <Wrench size={14} aria-hidden="true" />
                <span>Awaiting assignment</span>
              </p>
            )}
          </section>

          {/* Section 4: Service Activity Timeline */}
          <section className="otat-d-card">
            <span className="otat-d-label">Service activity timeline</span>
            <ol className="otat-timeline">
              {LIFECYCLE_STAGES.map((stage, idx) => {
                const done = idx < reachedIdx || (job.status === 'completed' && idx === reachedIdx)
                const curr = idx === reachedIdx && job.status !== 'completed'
                let ts = null
                if (stage.key === 'requested') ts = formatDateTime(job.createdAt)
                if (stage.key === 'completed' && job.status === 'completed') ts = formatDateTime(job.completedAt)
                return (
                  <li
                    key={stage.key}
                    className={'otat-tl-step' + (done ? ' is-done' : '') + (curr ? ' is-current' : '')}
                  >
                    <span className="otat-tl-dot">{done ? <Check size={11} /> : idx + 1}</span>
                    <div>
                      <strong>{stage.label}</strong>
                      {ts && <small className="tabular-nums">{ts}</small>}
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>

          {/* Section 5: Delay Information (honest only) */}
          <section className="otat-d-card">
            <span className="otat-d-label">Delay information</span>
            {job.delayReason ? (
              <p className="otat-d-text">{job.delayReason}</p>
            ) : (
              <p className="otat-d-muted">No recorded delay reason on this ticket.</p>
            )}
            {row.linkedParts.length > 0 && (
              <p className="otat-d-parts-note tabular-nums">
                Linked spare parts records: {row.linkedParts.length}{' '}
                {row.linkedParts.length === 1 ? 'entry' : 'entries'} (shown for reference only;
                not assumed as the cause of delay).
              </p>
            )}
          </section>

          {/* Section 6: Contextual Actions */}
          <nav className="otat-d-actions" aria-label="Related OEM modules">
            <button
              type="button"
              className="otat-d-action-link"
              onClick={() => onViewTicket(job)}
            >
              <span>View service ticket</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
            <Link to="/oem/allocation" className="otat-d-action-link">
              <span>View technician allocation</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link to="/oem/parts" className="otat-d-action-link">
              <span>View parts details</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </aside>
    </div>
  )
}
