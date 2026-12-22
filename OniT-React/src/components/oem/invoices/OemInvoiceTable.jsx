import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  MoreVertical,
  Printer,
  Wallet,
} from 'lucide-react'
import { formatInrExact, formatShortDate } from '../../../utils/oemInvoices'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export function OemInvoiceStatusBadge({ status }) {
  if (status === 'paid') {
    return (
      <span className="oi-badge is-paid">
        <CheckCircle2 size={13} aria-hidden="true" />
        <span>Paid</span>
      </span>
    )
  }
  if (status === 'overdue') {
    return (
      <span className="oi-badge is-overdue">
        <AlertCircle size={13} aria-hidden="true" />
        <span>Overdue</span>
      </span>
    )
  }
  return (
    <span className="oi-badge is-unpaid">
      <Clock size={13} aria-hidden="true" />
      <span>Unpaid</span>
    </span>
  )
}

function RowActionsMenu({
  invoice,
  onDownloadPdf,
  onPrint,
  onViewTicket,
  onPreviewPayment,
}) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  async function handleCopy(e) {
    e.stopPropagation()
    try {
      await navigator.clipboard?.writeText(invoice.refLabel)
    } catch {
      /* clipboard may be restricted in sandbox */
    }
    setCopied(true)
    window.setTimeout(() => {
      setCopied(false)
      setOpen(false)
    }, 850)
  }

  const canPayDemo =
    invoice.displayStatus === 'unpaid' || invoice.displayStatus === 'overdue'

  return (
    <div className="oi-menu-wrap" ref={wrapRef} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="oi-menu-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More actions for ${invoice.refLabel}`}
        onClick={() => setOpen((v) => !v)}
      >
        <MoreVertical size={16} aria-hidden="true" />
      </button>

      {open && (
        <div className="oi-menu-pop" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={(e) => {
              setOpen(false)
              onDownloadPdf(invoice, e.currentTarget)
            }}
          >
            <Download size={14} aria-hidden="true" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={(e) => {
              setOpen(false)
              onPrint(invoice, e.currentTarget)
            }}
          >
            <Printer size={14} aria-hidden="true" />
            <span>Print invoice</span>
          </button>
          <button type="button" role="menuitem" onClick={handleCopy}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copied ? 'Copied!' : 'Copy invoice number'}</span>
          </button>
          {invoice.job && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onViewTicket(invoice.job)
              }}
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span>View related ticket</span>
            </button>
          )}
          {canPayDemo && onPreviewPayment && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onPreviewPayment(invoice)
              }}
            >
              <Wallet size={14} aria-hidden="true" />
              <span>View payment details</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function OemInvoiceTable({
  rows = [],
  totalCount = 0,
  page = 1,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  onOpenInvoice,
  onDownloadPdf,
  onPrintInvoice,
  onViewTicket,
  onPreviewPayment,
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const startIdx = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const endIdx = Math.min(totalCount, page * pageSize)

  if (totalCount === 0) {
    return (
      <div className="oi-empty-box" role="status">
        <h3>No invoices match your current filters.</h3>
        <p>Try clearing your search query or adjusting the date, model or status filters.</p>
      </div>
    )
  }

  return (
    <div className="oi-table-card">
      {/* Desktop / Tablet Table */}
      <div className="oi-table-wrap">
        <table className="oi-table">
          <thead>
            <tr>
              <th scope="col">Invoice</th>
              <th scope="col">Product / Ticket</th>
              <th scope="col" className="is-num">Service charges</th>
              <th scope="col" className="is-num">Parts charges</th>
              <th scope="col" className="is-num">Total amount</th>
              <th scope="col">Due date</th>
              <th scope="col">Payment status</th>
              <th scope="col" className="is-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((inv) => (
              <tr
                key={inv.id}
                className="oi-table-row"
                onClick={(e) => onOpenInvoice(inv, e.currentTarget)}
              >
                <td>
                  <div className="oi-inv-cell">
                    <span className="oi-inv-icon" aria-hidden="true">
                      <FileText size={16} strokeWidth={2} />
                    </span>
                    <div className="min-w-0">
                      <strong className="oi-inv-ref tabular-nums">{inv.refLabel}</strong>
                      <small className="oi-inv-date">
                        {inv.issuedAt ? `Issued ${formatShortDate(inv.issuedAt)}` : '—'}
                      </small>
                    </div>
                  </div>
                </td>

                <td>
                  <div className="oi-prod-cell">
                    <span className="oi-prod-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={inv.serviceId}
                        size={26}
                        className="oi-prod-img"
                        fallbackClassName="oi-prod-fallback"
                      />
                    </span>
                    <div className="min-w-0">
                      <strong className="oi-prod-sku">{inv.productSku || inv.serviceName || '—'}</strong>
                      <small className="oi-prod-ticket tabular-nums">
                        {inv.jobRef ? `#${inv.jobRef}` : inv.jobId}
                      </small>
                    </div>
                  </div>
                </td>

                <td className="is-num tabular-nums">{formatInrExact(inv.serviceCharge)}</td>

                <td className={'is-num tabular-nums' + (inv.partsCost === 0 ? ' is-zero' : '')}>
                  {formatInrExact(inv.partsCost)}
                </td>

                <td className="is-num tabular-nums">
                  <strong className="oi-total-amt">{formatInrExact(inv.totalAmount)}</strong>
                </td>

                <td>
                  <div className="oi-due-cell">
                    <span className="tabular-nums">{formatShortDate(inv.dueDate)}</span>
                    {inv.dueDeltaLabel && (
                      <small
                        className={
                          'oi-due-delta' +
                          (inv.displayStatus === 'overdue' ? ' is-overdue' : ' is-upcoming')
                        }
                      >
                        {inv.dueDeltaLabel}
                      </small>
                    )}
                  </div>
                </td>

                <td>
                  <OemInvoiceStatusBadge status={inv.displayStatus} />
                </td>

                <td className="is-actions" onClick={(e) => e.stopPropagation()}>
                  <div className="oi-actions-wrap">
                    <button
                      type="button"
                      className="oi-view-btn"
                      onClick={(e) => onOpenInvoice(inv, e.currentTarget)}
                    >
                      <span>View invoice</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                    <RowActionsMenu
                      invoice={inv}
                      onDownloadPdf={onDownloadPdf}
                      onPrint={onPrintInvoice}
                      onViewTicket={onViewTicket}
                      onPreviewPayment={onPreviewPayment}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Cards */}
      <ul className="oi-mobile-list" aria-label="Invoice records">
        {rows.map((inv) => (
          <li key={inv.id}>
            <div
              className="oi-mobile-card"
              role="button"
              tabIndex={0}
              onClick={(e) => onOpenInvoice(inv, e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onOpenInvoice(inv, e.currentTarget)
                }
              }}
            >
              <div className="oi-mobile-top">
                <div className="oi-inv-cell">
                  <span className="oi-inv-icon" aria-hidden="true">
                    <FileText size={15} />
                  </span>
                  <div className="min-w-0">
                    <strong className="oi-inv-ref tabular-nums">{inv.refLabel}</strong>
                    <small className="oi-inv-date">
                      {inv.productSku || inv.serviceName} · #{inv.jobRef || inv.jobId}
                    </small>
                  </div>
                </div>
                <OemInvoiceStatusBadge status={inv.displayStatus} />
              </div>

              <div className="oi-mobile-amounts tabular-nums">
                <div>
                  <span>Service</span>
                  <strong>{formatInrExact(inv.serviceCharge)}</strong>
                </div>
                <div>
                  <span>Parts</span>
                  <strong className={inv.partsCost === 0 ? 'is-zero' : ''}>
                    {formatInrExact(inv.partsCost)}
                  </strong>
                </div>
                <div className="is-total">
                  <span>Total</span>
                  <strong>{formatInrExact(inv.totalAmount)}</strong>
                </div>
              </div>

              <div className="oi-mobile-foot">
                <span className="oi-mobile-due tabular-nums">
                  Due {formatShortDate(inv.dueDate)}
                  {inv.dueDeltaLabel ? ` · ${inv.dueDeltaLabel}` : ''}
                </span>
                <span className="oi-mobile-cta">
                  View <ArrowRight size={12} aria-hidden="true" />
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Pagination */}
      <footer className="oi-pagination" aria-label="Invoice table pagination">
        <div className="oi-page-info tabular-nums">
          <span>
            Showing {startIdx}–{endIdx} of {totalCount}
          </span>
          <label className="oi-size-label">
            <span>Rows</span>
            <select
              className="oi-size-select"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>

        <div className="oi-page-btns">
          <button
            type="button"
            className="oi-page-btn"
            disabled={page <= 1}
            aria-label="Previous page"
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft size={15} aria-hidden="true" />
            <span>Prev</span>
          </button>
          <span className="oi-page-curr tabular-nums">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="oi-page-btn"
            disabled={page >= totalPages}
            aria-label="Next page"
            onClick={() => onPageChange(page + 1)}
          >
            <span>Next</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  )
}
