import { useEffect, useMemo, useRef, useState } from 'react'
import { Info, Star } from 'lucide-react'
import {
  enrichProviderReviews,
  filterAndSortProviderReviews,
} from '../../../utils/providerReviews'
import RatingOverviewPanel from './RatingOverviewPanel'
import ReviewCard from './ReviewCard'
import ServiceTipsPanel from './ServiceTipsPanel'
import './providerReviews.css'

export default function ProviderReviewsPage({
  provider,
  jobs = [],
  reviews = [],
  onOpenJobDetail = null,
}) {
  const [serviceFilter, setServiceFilter] = useState('all')
  const [ratingFilter, setRatingFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [infoOpen, setInfoOpen] = useState(false)
  const infoRef = useRef(null)

  useEffect(() => {
    setServiceFilter('all')
    setRatingFilter('all')
    setSortBy('newest')
  }, [provider?.id])

  useEffect(() => {
    if (!infoOpen) return undefined
    const onDown = (e) => {
      if (infoRef.current && !infoRef.current.contains(e.target)) setInfoOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setInfoOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [infoOpen])

  const { stats, items, serviceOptions, highlights } = useMemo(
    () => enrichProviderReviews({ reviews, jobs, providerId: provider?.id }),
    [reviews, jobs, provider?.id],
  )

  const filtered = useMemo(
    () => filterAndSortProviderReviews(items, { serviceFilter, ratingFilter, sortBy }),
    [items, serviceFilter, ratingFilter, sortBy],
  )

  const isFiltered = serviceFilter !== 'all' || ratingFilter !== 'all'

  function handleToggleRating(starsStr) {
    setRatingFilter((prev) => (prev === starsStr ? 'all' : starsStr))
  }

  function handleClearFilters() {
    setServiceFilter('all')
    setRatingFilter('all')
    setSortBy('newest')
  }

  return (
    <div className="prov-reviews-page">
      {/* 1. Page Header */}
      <header className="prv-header">
        <div>
          <div className="prv-title-row">
            <h1>Ratings &amp; Reviews</h1>
            <div className="prv-info-wrap" ref={infoRef}>
              <button
                type="button"
                className="prv-info-btn"
                aria-label="How your rating is calculated"
                aria-expanded={infoOpen}
                onClick={() => setInfoOpen((v) => !v)}
              >
                <Info size={16} aria-hidden="true" />
              </button>
              {infoOpen && (
                <div className="prv-info-pop" role="note">
                  <strong>How your rating is calculated</strong>
                  Your rating is based on approved feedback from customers you have served. Reviews
                  awaiting approval are excluded.
                </div>
              )}
            </div>
          </div>
          <p>See what customers appreciate about your work and discover where you can improve.</p>
        </div>
      </header>

      {/* 2. Unified Three-Column Rating Overview */}
      <RatingOverviewPanel
        stats={stats}
        highlights={highlights}
        ratingFilter={ratingFilter}
        onToggleRating={handleToggleRating}
        onClearRating={() => setRatingFilter('all')}
      />

      {/* 3. Customer Feedback Section */}
      <section className="prv-feedback-sec" aria-labelledby="prv-fb-heading">
        <div className="prv-fb-head">
          <div>
            <div className="prv-fb-title-row">
              <h2 id="prv-fb-heading">Customer feedback</h2>
              <span className="prv-count-badge tabular-nums">{filtered.length}</span>
            </div>
            <p>Feedback from your completed service visits.</p>
          </div>

          {items.length > 0 && (
            <div className="prv-filters">
              <select
                className="prv-select"
                aria-label="Filter by service"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
              >
                <option value="all">All services</option>
                {serviceOptions.map((svc) => (
                  <option key={svc.id} value={svc.id}>
                    {svc.name}
                  </option>
                ))}
              </select>

              <select
                className="prv-select"
                aria-label="Filter by star rating"
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value)}
              >
                <option value="all">All ratings</option>
                {[5, 4, 3, 2, 1].map((s) => (
                  <option key={s} value={String(s)}>
                    {s} {s === 1 ? 'star' : 'stars'}
                  </option>
                ))}
              </select>

              <select
                className="prv-select"
                aria-label="Sort reviews"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="highest">Highest rating</option>
                <option value="lowest">Lowest rating</option>
              </select>

              {isFiltered && (
                <button type="button" className="prv-clear-btn" onClick={handleClearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>

        {items.length === 0 ? (
          <div className="prv-empty">
            <span className="prv-empty-icon" aria-hidden="true">
              <Star size={24} strokeWidth={1.8} />
            </span>
            <h3>Your first review will appear here</h3>
            <p>
              Customer feedback will appear here once your completed services receive approved
              reviews.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="prv-empty is-compact">
            <h3>No reviews match these filters.</h3>
            <button type="button" className="prv-btn-outline" onClick={handleClearFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="prv-grid">
            {filtered.map((rev) => (
              <ReviewCard key={rev.id} review={rev} onOpenJob={onOpenJobDetail} />
            ))}
          </div>
        )}
      </section>

      {/* 4. General Service Tips */}
      <ServiceTipsPanel />
    </div>
  )
}
