import { useState } from 'react'
import { Star } from 'lucide-react'
import { INLINE_RATING_LABELS } from '../../../utils/customerOverview'

export default function InlineReviewStars({
  serviceLabel = 'service',
  onSelectRating,
}) {
  const [hovered, setHovered] = useState(0)

  function handleKeyDown(e, star) {
    let next = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(5, star + 1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(1, star - 1)
    else if (e.key === 'Home') next = 1
    else if (e.key === 'End') next = 5
    if (next === null) return
    e.preventDefault()
    setHovered(next)
    const btn = e.currentTarget.parentElement?.querySelector(`[data-inline-star="${next}"]`)
    btn?.focus()
  }

  return (
    <div className="co-inline-stars-wrap">
      <div
        className="co-inline-stars"
        role="group"
        aria-label={`Rate your ${serviceLabel} from 1 to 5 stars`}
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= hovered
          return (
            <button
              key={star}
              type="button"
              data-inline-star={star}
              aria-label={`${star} star${star > 1 ? 's' : ''} — ${INLINE_RATING_LABELS[star]}`}
              className={'co-inline-star-btn' + (active ? ' is-filled' : '')}
              onMouseEnter={() => setHovered(star)}
              onFocus={() => setHovered(star)}
              onBlur={() => setHovered(0)}
              onKeyDown={(e) => handleKeyDown(e, star)}
              onClick={() => onSelectRating?.(star)}
            >
              <Star
                size={22}
                strokeWidth={1.8}
                fill={active ? '#f5b233' : 'none'}
                stroke={active ? '#d99316' : '#94a8a4'}
                aria-hidden="true"
              />
            </button>
          )
        })}
      </div>
      <span className="co-inline-star-caption" aria-live="polite">
        {hovered > 0 ? INLINE_RATING_LABELS[hovered] : 'Select a star to review'}
      </span>
    </div>
  )
}
