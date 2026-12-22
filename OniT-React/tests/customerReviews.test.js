import test from 'node:test'
import assert from 'node:assert/strict'
import {
  RATING_LABELS,
  filterAndSortCustomerReviews,
  getCommentPrompt,
  getModerationMeta,
  getSuggestionsForRating,
  reconcileTagsForRating,
  resolveSelectedPendingJobId,
  sanitizeReviewTags,
} from '../src/utils/customerReviews.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectPendingReviewsForCustomer,
  selectReviewsForSession,
} from '../src/utils/workflow.js'
import { BRAND_STATS } from '../src/data/catalog.js'

test('resolveSelectedPendingJobId auto-selects sole eligible booking and honors deep-link jobId', () => {
  const one = [{ id: 'job-204' }]
  assert.equal(resolveSelectedPendingJobId(one, ''), 'job-204')
  assert.equal(resolveSelectedPendingJobId(one, 'job-999'), 'job-204')

  const many = [{ id: 'job-204' }, { id: 'job-207' }]
  assert.equal(resolveSelectedPendingJobId(many, 'job-207'), 'job-207')
  assert.equal(resolveSelectedPendingJobId(many, 'invalid-id'), 'job-204')
  assert.equal(resolveSelectedPendingJobId([], 'job-204'), '')
})

test('rating-specific suggestion chips and comment prompts adapt across positive, neutral and negative bands', () => {
  assert.equal(RATING_LABELS[1], 'Very poor')
  assert.equal(RATING_LABELS[5], 'Excellent')

  const pos = getSuggestionsForRating(5)
  assert.ok(pos.includes('Arrived on time'))
  assert.ok(pos.includes('Quality work'))
  assert.equal(getCommentPrompt(4), 'What did you like about the service?')

  const neu = getSuggestionsForRating(3)
  assert.ok(neu.includes('Punctuality'))
  assert.ok(neu.includes('Pricing'))
  assert.equal(getCommentPrompt(3), 'What could we improve?')

  const neg = getSuggestionsForRating(2)
  assert.ok(neg.includes('Late arrival'))
  assert.ok(neg.includes('Issue unresolved'))
  assert.equal(getCommentPrompt(1), 'Tell us what went wrong.')
  assert.deepEqual(getSuggestionsForRating(0), [])
})

test('reconcileTagsForRating removes incompatible chips when rating changes band', () => {
  const kept = reconcileTagsForRating(['Arrived on time', 'Quality work'], 5)
  assert.deepEqual(kept, ['Arrived on time', 'Quality work'])

  const cleared = reconcileTagsForRating(['Arrived on time', 'Quality work'], 2)
  assert.deepEqual(cleared, [])

  const sanitize = sanitizeReviewTags(['  Quality work ', 'Quality work', '', 'Clean service'])
  assert.deepEqual(sanitize, ['Quality work', 'Clean service'])
})

test('SUBMIT_REVIEW persists tags, allows negative reviews, blocks duplicates, and keeps published rating isolated', () => {
  const initial = buildInitialPlatformState()
  const publishedBefore = BRAND_STATS.rating
  const pending = selectPendingReviewsForCustomer(initial, 'cust-101')
  assert.ok(pending.length >= 2, 'Expected at least 2 pending reviews for cust-101')

  const [first, second] = pending

  // 1) Low-rating negative review with tags succeeds identically with pending_review moderation
  const afterNegative = platformReducer(initial, {
    type: 'SUBMIT_REVIEW',
    payload: {
      jobId: first.id,
      customerId: 'cust-101',
      stars: 2,
      tags: ['Late arrival', 'Poor communication'],
      comment: 'Technician arrived late and did not update beforehand.',
    },
  })

  const createdNeg = afterNegative.reviews.find((r) => r.jobId === first.id)
  assert.ok(createdNeg)
  assert.equal(createdNeg.stars, 2)
  assert.deepEqual(createdNeg.tags, ['Late arrival', 'Poor communication'])
  assert.equal(createdNeg.moderationStatus, 'pending_review')
  assert.equal(BRAND_STATS.rating, publishedBefore)

  // Notification created for review submission
  assert.ok(
    afterNegative.notifications.some(
      (n) => n.targetUserId === 'cust-101' && n.jobId === first.id && /Review submitted/i.test(n.title),
    ),
  )

  // 2) Duplicate submission is blocked cleanly
  const dupAttempt = platformReducer(afterNegative, {
    type: 'SUBMIT_REVIEW',
    payload: {
      jobId: first.id,
      customerId: 'cust-101',
      stars: 5,
      comment: 'Trying to overwrite',
    },
  })
  assert.ok(dupAttempt.lastError)
  assert.equal(dupAttempt.reviews.filter((r) => r.jobId === first.id).length, 1)

  // 3) Cross-customer review ownership is blocked
  const wrongOwner = platformReducer(afterNegative, {
    type: 'SUBMIT_REVIEW',
    payload: {
      jobId: second.id,
      customerId: 'cust-999',
      stars: 5,
      comment: 'Unauthorized review attempt',
    },
  })
  assert.ok(wrongOwner.lastError)
  assert.ok(!wrongOwner.reviews.some((r) => r.jobId === second.id))

  // 4) Submitting second eligible booking leaves zero pending reviews
  const afterBoth = platformReducer(afterNegative, {
    type: 'SUBMIT_REVIEW',
    payload: {
      jobId: second.id,
      customerId: 'cust-101',
      stars: 5,
      tags: ['Arrived on time', 'Helpful technician'],
      comment: 'Clean fix and polite service.',
    },
  })
  assert.equal(selectPendingReviewsForCustomer(afterBoth, 'cust-101').length, 0)
  assert.equal(afterBoth.lastError, null)
})

test('filterAndSortCustomerReviews sorts newest-first and computes accurate All/Pending/Approved counts', () => {
  const sample = [
    { id: 'r1', createdAt: 100, moderationStatus: 'approved' },
    { id: 'r2', createdAt: 300, moderationStatus: 'pending_review' },
    { id: 'r3', createdAt: 200, moderationStatus: 'approved' },
  ]
  const all = filterAndSortCustomerReviews(sample, 'all')
  assert.deepEqual(all.counts, { all: 3, pending: 1, approved: 2 })
  assert.deepEqual(all.items.map((r) => r.id), ['r2', 'r3', 'r1'])

  const pending = filterAndSortCustomerReviews(sample, 'pending')
  assert.deepEqual(pending.items.map((r) => r.id), ['r2'])

  const approved = filterAndSortCustomerReviews(sample, 'approved')
  assert.deepEqual(approved.items.map((r) => r.id), ['r3', 'r1'])

  assert.equal(getModerationMeta('pending_review').label, 'Pending approval')
  assert.equal(getModerationMeta('approved').tone, 'approved')
  assert.equal(getModerationMeta('rejected').tone, 'rejected')
})

test('selectReviewsForSession isolates review history strictly to signed-in customer', () => {
  const state = buildInitialPlatformState()
  const custReviews = selectReviewsForSession(state, { role: 'customer', userId: 'cust-101' })
  assert.ok(custReviews.length > 0)
  assert.ok(custReviews.every((r) => r.customerId === 'cust-101'))

  const emptyReviews = selectReviewsForSession(state, { role: 'customer', userId: 'cust-unknown' })
  assert.equal(emptyReviews.length, 0)
})
