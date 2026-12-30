import { Check, ChevronDown, Clock, Plus, Star, Tag } from 'lucide-react'
import './serviceListingCard.css'

/**
 * Common reusable nested sub-service card component in OniT branding.
 * Used uniformly across Repairs, Services & Cleaning, Installation/Uninstallation,
 * and all other service categories containing sub-services.
 */
export default function ServiceListingCard({
  title,
  imageSrc,
  imageAlt,
  imageFit = 'cover',
  promotionalLabel = '',
  ratingSummary,
  priceDisplay,
  originalPriceFormatted = '',
  priceSublabel = '',
  durationLabel = '',
  unitPriceFormatted = '',
  isDiagnosis = false,
  description = '',
  inclusions = [],
  exclusions = [],
  optionCount = 0,
  isSelected = false,
  detailsOpen = false,
  detailsId,
  onSelect,
  onToggleDetails,
  onViewReviews,
}) {
  const isNew = !ratingSummary || ratingSummary.isNew
  const bullets =
    Array.isArray(inclusions) && inclusions.length > 0
      ? inclusions.slice(0, 2)
      : description
        ? [description]
        : []

  return (
    <article className={'slc-card' + (isSelected ? ' is-selected' : '')}>
      <div className="slc-top">
        <div className="slc-left">
          {promotionalLabel && (
            <span className="slc-promo">{promotionalLabel}</span>
          )}

          <h3 className="slc-title">{title}</h3>

          <button
            type="button"
            className={'slc-rating-btn' + (isNew ? ' is-new' : '')}
            aria-label={
              isNew
                ? `${title}: New service. View reviews`
                : `${title}: ${ratingSummary.averageRating.toFixed(2)} stars from ${ratingSummary.reviewCount} reviews. View reviews`
            }
            onClick={onViewReviews}
          >
            <span className={'slc-rating-star' + (isNew ? ' is-new' : '')} aria-hidden="true">
              <Star size={12} fill={isNew ? 'none' : 'currentColor'} strokeWidth={2.2} />
            </span>
            {isNew ? (
              <span className="slc-rating-text is-new">New service</span>
            ) : (
              <span className="slc-rating-text tabular-nums">
                {ratingSummary.averageRating.toFixed(2)} ({ratingSummary.reviewCount}{' '}
                review{ratingSummary.reviewCount === 1 ? '' : 's'})
              </span>
            )}
          </button>

          <div className="slc-price-row">
            <strong className={'slc-price tabular-nums' + (isDiagnosis ? ' is-diagnosis' : '')}>
              {priceDisplay}
            </strong>
            {originalPriceFormatted && (
              <s className="slc-original tabular-nums">{originalPriceFormatted}</s>
            )}
            {durationLabel && (
              <span className="slc-duration tabular-nums">
                <span className="slc-dot" aria-hidden="true">•</span>
                <Clock size={12} aria-hidden="true" />
                <span>{durationLabel}</span>
              </span>
            )}
          </div>

          {priceSublabel && <p className="slc-price-sub tabular-nums">{priceSublabel}</p>}

          {unitPriceFormatted && (
            <span className="slc-unit tabular-nums">
              <Tag size={13} aria-hidden="true" />
              <span>{unitPriceFormatted}</span>
            </span>
          )}

          {bullets.length > 0 && (
            <ul className="slc-bullets">
              {bullets.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="slc-media">
          <img
            src={imageSrc}
            alt={imageAlt || title}
            className={'slc-img' + (imageFit === 'contain' ? ' is-contain' : '')}
            loading="lazy"
          />
        </div>
      </div>

      <div className="slc-footer">
        <button
          type="button"
          className="slc-details-toggle"
          aria-expanded={detailsOpen}
          aria-controls={detailsId}
          onClick={onToggleDetails}
        >
          <span>{detailsOpen ? 'Hide details' : 'View details'}</span>
          <ChevronDown
            size={15}
            className={'slc-chevron' + (detailsOpen ? ' is-open' : '')}
            aria-hidden="true"
          />
        </button>

        <div className="slc-actions">
          {optionCount > 0 && (
            <span className="slc-option-count tabular-nums">
              {optionCount} option{optionCount === 1 ? '' : 's'}
            </span>
          )}

          <button
            type="button"
            className={'slc-select-btn' + (isSelected ? ' is-selected' : '')}
            aria-pressed={isSelected}
            aria-label={
              optionCount > 0
                ? `Select ${title}, ${optionCount} options`
                : isSelected
                  ? `${title} selected`
                  : `Select ${title}`
            }
            onClick={onSelect}
          >
            {isSelected && optionCount === 0 ? (
              <>
                <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                <span>Selected</span>
              </>
            ) : (
              <>
                <span>Select</span>
                <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {detailsOpen && (inclusions.length > 0 || exclusions.length > 0) && (
        <div id={detailsId} className="slc-details-panel">
          <div className="slc-details-grid">
            {inclusions.length > 0 && (
              <div>
                <strong>What to expect</strong>
                <ul>
                  {inclusions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            {exclusions.length > 0 && (
              <div>
                <strong>Not included</strong>
                <ul>
                  {exclusions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  )
}
