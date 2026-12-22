import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  MoreVertical,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react'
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
  return (
    <span className={`otk-wty-pill ${cls}`}>
      <Icon size={12} aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}

export function StatusPill({ tone, label }) {
  return <span className={`otk-status-pill is-${tone}`}>{label}</span>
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
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const startIdx = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const endIdx = Math.min(totalCount, page * pageSize)

  if (totalCount === 0) {
    return (
      <div className="otk-empty-box" role="status">
        <h3>No tickets match your current filters.</h3>
        <p>Try clearing your search query or adjusting the status, priority or warranty filter.</p>
      </div>
    )
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).slice(
    Math.max(0, page - 3),
    Math.max(5, page + 2),
  )

  return (
    <div className="otk-table-card">
      <div className="otk-table-wrap">
        <table className="otk-table">
          <thead>
            <tr>
              <th scope="col">Product / Ticket</th>
              <th scope="col">Service / Location</th>
              <th scope="col">Assigned technician</th>
              <th scope="col">Warranty</th>
              <th scope="col">Turnaround time</th>
              <th scope="col">Status</th>
              <th scope="col" className="is-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className={'otk-table-row' + (row.isUrgentAttention ? ' is-urgent-row' : '')}
                onClick={(e) => onSelectRow(row, 'overview', e.currentTarget)}
              >
                <td>
                  <div className="otk-prod-cell">
                    <span className="otk-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={row.job.serviceId}
                        size={26}
                        className="otk-thumb-img"
                        fallbackClassName="otk-thumb-fallback"
                      />
                    </span>
                    <div className="min-w-0">
                      <strong
                        className="otk-sku"
                        title={row.job.serialNumber ? `Serial: ${row.job.serialNumber}` : undefined}
                      >
                        {row.productSku || row.categoryName}
                      </strong>
                      <small className="otk-sub-ref tabular-nums">
                        #{row.job.ref} ·{' '}
                        <span className={`otk-prio-txt is-${row.priority.toLowerCase()}`}>
                          {row.priority}
                        </span>
                      </small>
                    </div>
                  </div>
                </td>

                <td>
                  <strong className="otk-svc-type">{row.serviceType}</strong>
                  <small className="otk-loc tabular-nums">
                    {row.job.siteLabel ? `${row.job.siteLabel} · ` : ''}
                    {row.job.pincode}
                  </small>
                </td>

                <td onClick={(e) => row.isUnassigned && e.stopPropagation()}>
                  {row.providerName ? (
                    <div className="otk-tech-cell">
                      <span className="otk-avatar" aria-hidden="true">
                        {row.providerInitials}
                      </span>
                      <span className="otk-tech-name">{row.providerName}</span>
                    </div>
                  ) : (
                    <div className="otk-unassigned-cell">
                      <span>Awaiting assignment</span>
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
                  <span className={`otk-tat-txt is-${row.tatBadge.tone} tabular-nums`}>
                    <Clock size={12} aria-hidden="true" />
                    <span>{row.tatBadge.text}</span>
                  </span>
                </td>

                <td>
                  <StatusPill tone={row.statusTone} label={row.statusLabel} />
                </td>

                <td className="is-right" onClick={(e) => e.stopPropagation()}>
                  <div className="otk-actions-wrap">
                    <button
                      type="button"
                      className="otk-view-btn"
                      onClick={(e) => onSelectRow(row, 'overview', e.currentTarget)}
                    >
                      <span>View details</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                    <RowMenu
                      row={row}
                      onOpenTab={(r, tab) => onSelectRow(r, tab)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Cards */}
      <ul className="otk-mobile-list" aria-label="Service tickets">
        {rows.map((row) => (
          <li key={row.id}>
            <div
              className={'otk-mob-card' + (row.isUrgentAttention ? ' is-urgent-row' : '')}
              role="button"
              tabIndex={0}
              onClick={(e) => onSelectRow(row, 'overview', e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectRow(row, 'overview', e.currentTarget)
                }
              }}
            >
              <div className="otk-mob-top">
                <div className="otk-prod-cell">
                  <span className="otk-thumb" aria-hidden="true">
                    <ServiceThumbnail
                      serviceId={row.job.serviceId}
                      size={24}
                      className="otk-thumb-img"
                      fallbackClassName="otk-thumb-fallback"
                    />
                  </span>
                  <div>
                    <strong className="otk-sku tabular-nums">#{row.job.ref}</strong>
                    <small className="otk-sub-ref">
                      {row.productSku || row.categoryName} · {row.priority}
                    </small>
                  </div>
                </div>
                <StatusPill tone={row.statusTone} label={row.statusLabel} />
              </div>

              <div className="otk-mob-mid">
                <WarrantyPill warrantyKey={row.warrantyKey} label={row.warrantyLabel} />
                <span className={`otk-tat-txt is-${row.tatBadge.tone} tabular-nums`}>
                  {row.tatBadge.text}
                </span>
              </div>

              <div className="otk-mob-foot">
                <span>{row.providerName || 'Awaiting assignment'}</span>
                <span className="otk-mob-cta">
                  View details <ArrowRight size={12} aria-hidden="true" />
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <footer className="otk-pagination" aria-label="Service tickets pagination">
        <div className="otk-page-info tabular-nums">
          <span>
            Showing {startIdx}–{endIdx} of {totalCount} tickets
          </span>
          <label className="otk-size-label">
            <span>Rows</span>
            <select
              className="otk-size-select"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>

        <div className="otk-page-btns">
          <button
            type="button"
            className="otk-page-btn"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Prev</span>
          </button>
          {pageNumbers.map((num) => (
            <button
              key={num}
              type="button"
              aria-current={num === page ? 'page' : undefined}
              className={'otk-page-num' + (num === page ? ' is-active' : '')}
              onClick={() => onPageChange(num)}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            className="otk-page-btn"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <span>Next</span>
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  )
}
