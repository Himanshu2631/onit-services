import { useId } from 'react'
import { computeStarFillPercentages } from '../../../utils/providerReviews'

const STAR_PATH =
  'M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.12 6.5L12 17.3l-5.85 3.07 1.12-6.5-4.72-4.6 6.53-.95L12 2.4z'

export default function FractionalStars({
  value = 0,
  size = 18,
  emptyColor = '#D5DFDC',
  fillColor = '#F5A623',
}) {
  const baseId = useId()
  const fills = computeStarFillPercentages(value)

  return (
    <span
      className="prv-stars"
      role="img"
      aria-label={`${Number(value || 0).toFixed(1)} out of 5 stars`}
    >
      {fills.map((pct, idx) => {
        const gradId = `${baseId}-s-${idx}`
        return (
          <svg
            key={idx}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            {pct > 0 && pct < 100 && (
              <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset={`${pct}%`} stopColor={fillColor} />
                  <stop offset={`${pct}%`} stopColor={emptyColor} />
                </linearGradient>
              </defs>
            )}
            <path
              d={STAR_PATH}
              fill={
                pct >= 100
                  ? fillColor
                  : pct <= 0
                    ? emptyColor
                    : `url(#${gradId})`
              }
            />
          </svg>
        )
      })}
    </span>
  )
}
