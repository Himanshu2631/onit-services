import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { formatAddressDisplay } from '../../../utils/customerAddresses'

export default function DeleteAddressModal({
  address,
  pinCoverage = [],
  onCancel,
  onConfirm,
}) {
  const titleId = useId()
  const keepBtnRef = useRef(null)

  useEffect(() => {
    if (!address) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => keepBtnRef.current?.focus(), 20)
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [address, onCancel])

  if (!address) return null

  const { primaryLine, locationLine } = formatAddressDisplay(address, pinCoverage)

  return (
    <div className="addr-modal-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="addr-drawer-backdrop"
        aria-label="Close delete confirmation"
        onClick={onCancel}
      />
      <div className="addr-modal-card">
        <div className="addr-modal-head">
          <h2 id={titleId}>Delete this address?</h2>
          <button type="button" className="close" aria-label="Close" onClick={onCancel}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="addr-delete-preview">
          <strong>{address.label}</strong>
          <span>{primaryLine}</span>
          <span className="tabular-nums">{locationLine}</span>
        </div>

        <p className="addr-modal-copy">
          This address will be removed from your saved locations. Existing bookings will keep their
          original address.
        </p>

        <div className="addr-modal-actions">
          <button
            ref={keepBtnRef}
            type="button"
            className="outline-btn"
            onClick={onCancel}
          >
            Keep address
          </button>
          <button
            type="button"
            className="addr-delete-confirm-btn"
            onClick={() => onConfirm(address)}
          >
            Delete address
          </button>
        </div>
      </div>
    </div>
  )
}
