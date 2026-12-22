import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Pause, Play, Sparkles } from 'lucide-react'
import { getInitials } from '../../utils/homepageFollowUp'
import {
  CAROUSEL_AUTOPLAY_MS,
  getStoryCountCaption,
  getVisibleStorySlots,
  stepStoryIndex,
  wrapStoryIndex,
} from '../../utils/publicReviews'
import ServiceThumbnail from '../common/ServiceThumbnail'

function useVisibleCardCount() {
  const compute = () => {
    if (typeof window === 'undefined') return 3
    if (window.innerWidth >= 1024) return 3
    if (window.innerWidth >= 640) return 2
    return 1
  }
  const [count, setCount] = useState(compute)
  useEffect(() => {
    const onResize = () => setCount(compute())
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return count
}

export default function CustomerStoriesCarousel({
  stories = [],
  paused = false,
  onExploreService,
}) {
  const count = Array.isArray(stories) ? stories.length : 0
  const visibleCount = useVisibleCardCount()
  const [activeIndex, setActiveIndex] = useState(0)
  const [slideDir, setSlideDir] = useState('next')
  const [userPaused, setUserPaused] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  )
  const [isInView, setIsInView] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )

  const rootRef = useRef(null)
  const touchStartXRef = useRef(null)
  const touchStartYRef = useRef(null)

  useEffect(() => {
    setActiveIndex((prev) => wrapStoryIndex(prev, count))
  }, [count])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReducedMotion(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const onVis = () => setIsTabHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  useEffect(() => {
    if (count < 2 || !rootRef.current || typeof IntersectionObserver === 'undefined') {
      return undefined
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsInView(entries[0].isIntersecting)
      },
      { threshold: 0.12 },
    )
    observer.observe(rootRef.current)
    return () => observer.disconnect()
  }, [count])

  const shouldAutoPlay =
    count > 1 &&
    !paused &&
    !userPaused &&
    !isHovered &&
    !isFocused &&
    !isTabHidden &&
    isInView &&
    !reducedMotion

  useEffect(() => {
    if (!shouldAutoPlay) return undefined
    const timer = window.setInterval(() => {
      setSlideDir('next')
      setActiveIndex((prev) => stepStoryIndex(prev, 1, count))
    }, CAROUSEL_AUTOPLAY_MS)
    return () => window.clearInterval(timer)
  }, [shouldAutoPlay, count])

  function handleStep(delta) {
    setUserPaused(true)
    setSlideDir(delta >= 0 ? 'next' : 'prev')
    setActiveIndex((prev) => stepStoryIndex(prev, delta, count))
  }

  function handleJump(targetIndex) {
    const safe = wrapStoryIndex(targetIndex, count)
    if (safe === activeIndex) {
      setUserPaused(true)
      return
    }
    setUserPaused(true)
    setSlideDir(safe > activeIndex ? 'next' : 'prev')
    setActiveIndex(safe)
  }

  function handleKeyDown(e) {
    if (count < 2) return
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      handleStep(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      handleStep(-1)
    }
  }

  function handleTouchStart(e) {
    if (count < 2 || e.touches.length !== 1) return
    touchStartXRef.current = e.touches[0].clientX
    touchStartYRef.current = e.touches[0].clientY
  }

  function handleTouchEnd(e) {
    if (count < 2 || touchStartXRef.current === null) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current
    const dx = endX - touchStartXRef.current
    const dy = endY - touchStartYRef.current
    touchStartXRef.current = null
    touchStartYRef.current = null
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      handleStep(dx < 0 ? 1 : -1)
    }
  }

  if (count === 0) return null

  const slots = getVisibleStorySlots(stories, activeIndex, visibleCount)
  const safeActive = wrapStoryIndex(activeIndex, count)

  return (
    <section
      ref={rootRef}
      className="rvp-stories"
      aria-labelledby="rvp-stories-heading"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget)) setIsFocused(false)
      }}
      onKeyDown={handleKeyDown}
    >
      {/* Section Heading Left + Count Attribution Right */}
      <div className="rvp-stories-head">
        <h2 id="rvp-stories-heading">Customer stories</h2>
        <p className="rvp-stories-note">{getStoryCountCaption(count)}</p>
      </div>

      {/* Non-overlapping equal-height card track */}
      <div
        className="rvp-track-wrap"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          key={`${safeActive}-${visibleCount}`}
          className={`rvp-cards-grid cols-${Math.min(visibleCount, count)} dir-${slideDir}`}
        >
          {slots.map(({ item, index, isActive }) => (
            <article
              key={item.id}
              className={'rvp-card' + (isActive ? ' is-active' : '')}
              onClick={() => {
                if (!isActive) handleJump(index)
              }}
            >
              <div className="rvp-card-top">
                <div className="rvp-author">
                  <span className="rvp-avatar" aria-hidden="true">
                    {getInitials(item.name)}
                  </span>
                  <div className="min-w-0">
                    <strong className="rvp-name">{item.name}</strong>
                    <span className="rvp-service">{item.service}</span>
                  </div>
                </div>

                <span className="rvp-svc-thumb" aria-hidden="true">
                  {item.serviceId ? (
                    <ServiceThumbnail
                      serviceId={item.serviceId}
                      size={52}
                      className="rvp-svc-thumb-img"
                      fallbackClassName="rvp-svc-thumb-fallback"
                    />
                  ) : (
                    <span className="rvp-svc-thumb-fallback">
                      <Sparkles size={22} strokeWidth={1.75} />
                    </span>
                  )}
                </span>
              </div>

              <h3 className="rvp-outcome">{item.headline}</h3>
              <p className="rvp-story-copy">{item.summary}</p>

              <div className="rvp-card-bottom">
                {item.highlights?.length > 0 && (
                  <div className="rvp-tags" aria-label="Experience highlights">
                    {item.highlights.map((tag) => (
                      <span key={tag} className="rvp-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="rvp-explore-cta"
                  onClick={(e) => {
                    e.stopPropagation()
                    onExploreService?.(item)
                  }}
                >
                  <span>{item.ctaLabel}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Centered Bottom Controls: Prev | Dots | Next | Pause */}
      {count > 1 && (
        <div className="rvp-bottom-controls" aria-label="Story carousel controls">
          <button
            type="button"
            className="rvp-ctrl-btn"
            aria-label="Previous customer story"
            onClick={() => handleStep(-1)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </button>

          <div className="rvp-dots" role="tablist" aria-label="Choose a customer story">
            {stories.map((item, idx) => {
              const selected = idx === safeActive
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Show story ${idx + 1} of ${count}: ${item.name}`}
                  className={'rvp-dot' + (selected ? ' is-active' : '')}
                  onClick={() => handleJump(idx)}
                />
              )
            })}
          </div>

          <button
            type="button"
            className="rvp-ctrl-btn"
            aria-label="Next customer story"
            onClick={() => handleStep(1)}
          >
            <ArrowRight size={16} aria-hidden="true" />
          </button>

          {!reducedMotion && (
            <button
              type="button"
              className="rvp-ctrl-btn rvp-pause-btn"
              aria-label={userPaused ? 'Resume automatic rotation' : 'Pause automatic rotation'}
              aria-pressed={userPaused}
              onClick={() => setUserPaused((p) => !p)}
            >
              {userPaused ? (
                <Play size={13} fill="currentColor" aria-hidden="true" />
              ) : (
                <Pause size={13} fill="currentColor" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      )}

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Showing story ${safeActive + 1} of ${count}: ${stories[safeActive].name}, ${stories[safeActive].service}`}
      </p>
    </section>
  )
}
