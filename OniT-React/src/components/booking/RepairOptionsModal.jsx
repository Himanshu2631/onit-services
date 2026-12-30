import { useEffect, useId } from 'react'
import { Check, Star, X } from 'lucide-react'
import { formatInrPrice, getTaskPricing } from '../../utils/servicePricing'
import './repairOptionsModal.css'

/**
 * Selection modal / bottom sheet listing the repair options under AC Repair.
 */
export default function RepairOptionsModal({
  open,
  title = 'AC Repair options',
  subtitle = 'Select the issue you are experiencing so we prepare the right tools.',
  options = [],
  selectedTaskId = '',
  reviewsByTaskId = new Map(),
  onSelect,
  onViewReviews,
  onClose,
}) {
  const headingId = useId()

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="rom-root" role="dialog" aria-modal="true" aria-labelledby={headingId}>
      <button type="button" className="rom-backdrop" aria-label="Close options" onClick={onClose} />

      <div className="rom-panel">
        <div className="rom-handle" aria-hidden="true" />

        <header className="rom-head">
          <div className="min-w-0">
            <h2 id={headingId} className="rom-title">{title}</h2>
            <p className="rom-sub">{subtitle}</p>
          </div>
          <button type="button" className="rom-close" aria-label="Close options modal" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <ul className="rom-list" aria-label={title}>
          {options.map((opt) => {
            const pricing = getTaskPricing(opt)
            const review = reviewsByTaskId.get(opt.id) || { isNew: true, averageRating: null, reviewCount: 0 }
            const isSelected = selectedTaskId === opt.id

            return (
              <li key={opt.id} className={'rom-item' + (isSelected ? ' is-selected' : '')}>
                <div className="rom-item-media">
                  <img
                    src={opt.image}
                    alt={opt.serviceName || opt.name}
                    className="rom-item-img"
                  />
                </div>

                <div className="rom-item-copy">
                  <h3 className="rom-item-name">{opt.serviceName || opt.name}</h3>

                  <button
                    type="button"
                    className={'rom-rating-btn' + (review.isNew ? ' is-new' : '')}
                    onClick={() => onViewReviews?.(opt)}
                  >
                    <Star
                      size={12}
                      fill={review.isNew ? 'none' : '#d99200'}
                      stroke={review.isNew ? '#00766c' : '#d99200'}
                      aria-hidden="true"
                    />
                    {review.isNew ? (
                      <span>New service</span>
                    ) : (
                      <span className="tabular-nums">
                        {review.averageRating.toFixed(2)} ({review.reviewCount})
                      </span>
                    )}
                  </button>

                  <div className="rom-price-line tabular-nums">
                    <strong>{formatInrPrice(opt.price) || pricing.displayPrice}</strong>
                  </div>

                  {opt.description && <p className="rom-item-desc">{opt.description}</p>}
                </div>

                <button
                  type="button"
                  className={'rom-select-btn' + (isSelected ? ' is-selected' : '')}
                  aria-pressed={isSelected}
                  onClick={() => {
                    onSelect?.(opt)
                    onClose?.()
                  }}
                >
                  {isSelected ? (
                    <>
                      <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                      <span>Selected</span>
                    </>
                  ) : (
                    <span>Select</span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
