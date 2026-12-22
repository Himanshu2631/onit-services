import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  MoreVertical,
} from 'lucide-react'
import { formatInrExact, formatShortDate } from '../../../utils/corporateInvoices'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export function InvoiceStatusBadge({ status }) {
  if (status === 'paid') {
    return (
      <span className="civ-status-badge is-paid">
        <Check size={12} strokeWidth={2.8} aria-hidden="true" />
        <span>Paid</span>
      </span>
    )
  }
  if (status === 'overdue') {
    return (
      <span className="civ-status-badge is-overdue">
        <AlertCircle size={12} strokeWidth={2.5} aria-hidden="true" />
        <span>Overdue</span>
      </span>
    )
  }
  return (
    <span className="civ-status-badge is-unpaid">
      <Clock size={12} strokeWidth={2.5} aria-hidden="true" />
      <span>Unpaid</span>
    </span>
  )
}

async function copySafe(text) {
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }
  return false
}

export default function InvoiceTable({
  rows = [],
  totalFiltered = 0,
  page = 1,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  onViewInvoice,
  onPrintInvoice,
  onViewRequest,
  onPreviewPayment,
}) {
  const [openMenuId, setOpenMenuId] = useState('')
  const [copiedId, setCopiedId] = useState('')
  const wrapRef = useRef(null)

  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize))
  const safePage = Math.min(page, totalPages)
  const startIdx = totalFiltered === 0 ? 0 : (safePage - 1) * pageSize + 1
  const endIdx = Math.min(totalFiltered, safePage * pageSize)

  useEffect(() => {
    if (!openMenuId) return undefined
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpenMenuId('')
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenMenuId('')
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [openMenuId])

  async function handleCopy(inv) {
    const ok = await copySafe(inv.refLabel)
    if (ok) {
      setCopiedId(inv.id)
      window.setTimeout(() => setCopiedId(''), 1600)
    }
    setOpenMenuId('')
  }

  return (
    <div className="civ-table-section" ref={wrapRef}>
      <div className="civ-table-card">
        <table className="civ-table">
          <thead>
            <tr>
              <th scope="col">Invoice</th>
              <th scope="col">Related service</th>
              <th scope="col">Business site</th>
              <th scope="col">Due date</th>
              <th scope="col" className="is-num">Amount</th>
              <th scope="col">Payment status</th>
              <th scope="col" className="is-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((inv) => {
              const menuOpen = openMenuId === inv.id
              const canPreviewPay =
                inv.displayStatus === 'unpaid' || inv.displayStatus === 'overdue'
              return (
                <tr
                  key={inv.id}
                  className="civ-table-row"
                  onClick={(e) => onViewInvoice(inv, e.currentTarget)}
                >
                  <td>
                    <div className="civ-inv-cell">
                      <span className="civ-doc-icon" aria-hidden="true">
                        <FileText size={16} />
                      </span>
                      <div>
                        <strong className="tabular-nums">{inv.refLabel}</strong>
                        <small className="tabular-nums">
                          {inv.issuedAt ? `Issued ${formatShortDate(inv.issuedAt)}` : '—'}
                        </small>
                      </div>
                    </div>
                  </td>

                  <td>
                    {inv.serviceId ? (
                      <div className="civ-svc-cell">
                        <span className="civ-svc-thumb" aria-hidden="true">
                          <ServiceThumbnail
                            serviceId={inv.serviceId}
                            size={28}
                            className="civ-svc-img"
                            fallbackClassName="civ-svc-fallback"
                          />
                        </span>
                        <div>
                          <strong>{inv.serviceName}</strong>
                          {inv.jobRef && <small className="tabular-nums">#{inv.jobRef}</small>}
                        </div>
                      </div>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>

                  <td>
                    <div className="civ-site-cell">
                      <span>{inv.siteLabel || '—'}</span>
                      {inv.pincode && <small className="tabular-nums">{inv.pincode}</small>}
                    </div>
                  </td>

                  <td>
                    <div className="civ-due-cell">
                      <span className="tabular-nums">{formatShortDate(inv.dueDate)}</span>
                      {inv.dueDeltaLabel && (
                        <small
                          className={
                            'tabular-nums' + (inv.displayStatus === 'overdue' ? ' is-overdue' : '')
                          }
                        >
                          {inv.dueDeltaLabel}
                        </small>
                      )}
                    </div>
                  </td>

                  <td className="is-num">
                    <strong className="civ-amt tabular-nums">
                      {formatInrExact(inv.totalAmount)}
                    </strong>
                  </td>

                  <td>
                    <InvoiceStatusBadge status={inv.displayStatus} />
                  </td>

                  <td className="is-right" onClick={(e) => e.stopPropagation()}>
                    <div className="civ-row-actions">
                      <button
                        type="button"
                        className="civ-view-btn"
                        onClick={(e) => onViewInvoice(inv, e.currentTarget)}
                      >
                        View invoice
                      </button>

                      <button
                        type="button"
                        className="civ-menu-btn"
                        aria-label={`More actions for ${inv.refLabel}`}
                        aria-expanded={menuOpen}
                        onClick={() => setOpenMenuId((prev) => (prev === inv.id ? '' : inv.id))}
                      >
                        <MoreVertical size={16} aria-hidden="true" />
                      </button>

                      {menuOpen && (
                        <div className="civ-menu-popover" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId('')
                              onPrintInvoice(inv)
                            }}
                          >
                            Print / Save as PDF
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => handleCopy(inv)}
                          >
                            {copiedId === inv.id ? 'Copied!' : 'Copy invoice number'}
                          </button>
                          {inv.job && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuId('')
                                onViewRequest(inv.job)
                              }}
                            >
                              View related request
                            </button>
                          )}
                          {canPreviewPay && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuId('')
                                onPreviewPayment(inv)
                              }}
                            >
                              Preview payment
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {/* Mobile Stacked Cards */}
        <div className="civ-mobile-list">
          {rows.map((inv) => (
            <button
              key={inv.id}
              type="button"
              className="civ-mob-card"
              onClick={(e) => onViewInvoice(inv, e.currentTarget)}
            >
              <div className="civ-mob-top">
                <strong className="tabular-nums">{inv.refLabel}</strong>
                <InvoiceStatusBadge status={inv.displayStatus} />
              </div>
              <div className="civ-mob-mid">
                <span>
                  {inv.serviceName || 'Service'}
                  {inv.jobRef ? ` · #${inv.jobRef}` : ''}
                </span>
                <strong className="tabular-nums">{formatInrExact(inv.totalAmount)}</strong>
              </div>
              <div className="civ-mob-foot tabular-nums">
                <span>{inv.siteLabel || '—'}</span>
                <span className={inv.displayStatus === 'overdue' ? 'is-overdue' : ''}>
                  {inv.dueDeltaLabel || formatShortDate(inv.dueDate)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Pagination Bar */}
      <div className="civ-pagination">
        <div className="civ-pag-info">
          <span className="tabular-nums">
            Showing {startIdx}–{endIdx} of {totalFiltered}
          </span>
          <label className="civ-pag-size">
            <span>Rows</span>
            <select
              className="civ-select is-sm"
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
          <div className="civ-pag-btns">
            <button
              type="button"
              className="civ-pag-btn"
              disabled={safePage <= 1}
              onClick={() => onPageChange(safePage - 1)}
            >
              <ChevronLeft size={14} aria-hidden="true" />
              <span>Prev</span>
            </button>
            <span className="tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              className="civ-pag-btn"
              disabled={safePage >= totalPages}
              onClick={() => onPageChange(safePage + 1)}
            >
              <span>Next</span>
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
