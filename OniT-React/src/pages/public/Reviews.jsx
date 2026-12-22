import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Check, SquarePen, Users } from 'lucide-react'
import { BRAND_STATS, getServiceById, published } from '../../data/catalog'
import { isEligibleForReview } from '../../data/company'
import { buildPublishedSummaries, deriveOverallHighlights } from '../../utils/publicReviews'
import { useApp } from '../../context/AppContext'
import { Stars } from '../../components/UI'
import CustomerStoriesCarousel from '../../components/reviews/CustomerStoriesCarousel'
import InteractiveRatingBand from '../../components/reviews/InteractiveRatingBand'
import ReviewsFAQ from '../../components/reviews/ReviewsFAQ'
import '../../components/reviews/reviewsPage.css'

const PUBLISHED_SUMMARIES = buildPublishedSummaries(published)
const HIGHLIGHTS = deriveOverallHighlights(PUBLISHED_SUMMARIES, 3)

export default function ReviewsPage() {
  const { completed, open, modal, state, area } = useApp()
  const navigate = useNavigate()
  const eligibleJobs = useMemo(() => completed.filter(isEligibleForReview), [completed])
  const isReviewDialogOpen = modal?.kind === 'rate'
  const currentPin = Number.isInteger(area)
    ? state.pincodeCoverage[area]?.pincode || ''
    : ''

  function handleExploreService(story) {
    if (story?.serviceId && getServiceById(story.serviceId)) {
      open('category', {
        serviceId: story.serviceId,
        pin: currentPin,
        location: area,
      })
      return
    }
    navigate('/services')
    window.scrollTo(0, 0)
  }

  return (
    <div className="rvp-page">
      <div className="rvp-wrap rvp-top">
        {/* 1. Reviews Header + Write a Review */}
        <header className="rvp-header">
          <div className="min-w-0">
            <h1>
              What our <span>customers say</span>
            </h1>
            <p className="rvp-sub">
              From a leaking pipe to a same-day AC repair, see how each visit went.
            </p>
          </div>
          <button
            type="button"
            className="btn rvp-cta"
            disabled={!eligibleJobs.length}
            title={
              eligibleJobs.length
                ? 'Write a review for a completed visit'
                : 'Complete a booking to leave a review'
            }
            onClick={() => open('rate')}
          >
            <SquarePen size={16} aria-hidden="true" />
            <span>Write a review</span>
          </button>
        </header>

        {/* 2. Customer Trust Summary */}
        <section
          className={'rvp-trust-summary' + (HIGHLIGHTS.length === 0 ? ' is-two-col' : '')}
          aria-label="Published service rating overview"
        >
          <div className="rvp-sum-col">
            <div className="rvp-score-line">
              <span className="rvp-score tabular-nums">
                {BRAND_STATS.rating}
                <span className="rvp-score-den">/{BRAND_STATS.ratingScale}</span>
              </span>
              <Stars />
            </div>
            <p className="rvp-sum-label">Overall service rating</p>
            <a
              href={BRAND_STATS.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rvp-source-link"
            >
              <span>Source · OniT Services</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </div>

          <div className="rvp-sum-col">
            <div className="rvp-reach-line">
              <strong className="rvp-reach-value tabular-nums">{BRAND_STATS.customers}</strong>
              <Users size={22} strokeWidth={2} className="rvp-reach-icon" aria-hidden="true" />
            </div>
            <p className="rvp-sum-label">Customers served</p>
          </div>

          {HIGHLIGHTS.length > 0 && (
            <div className="rvp-sum-col">
              <h2 className="rvp-hi-heading">What customers appreciate</h2>
              <ul className="rvp-hi-list">
                {HIGHLIGHTS.map((label) => (
                  <li key={label}>
                    <Check
                      size={15}
                      className="rvp-hi-check"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* 3. Non-Overlapping Customer Stories Carousel */}
        <CustomerStoriesCarousel
          stories={PUBLISHED_SUMMARIES}
          paused={isReviewDialogOpen}
          onExploreService={handleExploreService}
        />
      </div>

      {/* 4. Full-Width Interactive Star Rating Band */}
      <InteractiveRatingBand />

      {/* 5. How Reviews Work FAQ */}
      <ReviewsFAQ />
    </div>
  )
}
