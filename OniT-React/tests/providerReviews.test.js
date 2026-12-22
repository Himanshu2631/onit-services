import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeStarFillPercentages,
  enrichProviderReviews,
  extractReviewTags,
  filterAndSortProviderReviews,
} from '../src/utils/providerReviews.js'
import { BRAND_STATS } from '../src/data/catalog.js'
import { buildInitialPlatformState } from '../src/utils/workflow.js'

test('5-star and 4-star approved reviews produce exact 4.5 average and half-filled fifth star', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id
  const beforeBrandRating = BRAND_STATS.rating

  const reviewsWithPending = [
    ...state.reviews,
    {
      id: 'rev-pend-99',
      providerId: p1,
      jobId: 'job-401',
      serviceId: 'ro-services',
      stars: 1,
      moderationStatus: 'pending',
      comment: 'Pending review must not affect rating.',
      createdAt: Date.now(),
    },
  ]

  const enriched = enrichProviderReviews({
    reviews: reviewsWithPending,
    jobs: state.jobs,
    providerId: p1,
  })

  assert.equal(enriched.stats.count, 2)
  assert.equal(enriched.stats.average, 4.5)
  assert.deepEqual(computeStarFillPercentages(4.5), [100, 100, 100, 100, 50])

  const five = enriched.stats.distribution.find((d) => d.stars === 5)
  const four = enriched.stats.distribution.find((d) => d.stars === 4)
  assert.equal(five.pct, 50)
  assert.equal(four.pct, 50)
  assert.equal(BRAND_STATS.rating, beforeBrandRating)
})

test('Filtering reviews preserves overall rating and technician isolation', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id
  const p2 = state.serviceProviders[1].id

  const e1 = enrichProviderReviews({ reviews: state.reviews, jobs: state.jobs, providerId: p1 })
  const e2 = enrichProviderReviews({ reviews: state.reviews, jobs: state.jobs, providerId: p2 })

  const only5 = filterAndSortProviderReviews(e1.items, { ratingFilter: '5' })
  assert.equal(only5.length, 1)
  // Overall average unchanged by list filter
  assert.equal(e1.stats.average, 4.5)

  // Technician isolation
  assert.equal(e2.stats.count, 1)
  assert.equal(e2.stats.average, 4)

  // Keyword tags extracted strictly from real comment text
  const tags = extractReviewTags('Clean RO servicing, TDS tested right in front of us.')
  assert.ok(tags.some((t) => t.key === 'clean_service'))
  assert.ok(tags.some((t) => t.key === 'tds_testing'))
})

test('Empty reviews return null average and empty highlights without fake stars', () => {
  const empty = enrichProviderReviews({ reviews: [], jobs: [], providerId: 'prov-999' })
  assert.equal(empty.stats.count, 0)
  assert.equal(empty.stats.average, null)
  assert.equal(empty.items.length, 0)
  assert.equal(empty.highlights.length, 0)
  assert.deepEqual(computeStarFillPercentages(null), [0, 0, 0, 0, 0])
})
