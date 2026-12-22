import { useEffect, useRef, useState } from 'react'
import {
  Archive,
  ArrowRight,
  Check,
  Copy,
  Edit3,
  MoreVertical,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export function ProductActionMenu({
  product,
  onView,
  onEdit,
  onCreateTicket,
  onArchivePrompt,
  onRestore,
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

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(product.sku)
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
    <div className="opr-menu-wrap" ref={wrapRef} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="opr-menu-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${product.name}`}
        onClick={() => setOpen((v) => !v)}
      >
        <MoreVertical size={16} aria-hidden="true" />
      </button>

      {open && (
        <div className="opr-menu-pop" role="menu">
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onView(product, 'overview') }}>
            View product
          </button>
          {!product.archived && (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); onEdit(product) }}>
              <Edit3 size={13} aria-hidden="true" />
              <span>Edit product</span>
            </button>
          )}
          {!product.archived && (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); onCreateTicket(product.id) }}>
              <Plus size={13} aria-hidden="true" />
              <span>Create service ticket</span>
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onView(product, 'history') }}>
            View service history
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onView(product, 'parts') }}>
            View compatible parts
          </button>
          <button type="button" role="menuitem" onClick={handleCopy}>
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? 'Copied!' : 'Copy model number'}</span>
          </button>
          <div className="opr-menu-sep" role="separator" />
          {product.archived ? (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); onRestore(product) }}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Restore product</span>
            </button>
          ) : (
            <button type="button" role="menuitem" className="is-danger" onClick={() => { setOpen(false); onArchivePrompt(product) }}>
              <Archive size={13} aria-hidden="true" />
              <span>Archive product</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function ProductCard({
  product,
  onView,
  onEdit,
  onCreateTicket,
  onArchivePrompt,
  onRestore,
}) {
  const [copiedSku, setCopiedSku] = useState(false)

  async function handleQuickCopy(e) {
    e.stopPropagation()
    try {
      await navigator.clipboard?.writeText(product.sku)
    } catch {
      /* restricted clipboard */
    }
    setCopiedSku(true)
    window.setTimeout(() => setCopiedSku(false), 1200)
  }

  return (
    <article
      className={'opr-card' + (product.archived ? ' is-archived' : '')}
      onClick={() => onView(product, 'overview')}
    >
      {/* A. Product Image Stage (native unstretched size) */}
      <div className="opr-card-stage">
        <span className={'opr-status-badge' + (product.archived ? ' is-archived' : ' is-active')}>
          {product.archived ? 'Archived' : 'Active'}
        </span>
        <div className="opr-stage-menu">
          <ProductActionMenu
            product={product}
            onView={onView}
            onEdit={onEdit}
            onCreateTicket={onCreateTicket}
            onArchivePrompt={onArchivePrompt}
            onRestore={onRestore}
          />
        </div>
        <div className="opr-stage-art">
          <ServiceThumbnail
            serviceId={product.serviceId}
            size={72}
            className="opr-stage-img"
            fallbackClassName="opr-stage-fallback"
          />
        </div>
      </div>

      {/* B. Product Identity */}
      <div className="opr-card-body">
        <span className="opr-card-cat">{product.categoryName}</span>
        <h3 className="opr-card-name">{product.name}</h3>
        <div className="opr-card-sku-row">
          <span className="tabular-nums">{product.sku}</span>
          <button
            type="button"
            className="opr-copy-mini"
            aria-label={`Copy model number ${product.sku}`}
            onClick={handleQuickCopy}
          >
            {copiedSku ? <Check size={12} /> : <Copy size={12} />}
          </button>
        </div>

        {/* C. Warranty & Registration */}
        <div className="opr-meta-rows">
          <span>
            <ShieldCheck size={14} aria-hidden="true" />
            <span>{product.warrantyText}</span>
          </span>
          <span className="tabular-nums">
            <Package size={14} aria-hidden="true" />
            <span>
              {product.unitCount} registered {product.unitCount === 1 ? 'unit' : 'units'}
            </span>
          </span>
        </div>

        {/* D. Service Activity */}
        <div className="opr-activity-pair">
          <button
            type="button"
            className="opr-act-stat"
            onClick={(e) => {
              e.stopPropagation()
              onView(product, 'history')
            }}
          >
            <small>Open tickets</small>
            <strong className="is-teal tabular-nums">{product.openTickets}</strong>
          </button>
          <button
            type="button"
            className="opr-act-stat"
            onClick={(e) => {
              e.stopPropagation()
              onView(product, 'history')
            }}
          >
            <small>Completed</small>
            <strong className="tabular-nums">{product.completedTickets}</strong>
          </button>
        </div>

        {/* E. Product Actions */}
        <div className="opr-card-foot" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="opr-view-btn"
            onClick={() => onView(product, 'overview')}
          >
            <span>View product</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
          {!product.archived && (
            <button
              type="button"
              className="opr-ticket-btn"
              onClick={() => onCreateTicket(product.id)}
            >
              <Plus size={13} aria-hidden="true" />
              <span>Ticket</span>
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
