import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Headset,
  Info,
  Star,
} from 'lucide-react'
import { getServiceById, validateFeedback } from '../../data/catalog'
import { usePlatform } from '../../context/AppContext'
import {
  COMMENT_MAX_LENGTH,
  COMMENT_PREVIEW_LENGTH,
  RATING_LABELS,
  filterAndSortCustomerReviews,
  getCommentPrompt,
  getModerationMeta,
  getSuggestionsForRating,
  loadReviewDrafts,
  reconcileTagsForRating,
  resolveSelectedPendingJobId,
  saveReviewDrafts,
} from '../../utils/customerReviews'
import { ServiceGlyph } from '../../components/common/DashboardUI'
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
  const [justSubmitted, setJustSubmitted] = useState(null) // { ref, serviceName, stars, hasMore }
  const [historyTab, setHistoryTab] = useState('all')
  const [expandedIds, setExpandedIds] = useState(() => new Set())
  const [drawerJobId, setDrawerJobId] = useState('')

  // Sync draft store when active customer identity changes
  useEffect(() => {
    setDrafts(loadReviewDrafts(customerId))
    setJustSubmitted(null)
    setError('')
    setHoverStar(0)
  }, [customerId])

  // Honor ?jobId=... deep links from My Bookings / Overview
  useEffect(() => {
    const requested = searchParams.get('jobId') || ''
    if (requested && pendingJobs.some((j) => j.id === requested)) {
      setSelectedJobId(requested)
      setJustSubmitted(null)
      setError('')
    }
  }, [searchParams, pendingJobs])

  // Persist drafts in sessionStorage so switching to Support preserves input
  useEffect(() => {
    saveReviewDrafts(customerId, drafts)
  }, [customerId, drafts])

  const activeJobId = resolveSelectedPendingJobId(pendingJobs, selectedJobId)
  const activeJob = pendingJobs.find((j) => j.id === activeJobId) || null
  const activeService = activeJob ? getServiceById(activeJob.serviceId) : null
  const activeProviderName = activeJob
    ? selectors.providerName(activeJob.assignedProviderId)
    : ''
  const activeDraft = activeJobId ? (drafts[activeJobId] || emptyDraft()) : emptyDraft()
  const { stars, tags, comment } = activeDraft
  const displayedStar = hoverStar || stars
  const suggestions = getSuggestionsForRating(stars)
  const showRecovery = stars === 1 || stars === 2

  const { items: filteredReviews, counts: historyCounts } = useMemo(
    () => filterAndSortCustomerReviews(submittedReviews, historyTab),
    [submittedReviews, historyTab],
  )

  const drawerJob = allJobs.find((j) => j.id === drawerJobId) || null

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
    setJustSubmitted(null)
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
    if (!activeJob || submitting) return
    const msg = validateFeedback({ stars, comment })
    if (msg) {
      setError(msg)
      return
    }
    if (comment.trim().length > COMMENT_MAX_LENGTH) {
      setError(`Keep your review within ${COMMENT_MAX_LENGTH} characters.`)
      return
    }
    setError('')
    setSubmitting(true)
    const submittedRef = activeJob.ref
    const submittedServiceName = activeService?.name || 'Service'
    const submittedStars = stars
    const remainingCount = pendingJobs.filter((j) => j.id !== activeJob.id).length

    actions.submitReview({
      jobId: activeJob.id,
      customerId,
      stars,
      tags,
      comment: comment.trim(),
    })

    // Clear only the submitted booking's draft; keep other drafts intact
    setDrafts((prev) => {
      const copy = { ...prev }
      delete copy[activeJob.id]
      return copy
    })
    setHoverStar(0)
    setJustSubmitted({
      ref: submittedRef,
      serviceName: submittedServiceName,
      stars: submittedStars,
      hasMore: remainingCount > 0,
    })
    setSubmitting(false)
    if (searchParams.get('jobId')) {
      setSearchParams({}, { replace: true })
    }
  }

  function handleReviewNext() {
    setJustSubmitted(null)
    setError('')
    setHoverStar(0)
    if (pendingJobs[0]) {
      setSelectedJobId(pendingJobs[0].id)
    }
  }

  function toggleExpanded(reviewId) {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(reviewId)) next.delete(reviewId)
      else next.add(reviewId)
      return next
    })
  }

  const awaitingLabel =
    pendingJobs.length === 1
      ? '1 service awaiting feedback'
      : `${pendingJobs.length} services awaiting feedback`
  const submittedLabel =
    submittedReviews.length === 1
      ? '1 review submitted'
      : `${submittedReviews.length} reviews submitted`

  return (
    <div className="rv-page">
      {/* 1. Compact Header + Discreet Demo Disclosure */}
      <header className="rv-header">
        <div>
          <h1>My Reviews</h1>
          <p className="rv-summary tabular-nums">
            {awaitingLabel} · {submittedLabel}
          </p>
        </div>
        <div className="rv-demo-note" role="note">
          <Info size={14} className="text-brand shrink-0" aria-hidden="true" />
          <span>Demo feedback stays local and never alters OniT&apos;s published 4.8/5 rating.</span>
        </div>
      </header>

      {/* 2. Balanced Two-Column Layout (45% / 55%) */}
      <div className="rv-grid">
        {/* Left Column (~45%) — Personalized Feedback Experience */}
        <section className="rv-col-form" aria-label="Write a service review">
          {justSubmitted ? (
            <div className="rv-card rv-success-card" role="status" aria-live="polite">
              <div className="rv-success-icon" aria-hidden="true">
                <CheckCircle2 size={32} />
              </div>
              <h2>Thank you for your feedback</h2>
              <p className="text-sm text-muted">
                Your {justSubmitted.stars}-star review for {justSubmitted.serviceName} (#
                {justSubmitted.ref}) has been saved.
              </p>
              <span className="badge badge-pending">Pending approval</span>

              {justSubmitted.hasMore ? (
                <button type="button" className="btn rv-submit-btn mt-2" onClick={handleReviewNext}>
                  Review next service
                </button>
              ) : (
                <div className="rv-caught-up-box">
                  <strong>You&apos;re all caught up!</strong>
                  <span>You&apos;ve reviewed all your completed services.</span>
                </div>
              )}
            </div>
          ) : pendingJobs.length === 0 ? (
            <div className="rv-card rv-empty-form">
              <div className="rv-empty-icon" aria-hidden="true">
                <Check size={24} />
              </div>
              <h2>You&apos;re all caught up.</h2>
              <p>New completed services will appear here for review.</p>
            </div>
          ) : (
            <form className="rv-card rv-form-card" onSubmit={handleSubmit} noValidate>
              {/* Multi-booking compact selector (only when >1 eligible) */}
              {pendingJobs.length > 1 && (
                <div className="rv-selector-wrap">
                  <span className="rv-selector-label">
                    Choose a completed visit ({pendingJobs.length})
                  </span>
                  <div className="rv-selector-list" role="tablist" aria-label="Eligible services to review">
                    {pendingJobs.map((j) => {
                      const svc = getServiceById(j.serviceId)
                      const isSel = j.id === activeJobId
                      const hasDraft = Boolean(
                        drafts[j.id]?.stars || drafts[j.id]?.comment?.trim(),
                      )
                      return (
                        <button
                          key={j.id}
                          type="button"
                          role="tab"
                          aria-selected={isSel}
                          className={'rv-sel-chip' + (isSel ? ' is-active' : '')}
                          onClick={() => handleSelectJob(j.id)}
                        >
                          <span className="rv-sel-glyph">
                            <ServiceGlyph service={svc} size={18} />
                          </span>
                          <span className="min-w-0 text-left">
                            <strong className="block truncate text-xs">
                              {svc?.name || j.serviceId}
                            </strong>
                            <small className="block text-[11px] text-muted tabular-nums">
                              #{j.ref} · {fmtDate(j.completedAt, j.scheduledDate)}
                            </small>
                          </span>
                          {hasDraft && (
                            <span className="rv-draft-dot" title="Draft saved" aria-label="Draft saved" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Subtle Mint-Tinted Service Header */}
              <div className="rv-svc-head">
                <span className="rv-svc-glyph">
                  <ServiceGlyph service={activeService} size={26} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-base font-bold text-ink">
                      {activeService?.name || activeJob?.serviceId}
                    </strong>
                    <span className="text-xs font-bold text-brand tabular-nums">
                      #{activeJob?.ref}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary mt-0.5 truncate">
                    {activeJob?.taskLabel}
                  </p>
                  <p className="text-xs text-muted mt-1 tabular-nums">
                    {activeProviderName && activeProviderName !== 'Unassigned'
                      ? `${activeProviderName} · `
                      : ''}
                    Completed {fmtDate(activeJob?.completedAt, activeJob?.scheduledDate)}
                  </p>
                </div>
              </div>

              <div className="rv-form-body">
                {/* Interactive Star Rating */}
                <div className="rv-stars-block">
                  <h2 className="rv-question">
                    How was your {activeService?.name || 'service'} experience?
                  </h2>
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
                          aria-label={`${n} out of 5 — ${RATING_LABELS[n]}`}
                          className={'rv-star-btn' + (active ? ' is-filled' : '')}
                          onClick={() => handleStarSelect(n)}
                          onMouseEnter={() => setHoverStar(n)}
                          onFocus={() => setHoverStar(n)}
                          onBlur={() => setHoverStar(0)}
                          onKeyDown={(e) => handleStarKeyDown(e, n)}
                        >
                          <Star
                            size={36}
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
                        {RATING_LABELS[displayedStar]}
                      </>
                    ) : (
                      <span className="text-muted">Tap a star to rate your visit</span>
                    )}
                  </p>
                </div>

                {/* Low-Rating Customer Service Recovery */}
                {showRecovery && (
                  <div className="rv-recovery" role="region" aria-label="Customer support assistance">
                    <div className="flex items-start gap-2.5">
                      <span className="rv-recovery-icon" aria-hidden="true">
                        <Headset size={18} />
                      </span>
                      <div className="min-w-0">
                        <strong className="text-sm text-ink block">
                          We&apos;re sorry your experience fell short.
                        </strong>
                        <p className="text-xs text-muted mt-0.5">
                          Would you like help resolving this issue? Your review draft will be saved.
                        </p>
                        <div className="flex flex-wrap gap-2 mt-2.5">
                          <button
                            type="button"
                            className="outline-btn rv-recovery-btn"
                            onClick={handleGetSupport}
                          >
                            Get support
                          </button>
                          <button
                            type="button"
                            className="action text-xs"
                            onClick={() => textareaRef.current?.focus()}
                          >
                            Continue reviewing
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Progressive Smart Feedback Suggestion Chips */}
                {suggestions.length > 0 && (
                  <div className="rv-chips-block">
                    <span className="rv-field-title">
                      Quick highlights <small className="font-normal text-muted ml-1">(optional)</small>
                    </span>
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
                            {selected && <Check size={13} aria-hidden="true" />}
                            <span>{tag}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Contextual Comment Textarea */}
                <label className="rv-comment-block">
                  <span className="rv-field-title">{getCommentPrompt(stars)}</span>
                  <textarea
                    ref={textareaRef}
                    rows="3"
                    maxLength={COMMENT_MAX_LENGTH}
                    value={comment}
                    className={'rv-textarea' + (error ? ' is-invalid' : '')}
                    placeholder={
                      stars >= 4
                        ? 'Share what stood out during the visit…'
                        : stars === 3
                          ? 'Let us know what worked and what can be better…'
                          : stars >= 1
                            ? 'Share what happened so our team can review it…'
                            : 'Write a few words about your service…'
                    }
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
                        Feedback is reviewed in demo moderation before approval.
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
                    disabled={submitting}
                  >
                    {submitting ? 'Submitting…' : 'Submit Review'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>

        {/* Right Column (~55%) — Review History */}
        <section className="rv-col-history" aria-labelledby="review-history-heading">
          <div className="rv-history-head">
            <h2 id="review-history-heading" className="text-lg font-bold text-ink">
              Review history
            </h2>
            <div className="rv-tabs" role="tablist" aria-label="Filter review history">
              {[
                { id: 'all', label: 'All', count: historyCounts.all },
                { id: 'pending', label: 'Pending', count: historyCounts.pending },
                { id: 'approved', label: 'Approved', count: historyCounts.approved },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={historyTab === t.id}
                  className={'rv-tab' + (historyTab === t.id ? ' is-active' : '')}
                  onClick={() => setHistoryTab(t.id)}
                >
                  <span>{t.label}</span>
                  <b className="tabular-nums">{t.count}</b>
                </button>
              ))}
            </div>
          </div>

          {submittedReviews.length === 0 ? (
            <div className="rv-empty-history">
              <p>Your reviews will appear here.</p>
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="rv-empty-history">
              <p>No reviews in this category.</p>
            </div>
          ) : (
            <div className="rv-history-list">
              {filteredReviews.map((review) => {
                const job = allJobs.find((j) => j.id === review.jobId)
                const svc = getServiceById(review.serviceId || job?.serviceId)
                const meta = getModerationMeta(review.moderationStatus)
                const isLong = (review.comment || '').length > COMMENT_PREVIEW_LENGTH
                const isExpanded = expandedIds.has(review.id)
                const displayComment =
                  isLong && !isExpanded
                    ? review.comment.slice(0, COMMENT_PREVIEW_LENGTH).trimEnd() + '…'
                    : review.comment

                return (
                  <article key={review.id} className="rv-hist-card">
                    <div className="rv-hist-top">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="rv-hist-glyph">
                          <ServiceGlyph service={svc} size={20} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <strong className="text-sm font-bold text-ink">
                              {svc?.name || review.serviceId}
                            </strong>
                            <span className="text-xs font-bold text-muted tabular-nums">
                              #{job?.ref || review.jobId}
                            </span>
                          </div>
                          <small className="text-xs text-muted block truncate">
                            {job?.taskLabel || 'Completed service'}
                          </small>
                        </div>
                      </div>
                      <span
                        className={
                          'rv-mod-pill ' +
                          (meta.tone === 'approved'
                            ? 'is-approved'
                            : meta.tone === 'rejected'
                              ? 'is-rejected'
                              : 'is-pending')
                        }
                        title={meta.note}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <div className="rv-hist-stars" aria-label={`${review.stars} out of 5 stars`}>
                      <div className="inline-flex items-center gap-0.5" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            size={14}
                            fill={n <= review.stars ? '#f5b233' : 'none'}
                            stroke={n <= review.stars ? '#d99316' : '#cbd5e1'}
                          />
                        ))}
                      </div>
                      <strong className="text-xs font-bold text-ink tabular-nums">
                        {review.stars} / 5
                      </strong>
                      <span className="text-xs text-muted tabular-nums ml-auto">
                        {fmtDate(review.createdAt, 'Saved locally')}
                      </span>
                    </div>

                    <p className="rv-hist-comment">
                      {displayComment}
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

                    {Array.isArray(review.tags) && review.tags.length > 0 && (
                      <div className="rv-hist-tags">
                        {review.tags.map((tag) => (
                          <span key={tag} className="rv-hist-tag">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="rv-hist-foot">
                      <span className="text-[11px] text-muted">{meta.note}</span>
                      {job && (
                        <button
                          type="button"
                          className="rv-view-job-btn"
                          onClick={() => setDrawerJobId(job.id)}
                        >
                          <span>View booking</span>
                          <ExternalLink size={12} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* Existing Booking Details Drawer — no duplicate booking interface */}
      <BookingDetailsDrawer
        job={drawerJob}
        pendingReviewIds={pendingReviewIds}
        onClose={() => setDrawerJobId('')}
      />
    </div>
  )
}
