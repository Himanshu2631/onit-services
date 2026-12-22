import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Headset,
  Info,
  Star,
} from 'lucide-react'
import { getServiceById, validateFeedback } from '../../data/catalog'
import { usePlatform } from '../../context/AppContext'
import {
  COMMENT_MAX_LENGTH,
  COMMENT_PREVIEW_LENGTH,
  CUSTOMER_RATING_LABELS,
  RATING_FILTER_OPTIONS,
  REVIEW_SORT_OPTIONS,
  SUBMITTED_REVIEWS_PAGE_SIZE,
  buildReviewMonthOptions,
  filterAndSortSubmittedReviews,
  getSuggestionsForRating,
  loadReviewDrafts,
  reconcileTagsForRating,
  resolveSelectedPendingJobId,
  saveReviewDrafts,
} from '../../utils/customerReviews'
import MonthFilterSelect from '../../components/common/MonthFilterSelect'
import ServiceThumbnail from '../../components/common/ServiceThumbnail'
import BookingDetailsDrawer from '../../components/customer/BookingDetailsDrawer'

function fmtDate(ts, fallback = '') {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return fallback
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function emptyDraft() {
  return { stars: 0, tags: [], comment: '' }
}

export default function CustomerReviewsView() {
  const { session, selectors, actions } = usePlatform()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const textareaRef = useRef(null)
  const toastTimerRef = useRef(null)

  const customerId = session.userId
  const pendingJobs = selectors.pendingReviewsForCustomer(customerId)
  const allJobs = selectors.jobsForSession(session)
  const submittedReviews = selectors.reviewsForSession(session)
  const pendingReviewIds = useMemo(
    () => new Set(pendingJobs.map((j) => j.id)),
    [pendingJobs],
  )

  const [drafts, setDrafts] = useState(() => loadReviewDrafts(customerId))
  const [selectedJobId, setSelectedJobId] = useState(() =>
    resolveSelectedPendingJobId(pendingJobs, searchParams.get('jobId') || ''),
  )
  const [hoverStar, setHoverStar] = useState(0)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState('')
  const [monthFilter, setMonthFilter] = useState('all')
  const [ratingFilter, setRatingFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [visibleLimit, setVisibleLimit] = useState(SUBMITTED_REVIEWS_PAGE_SIZE)
  const [expandedIds, setExpandedIds] = useState(() => new Set())
  const [drawerJobId, setDrawerJobId] = useState('')

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  // Sync draft store when active customer identity changes
  useEffect(() => {
    setDrafts(loadReviewDrafts(customerId))
    setError('')
    setHoverStar(0)
    setToast('')
    setMonthFilter('all')
    setRatingFilter('all')
    setSortBy('newest')
    setVisibleLimit(SUBMITTED_REVIEWS_PAGE_SIZE)
  }, [customerId])

  // Honor ?jobId=... deep links from My Bookings / Overview
  useEffect(() => {
    const requested = searchParams.get('jobId') || ''
    if (requested && pendingJobs.some((j) => j.id === requested)) {
      setSelectedJobId(requested)
      setError('')
    }
  }, [searchParams, pendingJobs])

  // Persist unsaved drafts in sessionStorage across navigation
  useEffect(() => {
    saveReviewDrafts(customerId, drafts)
  }, [customerId, drafts])

  const activeJobId = resolveSelectedPendingJobId(pendingJobs, selectedJobId)
  const activeJob = pendingJobs.find((j) => j.id === activeJobId) || null
  const otherPendingJobs = useMemo(
    () => pendingJobs.filter((j) => j.id !== activeJobId),
    [pendingJobs, activeJobId],
  )
  const activeService = activeJob ? getServiceById(activeJob.serviceId) : null
  const activeProviderName = activeJob
    ? selectors.providerName(activeJob.assignedProviderId)
    : ''
  const activeDraft = activeJobId ? (drafts[activeJobId] || emptyDraft()) : emptyDraft()
  const { stars, tags, comment } = activeDraft
  const displayedStar = hoverStar || stars
  const suggestions = getSuggestionsForRating(stars)
  const showRecovery = stars === 1 || stars === 2

  const monthOptions = useMemo(
    () => buildReviewMonthOptions(submittedReviews),
    [submittedReviews],
  )
  const effectiveMonth =
    monthFilter === 'all' || monthOptions.some((o) => o.key === monthFilter)
      ? monthFilter
      : 'all'

  const filteredReviews = useMemo(
    () =>
      filterAndSortSubmittedReviews(submittedReviews, {
        month: effectiveMonth,
        rating: ratingFilter,
        sortBy,
      }),
    [submittedReviews, effectiveMonth, ratingFilter, sortBy],
  )

  const visibleReviews = filteredReviews.slice(0, visibleLimit)
  const hasActiveHistoryFilters =
    effectiveMonth !== 'all' || ratingFilter !== 'all' || sortBy !== 'newest'

  const drawerJob = allJobs.find((j) => j.id === drawerJobId) || null

  function showToast(message) {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    setToast(message)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 5000)
  }

  function updateDraft(jobId, patch) {
    if (!jobId) return
    setDrafts((prev) => {
      const current = prev[jobId] || emptyDraft()
      const next = typeof patch === 'function' ? patch(current) : { ...current, ...patch }
      return { ...prev, [jobId]: next }
    })
  }

  function handleSelectJob(jobId) {
    setSelectedJobId(jobId)
    setHoverStar(0)
    setError('')
    setSearchParams({ jobId }, { replace: true })
  }

  function handleStarSelect(nextStar) {
    if (!activeJobId) return
    updateDraft(activeJobId, (cur) => ({
      ...cur,
      stars: nextStar,
      tags: reconcileTagsForRating(cur.tags, nextStar),
    }))
    if (error) setError('')
  }

  function handleStarKeyDown(e, index) {
    let next = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(5, index + 1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(1, index - 1)
    else if (e.key === 'Home') next = 1
    else if (e.key === 'End') next = 5
    if (next !== null) {
      e.preventDefault()
      handleStarSelect(next)
      const target = e.currentTarget.parentElement?.querySelector(`[data-star="${next}"]`)
      target?.focus()
    }
  }

  function toggleTag(tag) {
    if (!activeJobId) return
    updateDraft(activeJobId, (cur) => {
      const exists = cur.tags.includes(tag)
      return {
        ...cur,
        tags: exists ? cur.tags.filter((t) => t !== tag) : [...cur.tags, tag],
      }
    })
  }

  function handleGetSupport() {
    if (!activeJob) return
    saveReviewDrafts(customerId, drafts)
    navigate(`/customer/support?jobId=${encodeURIComponent(activeJob.id)}`)
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!activeJob || submitting || stars < 1) return
    const msg = validateFeedback({ stars, comment })
    if (msg) {
      setError(msg)
      textareaRef.current?.focus()
      return
    }
    if (comment.trim().length > COMMENT_MAX_LENGTH) {
      setError(`Keep your review within ${COMMENT_MAX_LENGTH} characters.`)
      return
    }

    setError('')
    setSubmitting(true)
    const submittedId = activeJob.id
    const nextPending = pendingJobs.find((j) => j.id !== submittedId) || null

    actions.submitReview({
      jobId: submittedId,
      customerId,
      stars,
      tags,
      comment: comment.trim(),
    })

    // Clear only the submitted booking's draft; preserve other drafts
    setDrafts((prev) => {
      const copy = { ...prev }
      delete copy[submittedId]
      return copy
    })
    setHoverStar(0)
    setSelectedJobId(nextPending?.id || '')
    setSubmitting(false)
    showToast('Thank you for sharing your feedback!')

    if (searchParams.get('jobId')) {
      setSearchParams({}, { replace: true })
    }
  }

  function handleClearHistoryFilters() {
    setMonthFilter('all')
    setRatingFilter('all')
    setSortBy('newest')
    setVisibleLimit(SUBMITTED_REVIEWS_PAGE_SIZE)
  }

  function toggleExpanded(reviewId) {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(reviewId)) next.delete(reviewId)
      else next.add(reviewId)
      return next
    })
  }

  return (
    <div className="rv-page">
      {/* 1. Compact Header */}
      <header className="rv-header">
        <div>
          <h1>My Reviews</h1>
          <p className="rv-summary">
            Share your service experience and revisit your previous feedback.
          </p>
        </div>
        <div className="rv-demo-note" role="note">
          <Info size={14} className="text-brand shrink-0" aria-hidden="true" />
          <span>Reviews are saved locally in this prototype.</span>
        </div>
      </header>

      {toast && (
        <div className="prof-saved-banner rv-toast" role="status" aria-live="polite">
          <CheckCircle2 size={17} className="shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Pending Reviews — Full-Width Horizontal Section */}
      <section className="rv-section" aria-labelledby="pending-reviews-heading">
        <div className="rv-section-head">
          <div className="rv-section-title-row">
            <h2 id="pending-reviews-heading" className="rv-section-title">
              Pending reviews
            </h2>
            <span className="rv-count-badge tabular-nums">{pendingJobs.length}</span>
          </div>
        </div>

        {!activeJob ? (
          <div className="rv-caught-up-banner" role="status">
            <span className="rv-caught-up-icon" aria-hidden="true">
              <CheckCircle2 size={22} />
            </span>
            <div className="min-w-0">
              <strong>You&apos;re all caught up!</strong>
              <p>You&apos;ve reviewed all your eligible completed services.</p>
            </div>
          </div>
        ) : (
          <>
            <form className="rv-pending-card" onSubmit={handleSubmit} noValidate>
              {/* LEFT (30%) — Service Information */}
              <div className="rv-pending-col rv-pending-service">
                <div className="rv-pending-svc-row">
                  <span className="rv-pending-thumb" aria-hidden="true">
                    <ServiceThumbnail
                      serviceId={activeJob}
                      size={80}
                      className="bk-thumb-img"
                      fallbackClassName="bk-thumb-fallback"
                    />
                  </span>
                  <div className="min-w-0">
                    <h3 className="rv-pending-svc-name">
                      {activeService?.name || activeJob.serviceId}
                    </h3>
                    <p className="rv-pending-task">{activeJob.taskLabel}</p>
                    <span className="rv-pending-ref tabular-nums">#{activeJob.ref}</span>
                  </div>
                </div>

                <div className="rv-pending-meta tabular-nums">
                  {activeProviderName && activeProviderName !== 'Unassigned' && (
                    <span className="rv-pending-pro">{activeProviderName}</span>
                  )}
                  <span className="rv-pending-date">
                    Completed {fmtDate(activeJob.completedAt, activeJob.scheduledDate)}
                  </span>
                </div>
              </div>

              {/* CENTER (30%) — Interactive Stars & Feedback Chips */}
              <div className="rv-pending-col rv-pending-rating">
                <h3 className="rv-col-heading">How was your experience?</h3>
                <div
                  className="rv-stars-row"
                  role="radiogroup"
                  aria-label="Rate your service from 1 to 5 stars"
                  onMouseLeave={() => setHoverStar(0)}
                >
                  {[1, 2, 3, 4, 5].map((n) => {
                    const active = n <= displayedStar
                    return (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        data-star={n}
                        aria-checked={stars === n}
                        aria-label={`${n} out of 5 — ${CUSTOMER_RATING_LABELS[n]}`}
                        className={'rv-star-btn' + (active ? ' is-filled' : '')}
                        onClick={() => handleStarSelect(n)}
                        onMouseEnter={() => setHoverStar(n)}
                        onFocus={() => setHoverStar(n)}
                        onBlur={() => setHoverStar(0)}
                        onKeyDown={(e) => handleStarKeyDown(e, n)}
                      >
                        <Star
                          size={32}
                          strokeWidth={active ? 1.6 : 1.7}
                          fill={active ? '#f5b233' : 'none'}
                          stroke={active ? '#d99316' : '#cbd5e1'}
                          aria-hidden="true"
                        />
                      </button>
                    )
                  })}
                </div>
                <p className="rv-rating-label" aria-live="polite">
                  {displayedStar > 0 ? (
                    <>
                      <strong className="tabular-nums">{displayedStar}</strong> —{' '}
                      {CUSTOMER_RATING_LABELS[displayedStar]}
                    </>
                  ) : (
                    <span className="text-muted">Select a rating</span>
                  )}
                </p>

                {suggestions.length > 0 && (
                  <div className="rv-chips-grid">
                    {suggestions.map((tag) => {
                      const selected = tags.includes(tag)
                      return (
                        <button
                          key={tag}
                          type="button"
                          aria-pressed={selected}
                          className={'rv-tag-chip' + (selected ? ' is-selected' : '')}
                          onClick={() => toggleTag(tag)}
                        >
                          {selected && <Check size={12} aria-hidden="true" />}
                          <span>{tag}</span>
                        </button>
                      )
                    })}
                  </div>
                )}

                {showRecovery && (
                  <button
                    type="button"
                    className="rv-recovery-link"
                    onClick={handleGetSupport}
                  >
                    <Headset size={14} aria-hidden="true" />
                    <span>Need help with this visit? Get support</span>
                  </button>
                )}
              </div>

              {/* RIGHT (40%) — Feedback Textarea & Submit */}
              <div className="rv-pending-col rv-pending-feedback">
                <label className="rv-comment-block" htmlFor="rv-comment-input">
                  <span className="rv-col-heading">Tell us more</span>
                  <textarea
                    ref={textareaRef}
                    id="rv-comment-input"
                    rows="3"
                    maxLength={COMMENT_MAX_LENGTH}
                    value={comment}
                    className={'rv-textarea' + (error ? ' is-invalid' : '')}
                    placeholder="Share your experience with this service..."
                    onChange={(e) => {
                      updateDraft(activeJobId, { comment: e.target.value })
                      if (error) setError('')
                    }}
                  />
                  <div className="rv-comment-meta">
                    {error ? (
                      <span className="text-xs font-bold text-error-fg" role="alert">
                        {error}
                      </span>
                    ) : (
                      <span className="text-xs text-muted">
                        A short comment is required to submit.
                      </span>
                    )}
                    <span className="text-xs text-muted tabular-nums shrink-0">
                      {comment.length} / {COMMENT_MAX_LENGTH}
                    </span>
                  </div>
                </label>

                <div className="rv-submit-row">
                  <button
                    type="submit"
                    className="btn rv-submit-btn"
                    disabled={submitting || stars < 1}
                  >
                    {submitting ? 'Submitting…' : 'Submit review'}
                  </button>
                </div>
              </div>
            </form>

            {/* Remaining eligible completed services */}
            {otherPendingJobs.length > 0 && (
              <div className="rv-other-pending" aria-label="More completed services awaiting review">
                {otherPendingJobs.map((j) => {
                  const svc = getServiceById(j.serviceId)
                  const hasDraft = Boolean(drafts[j.id]?.stars || drafts[j.id]?.comment?.trim())
                  return (
                    <div key={j.id} className="rv-other-row">
                      <div className="rv-other-main">
                        <span className="rv-other-thumb" aria-hidden="true">
                          <ServiceThumbnail
                            serviceId={j}
                            size={44}
                            className="bk-thumb-img"
                            fallbackClassName="bk-thumb-fallback"
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <strong className="text-sm font-bold text-ink truncate">
                              {svc?.name || j.serviceId}
                            </strong>
                            <span className="text-xs font-bold text-muted tabular-nums">
                              #{j.ref}
                            </span>
                            {hasDraft && <span className="rv-draft-pill">Draft saved</span>}
                          </div>
                          <small className="text-xs text-muted block truncate tabular-nums">
                            {j.taskLabel} · Completed {fmtDate(j.completedAt, j.scheduledDate)}
                          </small>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="outline-btn rv-rate-now-btn"
                        onClick={() => handleSelectJob(j.id)}
                      >
                        Rate now
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* 3. Submitted Reviews — Full-Width History Section */}
      <section className="rv-section" aria-labelledby="submitted-reviews-heading">
        <div className="rv-submitted-head">
          <div>
            <div className="rv-section-title-row">
              <h2 id="submitted-reviews-heading" className="rv-section-title">
                My submitted reviews
              </h2>
              <span className="rv-count-badge tabular-nums">{submittedReviews.length}</span>
            </div>
            <p className="rv-section-sub">Your feedback from previous service visits.</p>
          </div>

          {submittedReviews.length > 0 && (
            <div className="rv-history-filters">
              <MonthFilterSelect
                value={effectiveMonth}
                onChange={(val) => {
                  setMonthFilter(val)
                  setVisibleLimit(SUBMITTED_REVIEWS_PAGE_SIZE)
                }}
                options={monthOptions}
                totalCount={submittedReviews.length}
                ariaLabel="Filter submitted reviews by month"
                className="rv-month-wrap"
              />

              <label className="rv-filter-wrap">
                <span className="sr-only">Filter reviews by rating</span>
                <select
                  className="ds-select rv-filter-select"
                  value={ratingFilter}
                  onChange={(e) => {
                    setRatingFilter(e.target.value)
                    setVisibleLimit(SUBMITTED_REVIEWS_PAGE_SIZE)
                  }}
                >
                  {RATING_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="rv-filter-wrap">
                <span className="sr-only">Sort submitted reviews</span>
                <select
                  className="ds-select rv-filter-select"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value)
                    setVisibleLimit(SUBMITTED_REVIEWS_PAGE_SIZE)
                  }}
                >
                  {REVIEW_SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>

        {submittedReviews.length === 0 ? (
          <div className="rv-empty-history">
            <p className="font-bold text-ink">No submitted reviews yet.</p>
            <p className="text-xs text-muted mt-1">
              Reviews you submit for completed visits will appear here.
            </p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="rv-empty-history">
            <p className="font-bold text-ink">No reviews found for these filters.</p>
            <p className="text-xs text-muted mt-1">
              Try changing the month or rating filter to see earlier feedback.
            </p>
            {hasActiveHistoryFilters && (
              <button
                type="button"
                className="outline-btn rv-rate-now-btn mt-3"
                onClick={handleClearHistoryFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="rv-history-grid">
              {visibleReviews.map((review) => {
                const job = allJobs.find((j) => j.id === review.jobId)
                const svc = getServiceById(review.serviceId || job?.serviceId)
                const isLong = (review.comment || '').length > COMMENT_PREVIEW_LENGTH
                const isExpanded = expandedIds.has(review.id)
                const displayComment =
                  isLong && !isExpanded
                    ? review.comment.slice(0, COMMENT_PREVIEW_LENGTH).trimEnd() + '…'
                    : review.comment
                const reviewDate = fmtDate(review.createdAt || review.updatedAt, '')

                return (
                  <article key={review.id} className="rv-hist-card">
                    <div className="rv-hist-top">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="rv-hist-glyph" aria-hidden="true">
                          <ServiceThumbnail
                            serviceId={job || review}
                            size={50}
                            className="bk-thumb-img"
                            fallbackClassName="bk-thumb-fallback"
                          />
                        </span>
                        <div className="min-w-0">
                          <strong className="rv-hist-svc truncate">
                            {svc?.name || review.serviceId}
                          </strong>
                          <small className="rv-hist-sub truncate tabular-nums">
                            {job?.taskLabel || 'Completed service'} · #{job?.ref || review.jobId}
                          </small>
                        </div>
                      </div>
                      {reviewDate && (
                        <span className="rv-hist-date tabular-nums">{reviewDate}</span>
                      )}
                    </div>

                    <div className="rv-hist-stars" aria-label={`${review.stars} out of 5 stars`}>
                      <div className="inline-flex items-center gap-0.5" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            size={15}
                            fill={n <= review.stars ? '#f5b233' : 'none'}
                            stroke={n <= review.stars ? '#d99316' : '#cbd5e1'}
                          />
                        ))}
                      </div>
                      <strong className="text-xs font-bold text-ink tabular-nums">
                        {review.stars}/5
                      </strong>
                    </div>

                    {review.comment && (
                      <p className="rv-hist-comment">
                        &ldquo;{displayComment}&rdquo;
                        {isLong && (
                          <>
                            {' '}
                            <button
                              type="button"
                              className="rv-read-more"
                              onClick={() => toggleExpanded(review.id)}
                            >
                              {isExpanded ? 'Show less' : 'Read more'}
                            </button>
                          </>
                        )}
                      </p>
                    )}

                    <div className="rv-hist-foot">
                      <div className="rv-hist-tags">
                        {Array.isArray(review.tags) &&
                          review.tags.map((tag) => (
                            <span key={tag} className="rv-hist-tag">
                              {tag}
                            </span>
                          ))}
                      </div>
                      {job && (
                        <button
                          type="button"
                          className="rv-view-job-btn"
                          onClick={() => setDrawerJobId(job.id)}
                        >
                          <span>View booking</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>

            {filteredReviews.length > visibleReviews.length && (
              <div className="rv-show-more-wrap">
                <button
                  type="button"
                  className="outline-btn bk-show-more-btn"
                  onClick={() => setVisibleLimit((prev) => prev + SUBMITTED_REVIEWS_PAGE_SIZE)}
                >
                  Show more reviews
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Existing Booking Details Drawer */}
      <BookingDetailsDrawer
        job={drawerJob}
        pendingReviewIds={pendingReviewIds}
        onClose={() => setDrawerJobId('')}
      />
    </div>
  )
}
