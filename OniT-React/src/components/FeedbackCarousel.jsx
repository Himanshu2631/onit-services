import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react'
import { BRAND_STATS, published } from '../data/catalog'
import { getInitials } from '../utils/homepageFollowUp'
import { buildPublishedSummaries, getManualPageInfo } from '../utils/publicReviews'
import ServiceThumbnail from './common/ServiceThumbnail'
import { Stars } from './UI'
import './homepage/feedbackCarousel.css'

const SUMMARIES = buildPublishedSummaries(published)
const AVATAR_TONES = ['is-tone-a', 'is-tone-b', 'is-tone-c', 'is-tone-d']

function useCardsPerView() {
  const getCount = () => {
    if (typeof window === 'undefined') return 2
    return window.innerWidth >= 768 ? 2 : 1
  }
  const [count, setCount] = useState(getCount)
  useEffect(() => {
    const onResize = () => setCount(getCount())
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return count
}

export default function FeedbackCarousel() {
  const perView = useCardsPerView()
  const [page, setPage] = useState(0)
  const touchStartXRef = useRef(null)
  const touchStartYRef = useRef(null)

  const pageInfo = useMemo(
    () => getManualPageInfo(SUMMARIES.length, page, perView),
    [page, perView],
  )
  const visible = SUMMARIES.slice(pageInfo.start, pageInfo.end)

  function stepPage(delta) {
    const total = pageInfo.totalPages
    if (total <= 1) return
    setPage((prev) => (((prev + delta) % total) + total) % total)
  }

  function handleKeyDown(e) {
    if (pageInfo.totalPages <= 1) return
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      stepPage(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      stepPage(-1)
    }
  }

  function handleTouchStart(e) {
    if (pageInfo.totalPages <= 1 || e.touches.length !== 1) return
    touchStartXRef.current = e.touches[0].clientX
    touchStartYRef.current = e.touches[0].clientY
  }

  function handleTouchEnd(e) {
    if (pageInfo.totalPages <= 1 || touchStartXRef.current === null) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current
    const dx = endX - touchStartXRef.current
    const dy = endY - touchStartYRef.current
    touchStartXRef.current = null
    touchStartYRef.current = null
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stepPage(dx < 0 ? 1 : -1)
    }
  }

  return (
    <section
      className="hm-fb-band"
      aria-labelledby="home-reviews-heading"
      onKeyDown={handleKeyDown}
    >
      <div className="frame hm-fb-split">
        {/* Left Column (32%) — Customer Trust Summary */}
        <div className="hm-fb-summary">
          <span className="hm-fb-eyebrow">CUSTOMER EXPERIENCES</span>
          <h2 id="home-reviews-heading" className="hm-fb-heading">
            What our <span>customers say</span>
          </h2>

          <div className="hm-fb-score-row">
            <span className="hm-fb-score tabular-nums">
              {BRAND_STATS.rating}
              <span className="hm-fb-score-den">/{BRAND_STATS.ratingScale}</span>
            </span>
            <Stars />
          </div>
          <p className="hm-fb-score-label">Overall service rating</p>

          <div className="hm-fb-reach-row">
            <div className="hm-fb-avatar-stack" aria-hidden="true">
              {SUMMARIES.slice(0, 4).map((item, idx) => (
                <span
                  key={item.id}
                  className={`hm-fb-stack-avatar ${AVATAR_TONES[idx % AVATAR_TONES.length]}`}
                >
                  {getInitials(item.name)}
                </span>
              ))}
            </div>
            <span className="hm-fb-reach-text tabular-nums">
              <strong>{BRAND_STATS.customers}</strong> customers served
            </span>
          </div>

          <a
            href={BRAND_STATS.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hm-fb-source"
          >
            <span>Source · OniT Services</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>

          <Link
            to="/reviews"
            className="hm-fb-cta"
            onClick={() => window.scrollTo(0, 0)}
          >
            <span>View all reviews</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {/* Right Column (68%) — Manual Review Cards */}
        <div className="hm-fb-right">
          <div className="hm-fb-nav-bar">
            <span className="hm-fb-summaries-note">Published customer summaries</span>
            {pageInfo.totalPages > 1 && (
              <div className="hm-fb-nav-group">
                <span className="hm-fb-counter tabular-nums" aria-live="polite">
                  {pageInfo.label}
                </span>
                <button
                  type="button"
                  className="hm-fb-arrow-btn"
                  aria-label="Previous customer reviews"
                  onClick={() => stepPage(-1)}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="hm-fb-arrow-btn"
                  aria-label="Next customer reviews"
                  onClick={() => stepPage(1)}
                >
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div
            className={'hm-fb-cards' + (perView === 1 ? ' is-single' : '')}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {visible.map((item) => (
              <article key={item.id} className="hm-fb-card">
                <div className="hm-fb-card-top">
                  <div className="hm-fb-author">
                    <span className="hm-fb-avatar" aria-hidden="true">
                      {getInitials(item.name)}
                    </span>
                    <div className="min-w-0">
                      <strong className="hm-fb-name">{item.name}</strong>
                      <span className="hm-fb-category">{item.service}</span>
                    </div>
                  </div>
                  <span className="hm-fb-thumb" aria-hidden="true">
                    {item.serviceId ? (
                      <ServiceThumbnail
                        serviceId={item.serviceId}
                        size={48}
                        className="hm-fb-thumb-img"
                        fallbackClassName="hm-fb-thumb-fallback"
                      />
                    ) : (
                      <span className="hm-fb-thumb-fallback">
                        <Sparkles size={20} strokeWidth={1.8} />
                      </span>
                    )}
                  </span>
                </div>

                <h3 className="hm-fb-outcome">{item.headline}</h3>
                <p className="hm-fb-desc">{item.summary}</p>

                {item.highlights?.length > 0 && (
                  <div className="hm-fb-tags" aria-label="Experience highlights">
                    {item.highlights.map((tag) => (
                      <span key={tag} className="hm-fb-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
