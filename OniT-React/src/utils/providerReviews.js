// Pure helpers for the redesigned Partner Dashboard Ratings & Reviews page.
// Reuses canonical computeProviderReviews() — approved, technician-specific reviews ONLY.
// Never invents reviews, names, dates, sentiment scores, or modifies OniT's public 4.8 rating.

import { getServiceById } from '../data/catalog.js'
import { computeProviderReviews } from './providerAnalytics.js'

export { computeProviderReviews }

// Deterministic keyword rules derived strictly from actual approved review text.
const HIGHLIGHT_RULES = Object.freeze([
  { key: 'clean_service', label: 'Clean servicing', pattern: /\b(clean|cleanly|neat|cleanup)\b/i },
  { key: 'tds_testing', label: 'TDS testing', pattern: /\btds\b/i },
  { key: 'good_diagnosis', label: 'Good diagnosis', pattern: /\b(diagnosis|diagnose|fault found)\b/i },
  { key: 'quick_repair', label: 'Quick repair', pattern: /\b(quick|fast|prompt|same[- ]day)\b/i },
  { key: 'clear_explanation', label: 'Clear explanation', pattern: /\b(clear explanation|explained|explanation)\b/i },
  { key: 'fair_pricing', label: 'Clear pricing', pattern: /\b(matched the booking|transparent|no unexpected|fair price)\b/i },
  { key: 'careful_handling', label: 'Careful handling', pattern: /\b(careful handling|careful)\b/i },
  { key: 'on_time', label: 'On time', pattern: /\b(on time|punctual|timely)\b/i },
])

export function extractReviewTags(comment) {
  const text = String(comment || '')
  if (!text) return []
  const tags = []
  for (const rule of HIGHLIGHT_RULES) {
    if (rule.pattern.test(text)) {
      tags.push({ key: rule.key, label: rule.label })
    }
  }
  return tags
}

export function extractPortfolioHighlights(approvedReviews = [], limit = 6) {
  const seen = new Map()
  for (const r of Array.isArray(approvedReviews) ? approvedReviews : []) {
    for (const tag of extractReviewTags(r?.comment)) {
      if (!seen.has(tag.key)) {
        seen.set(tag.key, { ...tag, count: 1 })
      } else {
        seen.get(tag.key).count += 1
      }
    }
  }
  return [...seen.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, Math.max(0, limit))
}

export function computeStarFillPercentages(average) {
  const val = Number(average)
  if (!Number.isFinite(val) || val <= 0) return [0, 0, 0, 0, 0]
  return [1, 2, 3, 4, 5].map((starIndex) => {
    const raw = val - (starIndex - 1)
    if (raw >= 1) return 100
    if (raw <= 0) return 0
    return Math.round(raw * 100)
  })
}

export function formatReviewDate(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) return null
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function enrichProviderReviews({ reviews = [], jobs = [], providerId } = {}) {
  const stats = computeProviderReviews(reviews, providerId)
  const jobMap = new Map(
    (Array.isArray(jobs) ? jobs : [])
      .filter((j) => j && j.assignedProviderId === providerId)
      .map((j) => [j.id, j]),
  )

  const items = stats.eligible.map((r) => {
    const job = r.jobId ? jobMap.get(r.jobId) || null : null
    const serviceName = getServiceById(r.serviceId)?.name || r.serviceId || 'Service'
    const starVal = Number(r.stars) || 0
    return {
      ...r,
      job,
      jobRef: job?.ref || r.jobId || '',
      serviceName,
      starValue: starVal,
      starText: `${starVal.toFixed(1)} / 5`,
      dateText: formatReviewDate(r.createdAt),
      tags: extractReviewTags(r.comment),
    }
  })

  const serviceOptions = [...new Map(items.map((i) => [i.serviceId, { id: i.serviceId, name: i.serviceName }])).values()].sort(
    (a, b) => a.name.localeCompare(b.name),
  )

  const highlights = extractPortfolioHighlights(stats.eligible, 6)

  return {
    stats,
    items,
    serviceOptions,
    highlights,
  }
}

export function filterAndSortProviderReviews(
  items = [],
  { serviceFilter = 'all', ratingFilter = 'all', sortBy = 'newest' } = {},
) {
  const filtered = (Array.isArray(items) ? items : []).filter((r) => {
    if (serviceFilter !== 'all' && r.serviceId !== serviceFilter) return false
    if (ratingFilter !== 'all' && Math.round(r.starValue) !== Number(ratingFilter)) return false
    return true
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'oldest') return (a.createdAt || 0) - (b.createdAt || 0)
    if (sortBy === 'highest') return b.starValue - a.starValue || (b.createdAt || 0) - (a.createdAt || 0)
    if (sortBy === 'lowest') return a.starValue - b.starValue || (b.createdAt || 0) - (a.createdAt || 0)
    return (b.createdAt || 0) - (a.createdAt || 0)
  })
}
