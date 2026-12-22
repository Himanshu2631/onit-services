import { Fragment, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flag,
  MoreVertical,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react'
import {
  buildPaginationItems,
  formatCompactSchedule,
  REQUEST_FLOW_STEPS,
  getRequestProgressIndex,
} from '../../../utils/corporateRequests'
import { formatDurationHm, formatShortDate } from '../../../utils/oemTickets'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export function WarrantyPill({ warrantyKey, label }) {
  const Icon =
    warrantyKey === 'in_warranty'
      ? ShieldCheck
      : warrantyKey === 'out_of_warranty'
        ? ShieldOff
        : Clock
  const cls =
    warrantyKey === 'in_warranty'
      ? 'is-in'
      : warrantyKey === 'out_of_warranty'
        ? 'is-out'
        : 'is-pending'
  const shortLabel = warrantyKey === 'out_of_warranty' ? 'Non-warranty' : warrantyKey === 'pending_verification' ? 'Pending check' : label
  return (
    <span className={`otk-wty-pill ${cls}`} title={label}>
      <Icon size={12} aria-hidden="true" />
      <span>{shortLabel}</span>
    </span>
  )
}

export function StatusPill({ tone, label }) {
  return (
    <span className={`otk-status-pill is-${tone}`}>
      <span className="otk-status-dot" aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}

function PriorityFlag({ priority }) {
  if (priority !== 'Urgent' && priority !== 'High') return null
  const label = priority === 'Urgent' ? 'Urgent priority' : 'High priority'
  return (
    <span
      className={'otk-flag-icon ' + (priority === 'Urgent' ? 'is-urgent' : 'is-high')}
      title={label}
      aria-label={label}
    >
      <Flag size={13} strokeWidth={2.3} aria-hidden="true" />
    </span>
  )
}

function OemProgressTrack({ job }) {
  if (job.status === 'cancelled') {
    return (
      <div className="otk-inline-cancelled">
        <strong>Ticket cancelled</strong>
        {job.cancelReason && <span> — {job.cancelReason}</span>}
      </div>
    )
  }

  const reachedIdx = getRequestProgressIndex(job.status)
  const isCompleted = job.status === 'completed'

  return (
    <ol className="otk-inline-track" aria-label="Ticket lifecycle progress">
      {REQUEST_FLOW_STEPS.map((step, idx) => {
        const done = idx < reachedIdx || (isCompleted && idx === reachedIdx)
        const current = idx === reachedIdx && !isCompleted
        const label = idx === 0 && job.status === 'under_review' ? 'Under review' : step.label
        return (
          <li
            key={step.key}
            className={'otk-it-step' + (done ? ' is-done' : current ? ' is-current' : '')}
            aria-current={current ? 'step' : undefined}
          >
            <span className="otk-it-dot" aria-hidden="true">
              {done ? <Check size={11} strokeWidth={3} /> : current ? <span className="otk-it-core" /> : null}
            </span>
            <span className="otk-it-label">{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

function ExpandedTicketPanel({ row }) {
  const { job, tat, warrantyRecord } = row
  const scheduleText = formatCompactSchedule(job.scheduledDate, job.scheduledSlot)
  const createdText = job.createdAt ? formatShortDate(job.createdAt) : '—'
  const targetText = tat?.targetHours ? `${tat.targetHours}h target` : '—'
  const elapsedText = typeof tat?.elapsedHours === 'number' ? formatDurationHm(tat.elapsedHours) : '—'
  const remainingOrOverdue =
    tat?.state === 'overdue' && tat.overdueHours > 0
      ? `${formatDurationHm(tat.overdueHours)} overdue`
      : tat?.remainingHours > 0
        ? `${formatDurationHm(tat.remainingHours)} remaining`
        : row.tatShort?.text || '—'

  return (
    <div className="otk-expand-panel">
      <div className="otk-expand-grid">
        <div>
          <span className="otk-exp-label">Product / Model</span>
          <strong className="otk-exp-val">{row.productName || row.categoryName}</strong>
          <small className="otk-exp-note tabular-nums">
            {[row.productSku, job.serialNumber ? `SN: ${job.serialNumber}` : ''].filter(Boolean).join(' · ') || '—'}
          </small>
        </div>

        <div>
          <span className="otk-exp-label">Ticket &amp; Service</span>
          <strong className="otk-exp-val tabular-nums">#{job.ref} · {row.serviceType}</strong>
          {job.description && <small className="otk-exp-note">{job.description}</small>}
        </div>

        <div>
          <span className="otk-exp-label">Location</span>
          <strong className="otk-exp-val">{job.siteLabel || '—'}</strong>
          {job.pincode && <small className="otk-exp-note tabular-nums">PIN {job.pincode}</small>}
        </div>

        <div>
          <span className="otk-exp-label">Schedule</span>
          <strong className="otk-exp-val tabular-nums">{scheduleText}</strong>
          <small className="otk-exp-note tabular-nums">Created {createdText}</small>
        </div>

        <div>
          <span className="otk-exp-label">Priority &amp; Technician</span>
          <strong className="otk-exp-val">
            {row.priority} · {row.providerName || 'Unassigned'}
          </strong>
        </div>

        <div>
          <span className="otk-exp-label">Warranty</span>
          <strong className="otk-exp-val">{row.warrantyLabel}</strong>
          {warrantyRecord?.reason && (
            <small className="otk-exp-note">{warrantyRecord.reason}</small>
          )}
        </div>

        <div>
          <span className="otk-exp-label">Turnaround (TAT)</span>
          <strong className="otk-exp-val tabular-nums">{remainingOrOverdue}</strong>
          <small className="otk-exp-note tabular-nums">
            {targetText} · Elapsed {elapsedText}
          </small>
        </div>
      </div>

      <div className="otk-exp-progress-wrap">
        <OemProgressTrack job={job} />
      </div>
    </div>
  )
}

function RowMenu({ row, onOpenTab }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(`#${row.job.ref}`)
    } catch {
      /* restricted clipboard */
    }
    setCopied(true)
    window.setTimeout(() => {
      setCopied(false)
      setOpen(false)
    }, 800)
  }

  return (
    <div className="otk-menu-wrap" ref={wrapRef} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="otk-menu-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More actions for #${row.job.ref}`}
        onClick={() => setOpen((v) => !v)}
      >
        <MoreVertical size={15} aria-hidden="true" />
      </button>

      {open && (
        <div className="otk-menu-pop" role="menu">
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onOpenTab(row, 'overview') }}>
            View ticket
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onOpenTab(row, 'activity') }}>
            View TAT details
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onOpenTab(row, 'warranty') }}>
            View warranty
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onOpenTab(row, 'billing') }}>
            View parts &amp; billing
          </button>
          {row.isUnassigned && (
            <Link to="/oem/allocation" className="otk-menu-link" role="menuitem" onClick={() => setOpen(false)}>
              Allocate technician
            </Link>
          )}
          <button type="button" role="menuitem" onClick={handleCopy}>
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? 'Copied!' : 'Copy reference'}</span>
          </button>
        </div>
      )}
    </div>
  )
}

