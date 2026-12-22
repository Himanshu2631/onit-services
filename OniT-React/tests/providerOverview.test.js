import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildOverviewDailySummary,
  computeProviderOverviewBundle,
  selectOverviewFeaturedJob,
} from '../src/utils/providerOverview.js'
import { computeProviderReviews } from '../src/utils/providerAnalytics.js'
import { enrichProviderEarnings, computeCalendarSnapshot } from '../src/utils/providerEarnings.js'
import { buildInitialPlatformState } from '../src/utils/workflow.js'

test('Featured job audit picks 12-2 pm active slot or earliest upcoming ahead of 4-6 pm', () => {
  // Current time: 22 Dec 2026 at 10:00 AM (both 12-2 and 4-6 are upcoming)
  const at10am = new Date(2026, 11, 22, 10, 0).getTime()
  const jobs = [
    {
      id: 'j4',
      status: 'accepted',
      scheduledStartMs: new Date(2026, 11, 22, 16, 0).getTime(),
      scheduledEndMs: new Date(2026, 11, 22, 18, 0).getTime(),
    },
    {
      id: 'j12',
      status: 'accepted',
      scheduledStartMs: new Date(2026, 11, 22, 12, 0).getTime(),
      scheduledEndMs: new Date(2026, 11, 22, 14, 0).getTime(),
    },
  ]
  const pick10 = selectOverviewFeaturedJob(jobs, at10am)
  assert.equal(pick10.id, 'j12')
  assert.equal(pick10.featureKind, 'upcoming')

  // At 1:00 PM -> 12-2 is currently active_slot
  const at1pm = new Date(2026, 11, 22, 13, 0).getTime()
  assert.equal(selectOverviewFeaturedJob(jobs, at1pm).featureKind, 'active_slot')

  // In-progress job always beats accepted
  const withInProg = [...jobs, { id: 'ip', status: 'in_progress', scheduledStartMs: at1pm }]
  assert.equal(selectOverviewFeaturedJob(withInProg, at1pm).id, 'ip')

  // Past-due uncompleted accepted job flagged as past_due (not upcoming)
  const at8pm = new Date(2026, 11, 22, 20, 0).getTime()
  assert.equal(selectOverviewFeaturedJob(jobs, at8pm).featureKind, 'past_due')
})

test('Overview bundle reconciles strictly with Earnings, Ratings, Requests and isolates technicians', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]
  const p2 = state.serviceProviders[1]
  const now = new Date(2026, 11, 22, 10, 0).getTime()

  const b1 = computeProviderOverviewBundle({
    provider: p1,
    jobs: state.jobs,
    earnings: state.earnings,
    reviews: state.reviews,
    providerKyc: state.providerKyc,
    providerSupport: state.providerSupport,
    pincodeCoverage: state.pincodeCoverage,
    now,
  })
  const b2 = computeProviderOverviewBundle({
    provider: p2,
    jobs: state.jobs,
    earnings: state.earnings,
    reviews: state.reviews,
    providerKyc: state.providerKyc,
    providerSupport: state.providerSupport,
    pincodeCoverage: state.pincodeCoverage,
    now,
  })

  // Matches Earnings & Payments exactly
  const directEarn = computeCalendarSnapshot(
    enrichProviderEarnings({ earnings: state.earnings, jobs: state.jobs, providerId: p1.id }),
    now,
  )
  assert.equal(b1.earningsSnapshot.thisWeek, directEarn.thisWeek)
  assert.equal(b1.pendingAmount, 431)

  // Matches Ratings & Reviews exactly
  assert.equal(b1.kpis.rating, computeProviderReviews(state.reviews, p1.id).average)
  assert.equal(b1.kpis.rating, 4.5)

  // Incoming requests strictly separate from confirmed schedule
  assert.equal(b1.incomingTotal, 1)
  assert.equal(b1.todaysSchedule.some((j) => j.status === 'assigned'), false)

  // Technician isolation
  assert.notEqual(b1.kpis.rating, b2.kpis.rating)
  assert.equal(b2.pendingAmount, 0)
})

test('Dynamic daily summary handles offline, active, incoming and empty states with proper grammar', () => {
  assert.match(buildOverviewDailySummary({ isOnline: false }), /offline/i)
  assert.match(buildOverviewDailySummary({ isOnline: true, inProgressCount: 1 }), /1 service currently in progress/i)
  assert.match(buildOverviewDailySummary({ isOnline: true, activeCount: 2, incomingCount: 1 }), /2 active jobs and 1 new request/i)
  assert.match(buildOverviewDailySummary({ isOnline: true, completedTodayCount: 1 }), /caught up/i)
  assert.match(buildOverviewDailySummary({ isOnline: true }), /ready for new requests/i)
})

test('Overview recentJobs returns up to 5 completed or cancelled jobs newest first without active jobs', () => {
  const state = buildInitialPlatformState()
  const p = state.serviceProviders[0]
  const now = new Date(2026, 11, 22, 10, 0).getTime()
  const syntheticJobs = Array.from({ length: 7 }, (_, i) => ({
    id: `hist-${i}`,
    ref: `PR-${800 + i}`,
    serviceId: 'ac',
    taskLabel: `AC check ${i}`,
    pincode: '201014',
    areaIndex: 0,
    siteLabel: 'Indirapuram',
    scheduledDate: '2026-12-20',
    scheduledSlot: '10:00 AM - 12:00 PM',
    assignedProviderId: p.id,
    status: i === 6 ? 'cancelled' : 'completed',
    payoutAmount: 450,
    createdAt: now - (10 - i) * 3600_000,
    updatedAt: now - (10 - i) * 3600_000,
    completedAt: i === 6 ? null : now - (10 - i) * 3600_000,
  }))
  const activeJob = {
    ...syntheticJobs[0],
    id: 'active-1',
    ref: 'PR-999',
    status: 'accepted',
    scheduledDate: '2026-12-22',
    scheduledSlot: '12:00 PM - 2:00 PM',
    completedAt: null,
  }

  const bundle = computeProviderOverviewBundle({
    provider: p,
    jobs: [...syntheticJobs, activeJob],
    earnings: [],
    reviews: [],
    providerKyc: {},
    providerSupport: [],
    pincodeCoverage: state.pincodeCoverage,
    now,
  })

  assert.equal(bundle.recentJobs.length, 5)
  assert.equal(bundle.recentJobs.some((j) => j.id === 'active-1'), false)
  assert.equal(bundle.recentJobs[0].id, 'hist-6')

  // Empty dashboard state remains safe
  const emptyBundle = computeProviderOverviewBundle({
    provider: { ...p, availability: 'available' },
    jobs: [],
    earnings: [],
    reviews: [],
    providerKyc: {},
    providerSupport: [],
    pincodeCoverage: state.pincodeCoverage,
    now,
  })
  assert.equal(emptyBundle.recentJobs.length, 0)
  assert.equal(emptyBundle.todaysSchedule.length, 0)
  assert.equal(emptyBundle.incomingTotal, 0)
  assert.equal(emptyBundle.featuredJob, null)
})
