import { useEffect, useId } from 'react'
import { Info, Star, X } from 'lucide-react'
import './serviceReviewDrawer.css'

function formatReviewDate(ts) {
  const num = Number(ts)
  if (!Number.isFinite(num) || num <= 0) return ''
  return new Date(num).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function ServiceReviewDrawer({
  open,
  taskName,
  categoryName,
  summary,
  onClose,
}) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open || !summary) return null

  const maxCount = Math.max(
    1,
    ...(summary.distribution || []).map((row) => Number(row.count || 0)),
  )

  return (
    <div className="srd-root" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="srd-backdrop"
        aria-label="Close reviews"
        onClick={onClose}
      />

      <aside className="srd-panel">
        <div className="srd-handle" aria-hidden="true" />

        <header className="srd-head">
          <div className="min-w-0">
            <h2 id={titleId} className="srd-title">
              {taskName}
            </h2>
            <p className="srd-sub">
              {categoryName} · Customer reviews
            </p>
          </div>
          <button
            type="button"
            className="srd-close"
            aria-label="Close reviews drawer"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="srd-body">
          {summary.isNew ? (
            <div className="srd-empty">
              <span className="srd-empty-icon" aria-hidden="true">
                <Star size={24} />
              </span>
              <h3>New service</h3>
              <p>
                No verified customer reviews have been published for this service yet. Be the first
                to share feedback after your visit.
              </p>
            </div>
          ) : (
            <>
              <div className="srd-score-card">
                <div className="srd-score-left">
                  <strong className="srd-score-value tabular-nums">
                    {summary.averageRating.toFixed(2)}
                  </strong>
                  <div className="srd-stars-row" aria-label={`${summary.averageRating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={15}
                        fill={n <= Math.round(summary.averageRating) ? '#d99200' : 'none'}
                        stroke={n <= Math.round(summary.averageRating) ? '#d99200' : '#b7c7c3'}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <span className="srd-score-count tabular-nums">
                    {summary.reviewCount} review{summary.reviewCount === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="srd-bars" aria-label="Rating breakdown">
                  {summary.distribution.map((row) => (
                    <div key={row.stars} className="srd-bar-row">
                      <span className="srd-bar-label tabular-nums">{row.stars}</span>
                      <div className="srd-bar-track" aria-hidden="true">
                        <div
                          className="srd-bar-fill"
                          style={{ width: `${(row.count / maxCount) * 100}%` }}
                        />
                      </div>
                      <span className="srd-bar-count tabular-nums">{row.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {summary.items.length > 0 && (
                <ul className="srd-list" aria-label="Approved customer reviews">
                  {summary.items.map((item) => (
                    <li key={item.id} className="srd-review">
                      <div className="srd-review-top">
                        <div>
                          <strong className="srd-review-author">{item.author}</strong>
                          {item.createdAt && (
                            <span className="srd-review-date">
                              {formatReviewDate(item.createdAt)}
                            </span>
                          )}
                        </div>
                        <span className="srd-review-pill tabular-nums">
                          <Star size={12} fill="#d99200" stroke="#d99200" aria-hidden="true" />
                          {item.stars}
                        </span>
                      </div>
                      <p className="srd-review-comment">{item.comment}</p>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          <p className="srd-disclosure" role="note">
            <Info size={13} className="text-brand shrink-0" aria-hidden="true" />
            <span>
              Ratings and feedback shown are approved sample demo data from completed prototype visits.
            </span>
          </p>
        </div>
      </aside>
    </div>
  )
}