export default function TicketTable({
  rows = [],
  totalCount = 0,
  page = 1,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  onSelectRow,
}) {
  const [expandedId, setExpandedId] = useState('')
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const safePage = Math.min(page, totalPages)
  const startIdx = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1
  const endIdx = Math.min(totalCount, safePage * pageSize)
  const paginationItems = buildPaginationItems(safePage, totalPages)

  useEffect(() => {
    setExpandedId('')
  }, [safePage, pageSize])

  if (totalCount === 0) {
    return (
      <div className="otk-empty-box" role="status">
        <h3>No tickets match your current filters.</h3>
        <p>Try clearing your search query or switching to another status tab.</p>
      </div>
    )
  }

  return (
    <div className="otk-table-section">
      <div className="otk-table-card">
        <div className="otk-table-wrap">
          <table className="otk-table otk-table-compact">
            <thead>
              <tr>
                <th scope="col">Product / Ticket</th>
                <th scope="col">Service / Location</th>
                <th scope="col">Technician</th>
                <th scope="col">Warranty</th>
                <th scope="col">Status / TAT</th>
                <th scope="col" className="is-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const isExpanded = expandedId === row.id
                const isTrackable = ['in_progress', 'accepted', 'assigned'].includes(row.status)
                const tatInfo = row.tatShort || row.tatBadge

                return (
                  <Fragment key={row.id}>
                    <tr
                      className={
                        'otk-table-row otk-row-compact' +
                        (row.isUrgentAttention ? ' is-urgent-row' : '') +
                        (isExpanded ? ' is-expanded' : '')
                      }
                      onClick={() => setExpandedId((prev) => (prev === row.id ? '' : row.id))}
                    >
                      <td>
                        <div className="otk-prod-cell">
                          <button
                            type="button"
                            className="otk-expand-btn"
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} details for #${row.job.ref}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              setExpandedId((prev) => (prev === row.id ? '' : row.id))
                            }}
                          >
                            <ChevronDown
                              size={15}
                              className={'otk-expand-chev' + (isExpanded ? ' is-open' : '')}
                              aria-hidden="true"
                            />
                          </button>
                          <span className="otk-thumb otk-thumb-compact" aria-hidden="true">
                            <ServiceThumbnail
                              serviceId={row.job.serviceId}
                              size={30}
                              className="otk-thumb-img otk-thumb-img-compact"
                              fallbackClassName="otk-thumb-fallback"
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="otk-sku-row">
                              <strong
                                className="otk-sku truncate"
                                title={row.job.serialNumber ? `Serial: ${row.job.serialNumber}` : undefined}
                              >
                                {row.productSku || row.categoryName}
                              </strong>
                              <PriorityFlag priority={row.priority} />
                            </div>
                            <small className="otk-sub-ref tabular-nums">#{row.job.ref}</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <strong className="otk-svc-type">{row.serviceType}</strong>
                        <small className="otk-loc tabular-nums">
                          {row.job.siteLabel ? `${row.job.siteLabel.split('—')[0].trim()} · ` : ''}
                          {row.job.pincode}
                        </small>
                      </td>

                      <td onClick={(e) => row.isUnassigned && e.stopPropagation()}>
                        {row.providerName ? (
                          <div className="otk-tech-cell">
                            <span className="otk-avatar otk-avatar-compact" aria-hidden="true">
                              {row.providerInitials}
                            </span>
                            <span className="otk-tech-name truncate">{row.providerName}</span>
                          </div>
                        ) : (
                          <div className="otk-unassigned-cell">
                            <span className="otk-unassigned-lbl">Unassigned</span>
                            <Link to="/oem/allocation" className="otk-assign-link">
                              Assign →
                            </Link>
                          </div>
                        )}
                      </td>

                      <td>
                        <WarrantyPill warrantyKey={row.warrantyKey} label={row.warrantyLabel} />
                      </td>

                      <td>
                        <div className="otk-status-tat">
                          <StatusPill tone={row.statusTone} label={row.statusLabel} />
                          {tatInfo?.text && (
                            <small className={`otk-tat-sub is-${tatInfo.tone} tabular-nums`}>
                              {tatInfo.text}
                            </small>
                          )}
                        </div>
                      </td>

                      <td className="is-right" onClick={(e) => e.stopPropagation()}>
                        <div className="otk-actions-wrap">
                          <button
                            type="button"
                            className="otk-action-link"
                            onClick={(e) => onSelectRow(row, 'overview', e.currentTarget)}
                          >
                            <span>{isTrackable ? 'Track' : 'Details'}</span>
                            <ArrowRight size={13} aria-hidden="true" />
                          </button>
                          <RowMenu row={row} onOpenTab={(r, tab) => onSelectRow(r, tab)} />
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="otk-expand-row">
                        <td colSpan={6}>
                          <ExpandedTicketPanel row={row} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Compact Expandable Cards */}
        <ul className="otk-mobile-list" aria-label="Service tickets">
          {rows.map((row) => {
            const isExpanded = expandedId === row.id
            const isTrackable = ['in_progress', 'accepted', 'assigned'].includes(row.status)
            const tatInfo = row.tatShort || row.tatBadge

            return (
              <li key={row.id} className={'otk-mob-card' + (row.isUrgentAttention ? ' is-urgent-row' : '')}>
                <div className="otk-mob-top">
                  <div className="otk-prod-cell min-w-0">
                    <span className="otk-thumb otk-thumb-compact" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={row.job.serviceId}
                        size={28}
                        className="otk-thumb-img otk-thumb-img-compact"
                        fallbackClassName="otk-thumb-fallback"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="otk-sku-row">
                        <strong className="otk-sku truncate">{row.productSku || row.categoryName}</strong>
                        <PriorityFlag priority={row.priority} />
                      </div>
                      <small className="otk-sub-ref tabular-nums">
                        #{row.job.ref} · {row.serviceType}
                      </small>
                    </div>
                  </div>
                  <StatusPill tone={row.statusTone} label={row.statusLabel} />
                </div>

                <div className="otk-mob-mid">
                  <WarrantyPill warrantyKey={row.warrantyKey} label={row.warrantyLabel} />
                  {tatInfo?.text && (
                    <span className={`otk-tat-sub is-${tatInfo.tone} tabular-nums`}>
                      {tatInfo.text}
                    </span>
                  )}
                </div>

                <div className="otk-mob-foot">
                  <span className="otk-mob-tech">{row.providerName || 'Unassigned'}</span>
                  <div className="otk-mob-actions">
                    <button
                      type="button"
                      className="otk-mob-expand-btn"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedId((prev) => (prev === row.id ? '' : row.id))}
                    >
                      <span>{isExpanded ? 'Less' : 'More'}</span>
                      <ChevronDown
                        size={14}
                        className={'otk-expand-chev' + (isExpanded ? ' is-open' : '')}
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      className="otk-action-link"
                      onClick={(e) => onSelectRow(row, 'overview', e.currentTarget)}
                    >
                      <span>{isTrackable ? 'Track' : 'Details'}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isExpanded && <ExpandedTicketPanel row={row} />}
              </li>
            )
          })}
        </ul>
      </div>

      <footer className="otk-pagination" aria-label="Service tickets pagination">
        <div className="otk-page-info tabular-nums">
          <span>
            Showing {startIdx}–{endIdx} of {totalCount} {totalCount === 1 ? 'ticket' : 'tickets'}
          </span>
          <label className="otk-size-label">
            <span>Rows</span>
            <select
              className="otk-size-select"
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>

        {totalPages > 1 && (
          <nav className="otk-page-btns" aria-label="Pagination">
            <button
              type="button"
              className="otk-page-btn"
              disabled={safePage <= 1}
              onClick={() => onPageChange(safePage - 1)}
            >
              <ChevronLeft size={14} aria-hidden="true" />
              <span>Previous</span>
            </button>
            {paginationItems.map((item) =>
              typeof item === 'number' ? (
                <button
                  key={item}
                  type="button"
                  aria-current={item === safePage ? 'page' : undefined}
                  className={'otk-page-num tabular-nums' + (item === safePage ? ' is-active' : '')}
                  onClick={() => onPageChange(item)}
                >
                  {item}
                </button>
              ) : (
                <span key={item} className="otk-page-ellipsis" aria-hidden="true">
                  …
                </span>
              ),
            )}
            <button
              type="button"
              className="otk-page-btn"
              disabled={safePage >= totalPages}
              onClick={() => onPageChange(safePage + 1)}
            >
              <span>Next</span>
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </nav>
        )}
      </footer>
    </div>
  )
}
