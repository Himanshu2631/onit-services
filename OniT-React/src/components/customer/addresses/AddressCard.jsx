import { useEffect, useRef, useState } from 'react'
import {
  Building2,
  CheckCircle2,
  Clock,
  House,
  Info,
  MapPin,
  MoreVertical,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react'
import { formatAddressDisplay } from '../../../utils/customerAddresses'

const LABEL_ICONS = {
  Home: House,
  Work: Building2,
  Other: MapPin,
}

export default function AddressCard({
  address,
  pinCoverage,
  onEdit,
  onSetDefault,
  onDelete,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuWrapRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (e) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const Icon = LABEL_ICONS[address.label] || MapPin
  const { primaryLine, locationLine, coverage } = formatAddressDisplay(address, pinCoverage)
  const CoverageIcon =
    coverage.status === 'available'
      ? CheckCircle2
      : coverage.status === 'pending'
        ? Clock
        : Info

  return (
    <article className={'addr-card' + (address.isDefault ? ' is-default' : '')}>
      <div className="addr-card-top">
        <div className="addr-card-head">
          <span className="addr-type-icon" aria-hidden="true">
            <Icon size={21} strokeWidth={1.9} />
          </span>
          <h2 className="addr-card-label">{address.label}</h2>
        </div>

        {address.isDefault && (
          <span className="addr-default-badge">
            <CheckCircle2 size={13} strokeWidth={2.3} aria-hidden="true" />
            <span>Default</span>
          </span>
        )}
      </div>

      <div className="addr-card-body">
        <p className="addr-line-primary">{primaryLine}</p>
        <p className="addr-line-location tabular-nums">{locationLine}</p>
        {coverage.label && (
          <span className={'addr-coverage is-' + coverage.status}>
            <CoverageIcon size={14} strokeWidth={2.1} aria-hidden="true" />
            <span>{coverage.label}</span>
          </span>
        )}
      </div>

      <div className="addr-card-foot">
        <div className="addr-card-actions">
          {address.isDefault ? (
            <button
              type="button"
              className="addr-btn-sm addr-btn-ghost"
              onClick={() => onEdit(address)}
            >
              <Pencil size={14} aria-hidden="true" />
              <span>Edit address</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="addr-btn-sm addr-btn-primary-soft"
                onClick={() => onSetDefault(address)}
              >
                <Star size={14} aria-hidden="true" />
                <span>Set as default</span>
              </button>
              <button
                type="button"
                className="addr-btn-sm addr-btn-ghost"
                onClick={() => onEdit(address)}
              >
                <Pencil size={14} aria-hidden="true" />
                <span>Edit</span>
              </button>
            </>
          )}
        </div>

        <div className="addr-menu-wrap" ref={menuWrapRef}>
          <button
            type="button"
            className="addr-menu-trigger"
            aria-label={`More actions for ${address.label} address`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <MoreVertical size={18} aria-hidden="true" />
          </button>

          {menuOpen && (
            <div className="addr-menu-pop" role="menu">
              <button
                type="button"
                role="menuitem"
                className="addr-menu-item is-danger"
                onClick={() => {
                  setMenuOpen(false)
                  onDelete(address)
                }}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Delete address</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
