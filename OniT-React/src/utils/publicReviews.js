// Pure helpers and approved story metadata for the public /reviews page.
// Derives headlines, highlights, and service exploration links strictly from
// existing published summaries — zero fabricated ratings, dates, locations, or photos.

export const CAROUSEL_AUTOPLAY_MS = 6000

export const RATING_LABELS = Object.freeze({
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very good',
  5: 'Excellent',
})

const STORY_META = Object.freeze({
  'published-ac-repair-rajesh-kumar': {
    headline: 'Cooling again the same day',
    highlights: ['Same-day repair', 'Clear explanation'],
    serviceId: 'ac-services',
    ctaLabel: 'Explore AC repair',
  },
  'published-plumbing-pooja-sharma': {
    headline: 'A kitchen leak fixed neatly',
    highlights: ['On time', 'Clear pricing'],
    serviceId: 'plumber',
    ctaLabel: 'Explore plumbing',
  },
  'published-cleaning-amit-verma': {
    headline: 'Ready for a family event',
    highlights: ['Deep cleaning', 'Would book again'],
    serviceId: null, // Cleaning is legacy-archived; routes cleanly to /services
    ctaLabel: 'Explore other services',
  },
  'published-electrical-neha-iyer': {
    headline: 'An electrician within an hour',
    highlights: ['Quick arrival', 'Fault resolved'],
    serviceId: 'electrician',
    ctaLabel: 'Explore electrical',
  },
})

export function buildPublishedSummaries(publishedTuples = []) {
  if (!Array.isArray(publishedTuples)) return []
  const seen = new Set()
  return publishedTuples
    .filter((entry) => Array.isArray(entry) && entry.length >= 3)
    .map(([service, name, body], idx) => {
      const slug = `${String(service)}-${String(name)}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
      const baseId = `published-${slug || idx}`
      const id = seen.has(baseId) ? `${baseId}-${idx}` : baseId
      seen.add(id)
      const meta = STORY_META[id]
      return {
        id,
        name: String(name),
        service: String(service),
        summary: String(body),
        headline: meta?.headline || `${String(service)} experience`,
        highlights: meta?.highlights ? [...meta.highlights] : [],
        serviceId: meta?.serviceId ?? null,
        ctaLabel: meta?.ctaLabel || 'Explore services',
      }
    })
}

export function wrapStoryIndex(index, count) {
  if (!Number.isInteger(count) || count <= 0) return 0
  return ((index % count) + count) % count
}

export function stepStoryIndex(current, delta, count) {
  if (!Number.isInteger(count) || count <= 0) return 0
  return wrapStoryIndex(current + delta, count)
}

/**
 * Returns non-overlapping visible story slots for desktop (3 cards, active in center),
 * tablet (2 cards, active first), or mobile (1 card, active only).
 * Never duplicates records when count < visibleCount.
 */
export function getVisibleStorySlots(items = [], activeIndex = 0, visibleCount = 3) {
  const count = Array.isArray(items) ? items.length : 0
  if (count === 0) return []
  const safeActive = wrapStoryIndex(activeIndex, count)
  const capped = Math.min(Math.max(1, visibleCount), count)

  if (capped === 1) {
    return [{ item: items[safeActive], index: safeActive, isActive: true }]
  }
  if (capped === 2) {
    const nextIdx = wrapStoryIndex(safeActive + 1, count)
    return [
      { item: items[safeActive], index: safeActive, isActive: true },
      { item: items[nextIdx], index: nextIdx, isActive: false },
    ]
  }
  // 3-card desktop view: [prev, active (center), next]
  const prevIdx = wrapStoryIndex(safeActive - 1, count)
  const nextIdx = wrapStoryIndex(safeActive + 1, count)
  return [
    { item: items[prevIdx], index: prevIdx, isActive: false },
    { item: items[safeActive], index: safeActive, isActive: true },
    { item: items[nextIdx], index: nextIdx, isActive: false },
  ]
}

const HIGHLIGHT_RULES = Object.freeze([
  {
    label: 'Timely service',
    pattern: /\b(on time|within an hour|the day he called|same day|fixed it quickly|prompt)\b/i,
  },
  {
    label: 'Clear communication',
    pattern: /\b(explained the repair|explained.*cost|clear communication)\b/i,
  },
  {
    label: 'Transparent pricing',
    pattern: /\b(no unexpected extras|what it cost|no hidden)\b/i,
  },
])

export function deriveOverallHighlights(items = [], max = 3) {
  if (!Array.isArray(items) || items.length === 0) return []
  const found = []
  for (const rule of HIGHLIGHT_RULES) {
    if (
      items.some((item) => {
        const text = typeof item?.summary === 'string' ? item.summary : item?.body
        return typeof text === 'string' && rule.pattern.test(text)
      })
    ) {
      found.push(rule.label)
      if (found.length >= max) break
    }
  }
  return found
}

export function getStoryCountCaption(count) {
  const words = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
  const label = words[count] || String(count)
  return `${label} ${count === 1 ? 'experience' : 'experiences'} summarised by OniT Services`
}

export function getManualPageInfo(totalItems, page = 0, perPage = 2) {
  const count = Math.max(0, Number.isInteger(totalItems) ? totalItems : 0)
  const size = Math.max(1, Number.isInteger(perPage) ? perPage : 1)
  const totalPages = Math.max(1, Math.ceil(count / size))
  const safePage = ((page % totalPages) + totalPages) % totalPages
  const start = safePage * size
  return {
    page: safePage,
    totalPages,
    start,
    end: Math.min(start + size, count),
    label: `${String(safePage + 1).padStart(2, '0')} / ${String(totalPages).padStart(2, '0')}`,
  }
}

export const REVIEW_TRUST_POINTS = Object.freeze([
  'Feedback linked to service visits',
  'Reviews checked before publication',
  'Transparent rating information',
])

export const REVIEW_FAQS = Object.freeze([
  {
    id: 'who-can-review',
    icon: 'UserCheck',
    q: 'Who can leave a review?',
    a: 'Signed-in customers can leave a review for completed service visits that were not cancelled. This helps keep feedback tied to real visits.',
  },
  {
    id: 'review-twice',
    icon: 'MessageSquare',
    q: 'Can I review the same service twice?',
    a: 'No — each completed booking supports one review. You can check the status of any review you have submitted inside your Customer Dashboard.',
  },
  {
    id: 'after-submit',
    icon: 'ClipboardCheck',
    q: 'What happens after I submit a review?',
    a: 'Your review is saved locally on this device in pending review status so it can be checked before publication. You can still view your submission in your Customer Dashboard, and prototype feedback never alters the published OniT rating.',
  },
  {
    id: 'rating-source',
    icon: 'Star',
    q: 'Where does the 4.8 rating come from?',
    a: 'The 4.8/5 overall service rating and customer summaries are published by OniT Services. They remain separate from individual technician sample ratings and local prototype feedback.',
  },
])
