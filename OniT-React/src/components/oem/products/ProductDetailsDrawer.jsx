import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Cpu, Edit3, Plus, X } from 'lucide-react'
import { formatInrExact } from '../../../utils/oemProducts'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { StatusBadge } from '../../common/DashboardUI'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'units', label: 'Registered units' },
  { id: 'history', label: 'Service history' },
  { id: 'parts', label: 'Compatible parts' },
]

export default function ProductDetailsDrawer({
  product,
  initialTab = 'overview',
  onClose,
  onEdit,
  onCreateTicket,
}) {
  const titleId = useId()
  const closeRef = useRef(null)
  const [activeTab, setActiveTab] = useState(initialTab)
  const [historyFilter, setHistoryFilter] = useState('all')

  useEffect(() => {
    setActiveTab(initialTab)
    setHistoryFilter('all')
  }, [initialTab, product?.id])

  useEffect(() => {
    if (!product) return undefined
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
  }, [product, onClose])

  if (!product) return null

  const filteredJobs = product.jobs.filter((j) => {
    if (historyFilter === 'active') return !['completed', 'cancelled'].includes(j.status)
    if (historyFilter === 'completed') return j.status === 'completed'
    return true
  })

  return (
    <div className="opr-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="opr-drawer-backdrop"
        aria-label="Close product details"
        onClick={onClose}
      />
      <aside className="opr-drawer-panel">
        <header className="opr-drawer-head">
          <div className="opr-d-title-wrap">
            <h2 id={titleId}>Product details</h2>
            <span className={'opr-status-badge' + (product.archived ? ' is-archived' : ' is-active')}>
              {product.archived ? 'Archived' : 'Active'}
            </span>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="opr-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {/* Light Mint Product Identity Panel */}
        <div className="opr-d-hero">
          <span className="opr-d-hero-art" aria-hidden="true">
            <ServiceThumbnail
              serviceId={product.serviceId}
              size={48}
              className="opr-stage-img"
              fallbackClassName="opr-stage-fallback"
            />
          </span>
          <div className="min-w-0">
            <span className="opr-card-cat">{product.categoryName}</span>
            <strong>{product.name}</strong>
            <small className="tabular-nums">
              {product.sku} · {product.warrantyText} · {product.unitCount}{' '}
              {product.unitCount === 1 ? 'unit' : 'units'}
            </small>
          </div>
        </div>

        {/* 4 Tabs */}
        <div className="opr-d-tabs" role="tablist" aria-label="Product detail sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={'opr-d-tab' + (activeTab === t.id ? ' is-active' : '')}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="opr-drawer-body">
          {activeTab === 'overview' && (
            <>
              <section className="opr-d-card">
                <dl className="opr-d-dl">
                  <div><dt>Product name</dt><dd>{product.name}</dd></div>
                  <div><dt>Model / SKU</dt><dd className="tabular-nums">{product.sku}</dd></div>
                  <div><dt>Category</dt><dd>{product.categoryName}</dd></div>
                  <div><dt>Warranty duration</dt><dd className="tabular-nums">{product.warrantyShort}</dd></div>
                  <div><dt>Status</dt><dd>{product.archived ? 'Archived' : 'Active'}</dd></div>
                  <div><dt>Registered units</dt><dd className="tabular-nums">{product.unitCount}</dd></div>
                  <div><dt>Open tickets</dt><dd className="tabular-nums">{product.openTickets}</dd></div>
                  <div><dt>Completed tickets</dt><dd className="tabular-nums">{product.completedTickets}</dd></div>
                </dl>
              </section>

              <div className="opr-d-actions">
                {!product.archived && (
                  <button
                    type="button"
                    className="opr-btn-primary"
                    onClick={() => {
                      onClose()
                      onCreateTicket(product.id)
                    }}
                  >
                    <Plus size={14} aria-hidden="true" />
                    <span>Create service ticket</span>
                  </button>
                )}
                {!product.archived && (
                  <button
                    type="button"
                    className="opr-btn-outline"
                    onClick={() => {
                      onClose()
                      onEdit(product)
                    }}
                  >
                    <Edit3 size={14} aria-hidden="true" />
                    <span>Edit product</span>
                  </button>
                )}
                <Link to="/oem/warranty" className="opr-btn-outline">
                  <span>View warranty records</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            </>
          )}

          {activeTab === 'units' && (
            <section className="opr-d-card">
              <span className="opr-d-label">
                Registered units ({product.units.length})
              </span>
              {product.units.length === 0 ? (
                <p className="opr-d-muted">No individual product units registered yet.</p>
              ) : (
                <ul className="opr-unit-list">
                  {product.units.map((u) => (
                    <li key={u.id} className="opr-unit-card">
                      <div>
                        <strong className="tabular-nums">{u.serialNumber}</strong>
                        <small>
                          {u.customerLabel || 'Sample customer'}
                          {u.pincode ? ` · PIN ${u.pincode}` : ''}
                        </small>
                        <small className="tabular-nums">Purchased: {u.purchaseDateText}</small>
                      </div>
                      <span className="opr-unit-tickets tabular-nums">
                        {u.ticketCount} {u.ticketCount === 1 ? 'ticket' : 'tickets'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="opr-d-note">
                Model warranty duration ({product.warrantyShort}) applies only as of each unit&apos;s
                purchase and request date.
              </p>
            </section>
          )}

          {activeTab === 'history' && (
            <section className="opr-d-card">
              <div className="opr-hist-head">
                <span className="opr-d-label">Service tickets ({filteredJobs.length})</span>
                <div className="opr-mini-tabs">
                  {['all', 'active', 'completed'].map((k) => (
                    <button
                      key={k}
                      type="button"
                      className={historyFilter === k ? 'is-active' : ''}
                      onClick={() => setHistoryFilter(k)}
                    >
                      {k.charAt(0).toUpperCase() + k.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {filteredJobs.length === 0 ? (
                <p className="opr-d-muted">No matching service tickets for this product.</p>
              ) : (
                <ul className="opr-hist-list">
                  {filteredJobs.slice(0, 20).map((j) => (
                    <li key={j.id} className="opr-hist-row">
                      <div>
                        <strong className="tabular-nums">#{j.ref}</strong>
                        <small>
                          {j.serviceType || 'Repair'} · {j.warrantyLabel} · {j.tatLabel}
                        </small>
                      </div>
                      <StatusBadge status={j.status} />
                    </li>
                  ))}
                </ul>
              )}

              <Link to="/oem/tickets" className="opr-d-link">
                <span>View all service tickets</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </section>
          )}

          {activeTab === 'parts' && (
            <section className="opr-d-card">
              <span className="opr-d-label">
                Compatible spare parts ({product.compatibleParts.length})
              </span>
              {product.compatibleParts.length === 0 ? (
                <p className="opr-d-muted">
                  No compatible parts are currently listed for this model.
                </p>
              ) : (
                <ul className="opr-parts-list">
                  {product.compatibleParts.map((sp) => (
                    <li key={sp.id}>
                      <span className="opr-part-icon" aria-hidden="true">
                        <Cpu size={15} />
                      </span>
                      <div className="min-w-0">
                        <strong>{sp.name}</strong>
                        <small className="tabular-nums">{sp.id.toUpperCase()}</small>
                      </div>
                      <strong className="tabular-nums">{formatInrExact(sp.price)}</strong>
                    </li>
                  ))}
                </ul>
              )}
              <Link to="/oem/parts" className="opr-d-link">
                <span>View parts catalogue</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </section>
          )}
        </div>
      </aside>
    </div>
  )
}
