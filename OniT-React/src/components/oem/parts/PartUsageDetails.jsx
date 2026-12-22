import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Cpu, X } from 'lucide-react'
import { formatInrExact, formatShortDate } from '../../../utils/oemParts'

export default function PartUsageDetails({ entry, onClose, onOpenTicket }) {
  const titleId = useId()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!entry) return undefined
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
  }, [entry, onClose])

  if (!entry) return null

  return (
    <div className="opm-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="opm-drawer-backdrop"
        aria-label="Close part usage details"
        onClick={onClose}
      />
      <aside className="opm-drawer-panel">
        <header className="opm-drawer-head">
          <div>
            <h2 id={titleId} className="opm-drawer-title">
              Consumption details
            </h2>
            <p className="opm-drawer-sub tabular-nums">{entry.partRef}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="opm-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="opm-drawer-body">
          <section className="opm-d-card">
            <span className="opm-d-label">Part information</span>
            <div className="opm-part-cell">
              <span className="opm-part-icon is-lg" aria-hidden="true">
                <Cpu size={20} />
              </span>
              <div>
                <strong>{entry.partName}</strong>
                <small className="tabular-nums">
                  {entry.partRef}
                  {entry.categoryName ? ` · ${entry.categoryName}` : ''}
                </small>
              </div>
            </div>
          </section>

          <section className="opm-d-card">
            <span className="opm-d-label">Product information</span>
            <dl className="opm-d-dl">
              <div>
                <dt>Product name</dt>
                <dd>{entry.productName || '—'}</dd>
              </div>
              <div>
                <dt>Model / SKU</dt>
                <dd className="tabular-nums">{entry.productSku || '—'}</dd>
              </div>
              {entry.serialNumber && (
                <div>
                  <dt>Serial number</dt>
                  <dd className="tabular-nums">{entry.serialNumber}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="opm-d-card">
            <span className="opm-d-label">Consumption details</span>
            <dl className="opm-d-dl">
              <div>
                <dt>Quantity</dt>
                <dd className="tabular-nums">{entry.quantity}</dd>
              </div>
              <div>
                <dt>Recorded unit cost</dt>
                <dd className="tabular-nums">{formatInrExact(entry.unitCost)}</dd>
              </div>
              {entry.cataloguePrice !== null && entry.cataloguePrice !== entry.unitCost && (
                <div>
                  <dt>Current catalogue price</dt>
                  <dd className="tabular-nums">{formatInrExact(entry.cataloguePrice)}</dd>
                </div>
              )}
              <div className="is-emph">
                <dt>Total expenditure</dt>
                <dd className="tabular-nums">{formatInrExact(entry.totalCost)}</dd>
              </div>
              {entry.usedAt && (
                <div>
                  <dt>Recorded date</dt>
                  <dd className="tabular-nums">{formatShortDate(entry.usedAt)}</dd>
                </div>
              )}
            </dl>
          </section>

          <nav className="opm-d-links" aria-label="Related OEM records">
            {entry.job && (
              <button
                type="button"
                className="opm-d-link"
                onClick={() => onOpenTicket(entry.job)}
              >
                <span>View service ticket (#{entry.jobRef})</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
            {entry.invoice && (
              <Link to="/oem/invoices" className="opm-d-link">
                <span>View invoice ({entry.invoice.id.toUpperCase()})</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            )}
            <Link to="/oem/products" className="opm-d-link">
              <span>View product</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </aside>
    </div>
  )
}
