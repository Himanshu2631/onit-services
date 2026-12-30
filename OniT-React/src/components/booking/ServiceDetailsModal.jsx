import { useEffect, useId } from 'react'
import { Check, Clock, Info, Plus, Star, X } from 'lucide-react'
import './serviceDetailsModal.css'

/**
 * Details modal / bottom sheet for View details on ServiceListingCard.
 */
export default function ServiceDetailsModal({
  open,
  title,
  categoryName,
  imageSrc,
  description,
  priceDisplay,
  priceSublabel = '',
  durationLabel = '',
  included = [],
  excluded = [],
  ratingSummary,
  actionLabel = 'Add service',
  onAction,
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

  const isNew = !ratingSummary || ratingSummary.isNew

  return (
    <div className="sdm-root" role="dialog" aria-modal="true" aria-labelledby={headingId}>
      <button type="button" className="sdm-backdrop" aria-label="Close details" onClick={onClose} />

      <div className="sdm-panel">
        <div className="sdm-handle" aria-hidden="true" />

        <div className="sdm-hero">
          <img src={imageSrc} alt={title} className="sdm-hero-img" />
          <button
            type="button"
            className="sdm-close"
            aria-label="Close service details"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sdm-body">
          <div className="sdm-head">
            <span className="sdm-cat">{categoryName}</span>
            <h2 id={headingId} className="sdm-title">{title}</h2>

            <div className="sdm-meta">
              <strong className="sdm-price tabular-nums">{priceDisplay}</strong>
              {durationLabel && (
                <span className="sdm-duration tabular-nums">
                  <Clock size={13} aria-hidden="true" />
                  <span>{durationLabel}</span>
                </span>
              )}
            </div>
            {priceSublabel && <p className="sdm-subprice tabular-nums">{priceSublabel}</p>}

            <div className="sdm-rating">
              <Star
                size={13}
                fill={isNew ? 'none' : '#d99200'}
                stroke={isNew ? '#00766c' : '#d99200'}
                aria-hidden="true"
              />
              {isNew ? (
                <span className="is-new">New service</span>
              ) : (
                <span className="tabular-nums">
                  {ratingSummary.averageRating.toFixed(2)} ({ratingSummary.reviewCount}{' '}
                  review{ratingSummary.reviewCount === 1 ? '' : 's'})
                </span>
              )}
            </div>
          </div>

          {description && <p className="sdm-desc">{description}</p>}

          {included.length > 0 && (
            <section className="sdm-sec">
              <h3>What&apos;s included</h3>
              <ul className="sdm-list is-inc">
                {included.map((item) => (
                  <li key={item}>
                    <Check size={14} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {excluded.length > 0 && (
            <section className="sdm-sec">
              <h3>What&apos;s excluded</h3>
              <ul className="sdm-list is-exc">
                {excluded.map((item) => (
                  <li key={item}>
                    <X size={14} className="text-muted shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {ratingSummary?.items?.length > 0 && (
            <section className="sdm-sec">
              <h3>Recent reviews</h3>
              <div className="sdm-reviews">
                {ratingSummary.items.slice(0, 3).map((rev) => (
                  <article key={rev.id} className="sdm-rev">
                    <div className="sdm-rev-top">
                      <strong>{rev.author}</strong>
                      <span className="tabular-nums">
                        <Star size={11} fill="#d99200" stroke="#d99200" aria-hidden="true" />
                        {rev.stars}
                      </span>
                    </div>
                    <p>{rev.comment}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          <p className="sdm-note" role="note">
            <Info size={13} className="text-brand shrink-0" aria-hidden="true" />
            <span>Prices, durations and sample reviews shown are prototype demo data.</span>
          </p>
        </div>

        <footer className="sdm-foot">
          <button
            type="button"
            className="btn sdm-cta"
            onClick={() => {
              onAction?.()
              onClose?.()
            }}
          >
            <span>{actionLabel}</span>
            <Plus size={16} aria-hidden="true" />
          </button>
        </footer>
      </div>
    </div>
  )
}
