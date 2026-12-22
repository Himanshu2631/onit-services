import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Star } from 'lucide-react'
import { RATING_LABELS } from '../../utils/publicReviews'
import { isEligibleForReview } from '../../data/company'
import { useApp } from '../../context/AppContext'

export default function InteractiveRatingBand() {
  const { session, completed, reviews, open } = useApp()
  const navigate = useNavigate()
  const [hoverRating, setHoverRating] = useState(0)
  const [selectedRating, setSelectedRating] = useState(0)
  const [notice, setNotice] = useState('')

  const isCustomer = session?.role === 'customer' && Boolean(session?.userId)
  const eligibleJobs = completed.filter(isEligibleForReview)
  const unreviewedJobs = eligibleJobs.filter((j) => !reviews[j.id])
  const activeRating = hoverRating || selectedRating

  function handleSelectStar(rating) {
    setSelectedRating(rating)
    if (!isCustomer) {
      navigate('/login/customer?next=/reviews', { state: { from: '/reviews' } })
      return
    }
    if (eligibleJobs.length === 0) {
      setNotice('no-bookings')
      return
    }
    setNotice('')
    const targetJob = unreviewedJobs.length === 1 ? unreviewedJobs[0] : undefined
    open('rate', {
      initialStars: rating,
      ...(targetJob ? { job: targetJob } : {}),
    })
  }

  return (
    <section className="rvp-rate-band" aria-labelledby="rvp-rate-heading">
      <div className="rvp-wrap">
        <div className="rvp-rate-inner">
        <div>
          <h2 id="rvp-rate-heading">How was your OniT experience?</h2>
          <p>Choose a star rating for a completed visit.</p>
          {notice === 'no-bookings' && (
            <div className="rvp-rate-notice" role="status">
              <span>No eligible completed visits available to review yet.</span>
              <div className="rvp-rate-notice-links">
                <Link to="/customer/bookings">
                  View bookings <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/services">
                  Explore services <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="rvp-rate-picker">
          <div
            className="rvp-star-row"
            role="group"
            aria-label="Choose a star rating from 1 to 5"
            onMouseLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((value) => {
              const filled = value <= activeRating
              return (
                <button
                  key={value}
                  type="button"
                  className={'rvp-star-btn' + (filled ? ' is-filled' : '')}
                  aria-label={`Rate ${value} out of 5 — ${RATING_LABELS[value]}`}
                  aria-pressed={value === selectedRating}
                  onMouseEnter={() => setHoverRating(value)}
                  onFocus={() => setHoverRating(value)}
                  onBlur={() => setHoverRating(0)}
                  onClick={() => handleSelectStar(value)}
                >
                  <Star
                    size={36}
                    strokeWidth={1.65}
                    fill={filled ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
          </div>
          <span className="rvp-star-caption" aria-live="polite">
            {activeRating ? RATING_LABELS[activeRating] : 'Select a rating'}
          </span>
        </div>
        </div>
      </div>
    </section>
  )
}
