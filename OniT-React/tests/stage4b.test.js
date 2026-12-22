import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildPendingReviewEntry,
  filterFeedbackItems,
  getAvailableVlogCategories,
  isEligibleForReview,
  isPlayableVlog,
  resolveActiveVlog,
  validateContactEnquiry,
  VLOG_CATEGORIES,
  VLOG_ITEMS,
} from '../src/data/company.js'
import { published, BRAND_STATS } from '../src/data/catalog.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Review submission eligibility permits only completed non-cancelled bookings', () => {
  assert.equal(isEligibleForReview({ id: 1, done: true, cancel: false }), true)
  assert.equal(isEligibleForReview({ id: 2, status: 'completed' }), true)
  assert.equal(isEligibleForReview({ id: 3, done: false, cancel: false }), false)
  assert.equal(isEligibleForReview({ id: 4, done: true, cancel: true }), false)
  assert.equal(isEligibleForReview({ id: 5, status: 'cancelled' }), false)
  assert.equal(isEligibleForReview(null), false)
})

test('New prototype reviews default to pending_review moderation and never mutate published ratings', () => {
  const publishedBefore = BRAND_STATS.rating
  const entry = buildPendingReviewEntry({
    job: { id: 204, done: true, cancel: false },
    stars: 5,
    comment: 'Prompt AC check.',
    now: 12345,
  })
  assert.equal(entry.moderationStatus, 'pending_review')
  assert.equal(entry.source, 'demo')
  assert.equal(BRAND_STATS.rating, publishedBefore)

  const rejected = buildPendingReviewEntry({
    job: { id: 205, done: false, cancel: false },
    stars: 5,
    comment: 'Premature review',
  })
  assert.equal(rejected, null)

  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'SUBMIT_REVIEW',
    payload: { jobId: 'job-204', customerId: 'cust-101', stars: 4, comment: 'Clear visit' },
    now: 9999,
  })
  assert.equal(state.reviews[0].moderationStatus, 'pending_review')
  assert.equal(BRAND_STATS.rating, publishedBefore)
})

test('Published testimonials remain strictly separated and filterable by category and query', () => {
  const items = published.map(([service, name, body]) => ({ service, name, body }))
  const acOnly = filterFeedbackItems({ items, category: 'AC repair' })
  assert.equal(acOnly.length, 1)
  assert.equal(acOnly[0].name, 'Rajesh Kumar')

  const kitchenQuery = filterFeedbackItems({ items, category: 'All', query: 'kitchen' })
  assert.equal(kitchenQuery.length, 1)
  assert.equal(kitchenQuery[0].name, 'Pooja Sharma')

  const none = filterFeedbackItems({ items, category: 'Carpentry' })
  assert.equal(none.length, 0)
})

test('Contact enquiry validation enforces category and message length', () => {
  const invalid = validateContactEnquiry({ category: 'Unknown', message: 'Hi' })
  assert.equal(invalid.valid, false)
  assert.ok(invalid.errors.category)
  assert.ok(invalid.errors.message)

  const valid = validateContactEnquiry({
    category: 'Corporate maintenance',
    senderLabel: 'Sample Team',
    message: 'Checking multi-site maintenance ticket options for our offices.',
  })
  assert.equal(valid.valid, true)
  assert.deepEqual(valid.errors, {})
})

test('Vlogs dataset exposes 3 working demo guides with unique posters, honest flags, and filtered categories', () => {
  assert.equal(VLOG_ITEMS.length, 3)
  const posters = new Set()
  const videos = new Set()
  for (const item of VLOG_ITEMS) {
    assert.ok(item.id && item.title && item.category && item.description)
    assert.equal(item.isDemo, true)
    assert.equal(isPlayableVlog(item), true)
    assert.equal(item.youtubeEmbedUrl, '')
    assert.ok(item.videoSrc.startsWith('/guide/'))
    assert.ok(item.poster.startsWith('/guide/'))
    assert.ok(Array.isArray(item.steps) && item.steps.length >= 3)
    posters.add(item.poster)
    videos.add(item.videoSrc)
  }
  // Every guide uses a unique poster and MP4 (no repeated room.webp/team.webp)
  assert.equal(posters.size, 3)
  assert.equal(videos.size, 3)

  // Empty future categories stay hidden while config remains intact
  assert.ok(VLOG_CATEGORIES.includes('Technician stories'))
  const availableCats = getAvailableVlogCategories(VLOG_ITEMS, VLOG_CATEGORIES)
  assert.deepEqual(availableCats, ['All', 'Booking', 'Tracking', 'Support'])

  // Active video resolution supports share links and falls back safely
  assert.equal(resolveActiveVlog(VLOG_ITEMS, 'tracking').id, 'tracking')
  assert.equal(resolveActiveVlog(VLOG_ITEMS, 'follow-up').id, 'follow-up')
  assert.equal(resolveActiveVlog(VLOG_ITEMS, 'unknown-id').id, 'booking')
})
