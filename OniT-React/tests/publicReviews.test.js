import test from 'node:test'
import assert from 'node:assert/strict'
import { BRAND_STATS, getServiceById, published } from '../src/data/catalog.js'
import {
  CAROUSEL_AUTOPLAY_MS,
  RATING_LABELS,
  REVIEW_FAQS,
  REVIEW_TRUST_POINTS,
  buildPublishedSummaries,
  deriveOverallHighlights,
  getManualPageInfo,
  getVisibleStorySlots,
  stepStoryIndex,
  wrapStoryIndex,
} from '../src/utils/publicReviews.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectReviewsForSession,
} from '../src/utils/workflow.js'

test('buildPublishedSummaries enriches all 4 stories with headlines, highlights, and valid service targets', () => {
  const items = buildPublishedSummaries(published)
  assert.equal(items.length, 4)
  assert.equal(new Set(items.map((i) => i.id)).size, 4)
  assert.equal(CAROUSEL_AUTOPLAY_MS, 6000)

  for (const [idx, [service, name, body]] of published.entries()) {
    assert.equal(items[idx].service, service)
    assert.equal(items[idx].name, name)
    assert.equal(items[idx].summary, body)
    assert.ok(items[idx].headline)
    assert.ok(items[idx].highlights.length <= 2)
    assert.ok(items[idx].ctaLabel)
    if (items[idx].serviceId) {
      assert.ok(getServiceById(items[idx].serviceId), `invalid serviceId ${items[idx].serviceId}`)
    }
  }

  // Cleaning falls back cleanly to /services (serviceId === null)
  const cleaning = items.find((i) => i.service === 'Cleaning')
  assert.equal(cleaning.serviceId, null)
  assert.equal(cleaning.ctaLabel, 'Explore other services')
})

test('getVisibleStorySlots returns non-overlapping 3/2/1 slots with center active on desktop', () => {
  const items = buildPublishedSummaries(published)

  const desk = getVisibleStorySlots(items, 0, 3)
  assert.equal(desk.length, 3)
  assert.equal(desk[0].index, 3)
  assert.equal(desk[1].index, 0)
  assert.equal(desk[1].isActive, true)
  assert.equal(desk[2].index, 1)
  assert.equal(new Set(desk.map((s) => s.item.id)).size, 3)

  const tab = getVisibleStorySlots(items, 2, 2)
  assert.equal(tab.length, 2)
  assert.equal(tab[0].index, 2)
  assert.equal(tab[0].isActive, true)
  assert.equal(tab[1].index, 3)

  const mob = getVisibleStorySlots(items, 1, 1)
  assert.equal(mob.length, 1)
  assert.equal(mob[0].index, 1)
  assert.equal(mob[0].isActive, true)

  // Two items never duplicate on 3-card request
  assert.equal(getVisibleStorySlots(items.slice(0, 2), 0, 3).length, 2)
  assert.equal(wrapStoryIndex(-1, 4), 3)
  assert.equal(stepStoryIndex(3, 1, 4), 0)
})

test('getManualPageInfo computes dynamic homepage pagination for desktop (2/page) and mobile (1/page)', () => {
  assert.deepEqual(getManualPageInfo(4, 0, 2), {
    page: 0,
    totalPages: 2,
    start: 0,
    end: 2,
    label: '01 / 02',
  })
  assert.deepEqual(getManualPageInfo(4, 1, 2), {
    page: 1,
    totalPages: 2,
    start: 2,
    end: 4,
    label: '02 / 02',
  })
  assert.equal(getManualPageInfo(4, -1, 2).label, '02 / 02')
  assert.equal(getManualPageInfo(4, 2, 2).label, '01 / 02')

  assert.equal(getManualPageInfo(4, 0, 1).label, '01 / 04')
  assert.equal(getManualPageInfo(4, 3, 1).label, '04 / 04')
  assert.equal(getManualPageInfo(4, -1, 1).label, '04 / 04')
})

test('rating labels, highlights, and How reviews work FAQs are complete and accurate', () => {
  assert.deepEqual(RATING_LABELS, {
    1: 'Poor',
    2: 'Fair',
    3: 'Good',
    4: 'Very good',
    5: 'Excellent',
  })

  const items = buildPublishedSummaries(published)
  assert.deepEqual(deriveOverallHighlights(items, 3), [
    'Timely service',
    'Clear communication',
    'Transparent pricing',
  ])

  assert.deepEqual(REVIEW_TRUST_POINTS, [
    'Feedback linked to service visits',
    'Reviews checked before publication',
    'Transparent rating information',
  ])

  assert.equal(REVIEW_FAQS.length, 4)
  assert.equal(new Set(REVIEW_FAQS.map((f) => f.id)).size, 4)
  assert.deepEqual(
    REVIEW_FAQS.map((f) => f.q),
    [
      'Who can leave a review?',
      'Can I review the same service twice?',
      'What happens after I submit a review?',
      'Where does the 4.8 rating come from?',
    ],
  )
  const afterSubmit = REVIEW_FAQS.find((f) => f.id === 'after-submit')
  assert.match(afterSubmit?.a || '', /pending review/i)
  assert.match(afterSubmit?.a || '', /checked before publication/i)
})

test('pending customer demo reviews stay isolated from published stories and published rating', () => {
  const publishedBefore = BRAND_STATS.rating
  const customersBefore = BRAND_STATS.customers
  let state = buildInitialPlatformState()
  const customerId = state.customers[0].id
  const completedJob = state.jobs.find(
    (j) =>
      j.ownerId === customerId &&
      j.status === 'completed' &&
      !state.reviews.some((r) => r.jobId === j.id),
  )
  assert.ok(completedJob)

  state = platformReducer(state, {
    type: 'SUBMIT_REVIEW',
    payload: {
      jobId: completedJob.id,
      customerId,
      stars: 1,
      comment: 'Pending local demo submission.',
    },
    now: 123456,
  })

  const created = state.reviews.find((r) => r.jobId === completedJob.id)
  assert.equal(created.moderationStatus, 'pending_review')
  assert.equal(BRAND_STATS.rating, publishedBefore)
  assert.equal(BRAND_STATS.customers, customersBefore)

  const ownReviews = selectReviewsForSession(state, { role: 'customer', userId: customerId })
  assert.ok(ownReviews.some((r) => r.jobId === completedJob.id))
  const otherReviews = selectReviewsForSession(state, { role: 'customer', userId: 'cust-other' })
  assert.equal(otherReviews.length, 0)
})
