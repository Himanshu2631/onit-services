import { Check, Star } from 'lucide-react'
import FractionalStars from './FractionalStars'

export default function RatingOverviewPanel({
  stats,
  highlights = [],
  ratingFilter = 'all',
  onToggleRating,
  onClearRating,
}) {
  const hasReviews = stats.count > 0

  return (
    <section className="prv-overview" aria-label="Rating performance overview">
      {/* LEFT — Dark Teal Overall Rating */}
      <div className="prv-ov-dark">
        <span className="prv-ov-eyebrow">Your overall rating</span>

        <div className="prv-ov-score">
          <strong className="tabular-nums">
            {hasReviews ? stats.average.toFixed(1) : '—'}
          </strong>
          {hasReviews && <span>/ 5</span>}
        </div>

        {hasReviews ? (
          <FractionalStars
            value={stats.average}
            size={20}
            emptyColor="rgba(255,255,255,0.22)"
          />
        ) : (
          <span className="prv-ov-none">Awaiting approved reviews</span>
        )}

        <small className="prv-ov-sub tabular-nums">
          {hasReviews
            ? `Based on ${stats.count} customer ${stats.count === 1 ? 'review' : 'reviews'}`
            : 'Completed visits receive ratings here'}
        </small>
      </div>

      {/* MIDDLE — Interactive Rating Breakdown */}
      <div className="prv-ov-mid">
        <div className="prv-ov-head">
          <h2>Rating breakdown</h2>
          {ratingFilter !== 'all' && (
            <button type="button" className="prv-clear-mini" onClick={onClearRating}>
              Clear
            </button>
          )}
        </div>

        <ul className="prv-dist-list">
          {stats.distribution.map((row) => {
            const active = ratingFilter === String(row.stars)
            return (
              <li key={row.stars}>
                <button
                  type="button"
                  aria-pressed={active}
                  disabled={!hasReviews}
                  className={'prv-dist-row' + (active ? ' is-selected' : '')}
                  onClick={() => onToggleRating(String(row.stars))}
                >
                  <span className="prv-dist-label tabular-nums">
                    <span>{row.stars}</span>
                    <Star size={12} fill="#F5A623" stroke="#F5A623" aria-hidden="true" />
                  </span>
                  <span className="prv-dist-track" aria-hidden="true">
                    <span className="prv-dist-fill" style={{ width: `${row.pct}%` }} />
                  </span>
                  <span className="prv-dist-pct tabular-nums">{row.pct}%</span>
                  <span className="prv-dist-cnt tabular-nums">{row.count}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {/* RIGHT — Customer Feedback Highlights */}
      <div className="prv-ov-right">
        <h2>Customer feedback highlights</h2>
        {!hasReviews ? (
          <p className="prv-hl-empty">
            Common themes from approved customer comments will appear here.
          </p>
        ) : highlights.length === 0 ? (
          <p className="prv-hl-empty">
            No recurring highlight tags matched the current approved comments yet.
          </p>
        ) : (
          <>
            <ul className="prv-hl-list">
              {highlights.map((h) => (
                <li key={h.key}>
                  <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                  <span>{h.label}</span>
                </li>
              ))}
            </ul>
            {stats.count < 5 && (
              <small className="prv-hl-note">
                Extracted from {stats.count} approved {stats.count === 1 ? 'review' : 'reviews'} —
                not a trend indicator.
              </small>
            )}
          </>
        )}
      </div>
    </section>
  )
}
