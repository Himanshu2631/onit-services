import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Download, Printer, X } from 'lucide-react'
import { formatInrExact, formatShortDate } from '../../../utils/oemInvoices'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import OniTLogo from '../../common/OniTLogo'
import { OemInvoiceStatusBadge } from './OemInvoiceTable'

export default function OemInvoiceDetailsDrawer({
  invoice,
  oem,
  autoPrint = false,
  onAutoPrintHandled,
  onClose,
  onViewTicket,
  onPreviewPayment,
}) {
  const titleId = useId()
  const closeBtnRef = useRef(null)

  useEffect(() => {
    if (!invoice) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeBtnRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [invoice, onClose])

  function triggerPrint() {
    if (!invoice) return
    const prevTitle = document.title
    document.title = `OniT-OEM-${invoice.refLabel}`
    window.print()
    window.setTimeout(() => {
      document.title = prevTitle
    }, 300)
  }

  useEffect(() => {
    if (invoice && autoPrint) {
      const t = window.setTimeout(() => {
        triggerPrint()
        onAutoPrintHandled?.()
      }, 180)
      return () => window.clearTimeout(t)
    }
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoice, autoPrint])

  if (!invoice) return null

  const canPayDemo =
    invoice.displayStatus === 'unpaid' || invoice.displayStatus === 'overdue'

  return (
    <div className="oi-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="oi-drawer-backdrop"
        aria-label="Close invoice details"
        onClick={onClose}
      />

      <aside className="oi-drawer-panel">
        <header className="oi-drawer-head no-print">
          <div className="min-w-0">
            <h2 id={titleId} className="oi-drawer-title">
              Invoice details
            </h2>
            <div className="oi-drawer-meta">
              <span className="tabular-nums oi-drawer-ref">{invoice.refLabel}</span>
              <OemInvoiceStatusBadge status={invoice.displayStatus} />
            </div>
          </div>

          <div className="oi-drawer-actions">
            <button type="button" className="oi-btn-outline is-sm" onClick={triggerPrint}>
              <Download size={14} aria-hidden="true" />
              <span>PDF</span>
            </button>
            <button type="button" className="oi-btn-outline is-sm" onClick={triggerPrint}>
              <Printer size={14} aria-hidden="true" />
              <span>Print</span>
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              className="oi-drawer-close"
              aria-label="Close"
              onClick={onClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="oi-drawer-body">
          {/* Printable A4 Business Invoice Document */}
          <article className="oi-doc-sheet" id="onit-printable-oem-invoice">
            {/* Section 1: Invoice Identity */}
            <div className="oi-doc-top">
              <div className="oi-doc-brand">
                <OniTLogo variant="light" size="dashboard" alt="OniT Services" />
                <div>
                  <strong>OniT Services</strong>
                  <small>OEM &amp; Manufacturer Billing</small>
                </div>
              </div>
              <div className="oi-doc-heading">
                <span>INVOICE</span>
                <strong className="tabular-nums">{invoice.refLabel}</strong>
                <OemInvoiceStatusBadge status={invoice.displayStatus} />
              </div>
            </div>

            {/* Section 2: Billed To + Dates */}
            <div className="oi-doc-meta-grid">
              <div>
                <span className="oi-doc-label">Billed to</span>
                <strong>{oem?.companyName || 'OEM Manufacturer'}</strong>
                {oem?.address && <p>{oem.address}</p>}
                {oem?.contactName && (
                  <p className="oi-doc-contact">
                    Attn: {oem.contactName}
                    {oem.email ? ` · ${oem.email}` : ''}
                  </p>
                )}
              </div>
              <dl className="oi-doc-dl">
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
                    <dt>Service ticket</dt>
                    <dd className="tabular-nums">#{invoice.jobRef}</dd>
                  </div>
                )}
                <div>
                  <dt>Status</dt>
                  <dd>{invoice.displayStatus.charAt(0).toUpperCase() + invoice.displayStatus.slice(1)}</dd>
                </div>
              </dl>
            </div>

            {/* Section 3: Product Information */}
            <section className="oi-doc-block">
              <span className="oi-doc-label">Product information</span>
              <div className="oi-doc-product">
                <span className="oi-prod-thumb" aria-hidden="true">
                  <ServiceThumbnail
                    serviceId={invoice.serviceId}
                    size={28}
                    className="oi-prod-img"
                    fallbackClassName="oi-prod-fallback"
                  />
                </span>
                <div className="oi-doc-prod-grid">
                  <div>
                    <strong>{invoice.productSku || '—'}</strong>
                    <small>{invoice.productName || invoice.serviceName || 'Registered product'}</small>
                  </div>
                  <div>
                    <small>Category</small>
                    <span>{invoice.serviceName || '—'}</span>
                  </div>
                  {invoice.serialNumber && (
                    <div>
                      <small>Serial number</small>
                      <span className="tabular-nums">{invoice.serialNumber}</span>
                    </div>
                  )}
                  {invoice.warrantyLabel && (
                    <div>
                      <small>Warranty snapshot</small>
                      <span>{invoice.warrantyLabel}</span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Section 4: Service Details */}
            <section className="oi-doc-block">
              <span className="oi-doc-label">Service details</span>
              <div className="oi-doc-line-row">
                <div>
                  <strong>{invoice.serviceType || 'Service call'}</strong>
                  <small>
                    {invoice.taskLabel || invoice.serviceName}
                    {typeof invoice.serviceDate === 'number'
                      ? ` · ${formatShortDate(invoice.serviceDate)}`
                      : invoice.serviceDate
                        ? ` · ${invoice.serviceDate}`
                        : ''}
                  </small>
                </div>
                <strong className="tabular-nums">{formatInrExact(invoice.serviceCharge)}</strong>
              </div>
            </section>

            {/* Section 5: Spare Parts Breakdown */}
            <section className="oi-doc-block">
              <span className="oi-doc-label">Spare parts breakdown</span>
              {invoice.partsItems && invoice.partsItems.length > 0 ? (
                <table className="oi-doc-parts-table">
                  <thead>
                    <tr>
                      <th scope="col">Part name</th>
                      <th scope="col" className="is-num">Qty</th>
                      <th scope="col" className="is-num">Unit price</th>
                      <th scope="col" className="is-num">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.partsItems.map((part) => (
                      <tr key={part.id}>
                        <td>{part.partName}</td>
                        <td className="is-num tabular-nums">{part.quantity}</td>
                        <td className="is-num tabular-nums">{formatInrExact(part.unitCost)}</td>
                        <td className="is-num tabular-nums">{formatInrExact(part.totalCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : invoice.partsCost > 0 ? (
                <div className="oi-doc-line-row">
                  <span>Reconciled spare parts total (itemized records unavailable)</span>
                  <strong className="tabular-nums">{formatInrExact(invoice.partsCost)}</strong>
                </div>
              ) : (
                <p className="oi-doc-muted">No spare parts charged.</p>
              )}
            </section>

            {/* Section 6: Financial Summary */}
            <section className="oi-doc-block oi-doc-totals">
              <dl>
                <div>
                  <dt>Service charges</dt>
                  <dd className="tabular-nums">{formatInrExact(invoice.serviceCharge)}</dd>
                </div>
                <div>
                  <dt>Parts charges</dt>
                  <dd className="tabular-nums">{formatInrExact(invoice.partsCost)}</dd>
                </div>
                {invoice.adjustmentAmount !== 0 && (
                  <div>
                    <dt>Applicable adjustments</dt>
                    <dd className="tabular-nums">{formatInrExact(invoice.adjustmentAmount)}</dd>
                  </div>
                )}
                <div className="is-grand">
                  <dt>Total invoice amount</dt>
                  <dd className="tabular-nums">{formatInrExact(invoice.totalAmount)}</dd>
                </div>
                <div>
                  <dt>Amount paid</dt>
                  <dd className="tabular-nums">{formatInrExact(invoice.paidAmount)}</dd>
                </div>
                <div className="is-balance">
                  <dt>Outstanding balance</dt>
                  <dd className="tabular-nums">{formatInrExact(invoice.balanceAmount)}</dd>
                </div>
              </dl>
            </section>

            {/* Section 7: Payment Information */}
            <section className="oi-doc-block oi-doc-payment">
              <span className="oi-doc-label">Payment information</span>
              {invoice.displayStatus === 'paid' ? (
                <p className="oi-doc-pay-line">
                  Status: <strong>Paid in full</strong>
                  {invoice.paidAt ? ` · Paid on ${formatShortDate(invoice.paidAt)}` : ''}
                  {invoice.paymentMethod ? ` · ${invoice.paymentMethod}` : ''}
                  {invoice.paymentRef ? ` · Ref: ${invoice.paymentRef}` : ''}
                </p>
              ) : (
                <div className="oi-doc-pay-due">
                  <p className="tabular-nums">
                    Outstanding amount: <strong>{formatInrExact(invoice.balanceAmount)}</strong> ·
                    Due {formatShortDate(invoice.dueDate)}
                    {invoice.dueDeltaLabel ? ` (${invoice.dueDeltaLabel})` : ''}
                  </p>
                  {canPayDemo && onPreviewPayment && (
                    <button
                      type="button"
                      className="oi-btn-primary is-sm no-print"
                      onClick={() => onPreviewPayment(invoice)}
                    >
                      <span>Preview payment</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Sample disclosure */}
            <footer className="oi-doc-foot">
              <p>
                Sample demonstration invoice — parts charges are reconciled once into the invoice
                total. No real GST, tax, or payment processing applies.
              </p>
            </footer>
          </article>

          {/* Section 8: Related Records (screen only) */}
          <nav className="oi-related-links no-print" aria-label="Related OEM records">
            {invoice.job && (
              <button
                type="button"
                className="oi-rel-link"
                onClick={() => onViewTicket(invoice.job)}
              >
                <span>View service ticket</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
            <Link to="/oem/parts" className="oi-rel-link">
              <span>View parts details</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link to="/oem/warranty" className="oi-rel-link">
              <span>View warranty details</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </aside>
    </div>
  )
}
