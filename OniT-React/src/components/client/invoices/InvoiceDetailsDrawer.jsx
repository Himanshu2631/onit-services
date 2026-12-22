import { useEffect, useId, useRef } from 'react'
import { ArrowRight, Printer, X } from 'lucide-react'
import { formatInrExact, formatShortDate } from '../../../utils/corporateInvoices'
import { InvoiceStatusBadge } from './InvoiceTable'
import OniTLogo from '../../common/OniTLogo'

export default function InvoiceDetailsDrawer({
  invoice,
  client,
  autoPrint = false,
  onAutoPrintHandled,
  onClose,
  onViewRequest,
  onPreviewPayment,
}) {
  const titleId = useId()
  const closeBtnRef = useRef(null)

  useEffect(() => {
    if (!invoice) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeBtnRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [invoice, onClose])

  useEffect(() => {
    if (invoice && autoPrint) {
      const t = window.setTimeout(() => {
        window.print()
        onAutoPrintHandled?.()
      }, 180)
      return () => window.clearTimeout(t)
    }
    return undefined
  }, [invoice, autoPrint, onAutoPrintHandled])

  if (!invoice) return null

  const canPreviewPay =
    invoice.displayStatus === 'unpaid' || invoice.displayStatus === 'overdue'

  return (
    <div className="civ-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="civ-drawer-backdrop"
        aria-label="Close invoice details"
        onClick={onClose}
      />
      <aside className="civ-drawer-panel">
        <header className="civ-drawer-head no-print">
          <div className="min-w-0">
            <h2 id={titleId} className="civ-drawer-title">
              Invoice details
            </h2>
            <div className="civ-drawer-head-meta">
              <span className="tabular-nums civ-drawer-ref">{invoice.refLabel}</span>
              <InvoiceStatusBadge status={invoice.displayStatus} />
            </div>
          </div>
          <div className="civ-drawer-head-actions">
            <button
              type="button"
              className="civ-btn-outline is-sm"
              onClick={() => window.print()}
            >
              <Printer size={14} aria-hidden="true" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              className="civ-drawer-close"
              aria-label="Close"
              onClick={onClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="civ-drawer-body">
          {/* Printable Business Invoice Document */}
          <article className="civ-doc-sheet" id="onit-printable-invoice">
            {/* Section 1: Company Identity */}
            <div className="civ-doc-top">
              <div className="civ-doc-brand">
                <OniTLogo variant="light" size="dashboard" alt="OniT Services" />
                <div>
                  <strong>OniT Services</strong>
                  <small>Sample invoice document</small>
                </div>
              </div>
              <div className="civ-doc-heading-block">
                <span>INVOICE</span>
                <strong className="tabular-nums">{invoice.refLabel}</strong>
              </div>
            </div>

            {/* Section 2 & 3: Billing & Invoice Metadata */}
            <div className="civ-doc-meta-grid">
              <div>
                <span className="civ-doc-label">Billed to</span>
                <strong>{client?.companyName || 'Corporate Client'}</strong>
                {client?.registeredAddress && <p>{client.registeredAddress}</p>}
                {invoice.siteLabel && (
                  <p className="civ-doc-site">
                    Service location: {invoice.siteLabel}
                    {invoice.pincode ? ` (${invoice.pincode})` : ''}
                  </p>
                )}
              </div>
              <dl className="civ-doc-dl">
                <div>
                  <dt>Issue date</dt>
                  <dd className="tabular-nums">{formatShortDate(invoice.issuedAt)}</dd>
                </div>
                <div>
                  <dt>Due date</dt>
                  <dd className="tabular-nums">{formatShortDate(invoice.dueDate)}</dd>
                </div>
                {invoice.jobRef && (
                  <div>
                    <dt>Service request</dt>
                    <dd className="tabular-nums">#{invoice.jobRef}</dd>
                  </div>
                )}
                <div>
                  <dt>Payment status</dt>
                  <dd>
                    <InvoiceStatusBadge status={invoice.displayStatus} />
                  </dd>
                </div>
              </dl>
            </div>

            {/* Section 4: Service Summary (no fabricated line items or GST) */}
            <div className="civ-doc-table-wrap">
              <table className="civ-doc-table">
                <thead>
                  <tr>
                    <th scope="col">Description</th>
                    <th scope="col" className="is-num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>{invoice.serviceName || 'Corporate service request'}</strong>
                      {invoice.taskLabel && <small>{invoice.taskLabel}</small>}
                    </td>
                    <td className="is-num tabular-nums">
                      {formatInrExact(invoice.totalAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Section 5: Totals */}
            <div className="civ-doc-totals">
              <div>
                <span>Total amount</span>
                <strong className="tabular-nums">{formatInrExact(invoice.totalAmount)}</strong>
              </div>
              {invoice.paidAmount > 0 && (
                <div>
                  <span>Amount paid</span>
                  <strong className="tabular-nums">{formatInrExact(invoice.paidAmount)}</strong>
                </div>
              )}
              <div className="is-grand">
                <span>Outstanding balance</span>
                <strong className="tabular-nums">{formatInrExact(invoice.balanceAmount)}</strong>
              </div>
            </div>

            {/* Section 6: Payment Details */}
            <div className="civ-doc-pay-box">
              <span className="civ-doc-label">Payment details</span>
              {invoice.displayStatus === 'paid' ? (
                <p>
                  Recorded status: <strong>Paid</strong>. No additional payment action is
                  required.
                </p>
              ) : (
                <p className="tabular-nums">
                  Balance due: <strong>{formatInrExact(invoice.balanceAmount)}</strong>
                  {invoice.dueDate ? ` · Due ${formatShortDate(invoice.dueDate)}` : ''}.
                </p>
              )}
            </div>

            <p className="civ-doc-disclosure">
              Sample prototype invoice — not a GST or tax invoice. No real payments are
              processed.
            </p>
          </article>
        </div>

        {/* Footer Actions */}
        <footer className="civ-drawer-foot no-print">
          {invoice.job && (
            <button
              type="button"
              className="civ-btn-outline"
              onClick={() => {
                onClose()
                onViewRequest(invoice.job)
              }}
            >
              <span>View service request</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}
          {canPreviewPay && (
            <button
              type="button"
              className="civ-btn-primary"
              onClick={() => onPreviewPayment(invoice)}
            >
              <span>Preview payment</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}
        </footer>
      </aside>
    </div>
  )
}
