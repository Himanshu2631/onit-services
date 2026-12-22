// Pure helpers for Customer My Reviews: rating metadata, smart suggestion chips,
// draft persistence, moderation metadata, and review history filtering.
// Never mutates published company ratings or invents review records.

export const RATING_LABELS = {
  1: 'Very poor',
  2: 'Poor',
  3: 'Okay',
  4: 'Good',
  5: 'Excellent',
}

export const FEEDBACK_TAGS_BY_BAND = {
  positive: [
    'Arrived on time',
    'Professional behaviour',
    'Quality work',
    'Clear communication',
    'Clean service',
    'Helpful technician',
  ],
  neutral: [
    'Punctuality',
    'Service quality',
    'Communication',
    'Pricing',
    'Cleanliness',
  ],
  negative: [
    'Late arrival',
    'Issue unresolved',
    'Poor communication',
    'Unexpected charges',
    'Unsatisfactory work',
    'Cleanliness issue',
  ],
}

export const COMMENT_PROMPTS = {
  positive: 'What did you like about the service?',
  neutral: 'What could we improve?',
  negative: 'Tell us what went wrong.',
}

export const COMMENT_MAX_LENGTH = 400
export const COMMENT_PREVIEW_LENGTH = 140

export function getRatingBand(stars) {
  const n = Number(stars)
  if (n >= 4 && n <= 5) return 'positive'
  if (n === 3) return 'neutral'
  if (n >= 1 && n <= 2) return 'negative'
  return null
}

export function getSuggestionsForRating(stars) {
  const band = getRatingBand(stars)
  return band ? FEEDBACK_TAGS_BY_BAND[band] : []
}

export function getCommentPrompt(stars) {
  const band = getRatingBand(stars)
  return band ? COMMENT_PROMPTS[band] : 'Share a few details about your service visit.'
}

export function reconcileTagsForRating(currentTags = [], nextStars) {
  const allowed = new Set(getSuggestionsForRating(nextStars))
  if (!allowed.size || !Array.isArray(currentTags)) return []
  return [...new Set(currentTags.filter((tag) => allowed.has(tag)))]
}

export function sanitizeReviewTags(rawTags = []) {
  if (!Array.isArray(rawTags)) return []
  const seen = new Set()
  const out = []
  for (const item of rawTags) {
    if (typeof item !== 'string') continue
    const clean = item.trim().slice(0, 40)
    if (!clean || seen.has(clean)) continue
    seen.add(clean)
    out.push(clean)
    if (out.length >= 10) break
  }
  return out
}

export function resolveSelectedPendingJobId(pendingJobs = [], requestedJobId = '') {
  if (!Array.isArray(pendingJobs) || pendingJobs.length === 0) return ''
  if (requestedJobId && pendingJobs.some((j) => j.id === requestedJobId)) return requestedJobId
  return pendingJobs[0].id
}

export function getModerationMeta(status) {
  if (status === 'approved') {
    return {
      label: 'Approved (demo)',
      tone: 'approved',
      note: 'Demo approval — does not alter OniT’s published 4.8/5 rating.',
    }
  }
  if (status === 'rejected') {
    return {
      label: 'Rejected',
      tone: 'rejected',
      note: 'Not approved in demo moderation.',
    }
  }
  return {
    label: 'Pending approval',
    tone: 'pending',
    note: 'Awaiting demo moderation — does not affect published ratings.',
  }
}

export function filterAndSortCustomerReviews(reviews = [], tab = 'all') {
  const sorted = [...reviews].sort(
    (a, b) => (b.createdAt || b.updatedAt || 0) - (a.createdAt || a.updatedAt || 0),
  )
  const counts = {
    all: sorted.length,
    pending: sorted.filter((r) => (r.moderationStatus || 'pending_review') === 'pending_review').length,
    approved: sorted.filter((r) => r.moderationStatus === 'approved').length,
  }
  const items = sorted.filter((r) => {
    const st = r.moderationStatus || 'pending_review'
    if (tab === 'pending') return st === 'pending_review'
    if (tab === 'approved') return st === 'approved'
    return true
  })
  return { items, counts }
}

const DRAFT_KEY_PREFIX = 'onit.reviewDrafts.v1.'

export function loadReviewDrafts(customerId) {
  if (!customerId || typeof window === 'undefined' || !window.sessionStorage) return {}
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY_PREFIX + customerId)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveReviewDrafts(customerId, drafts) {
  if (!customerId || typeof window === 'undefined' || !window.sessionStorage) return
  try {
    window.sessionStorage.setItem(DRAFT_KEY_PREFIX + customerId, JSON.stringify(drafts || {}))
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully.
  }
}
