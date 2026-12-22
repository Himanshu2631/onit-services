import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEMO_SEED_VERSION } from '../src/data/mockData.js'
import { computeClientKpis, computeTrendSeries } from '../src/utils/clientAnalytics.js'
import { countOpenJobsForProvider } from '../src/utils/dispatch.js'
import { sanitizeV2State } from '../src/utils/migration.js'
import {
  classifyOemWarranty,
  computeOemKpis,
  computeOemMisReport,
  computeOemWarrantyDistribution,
  computeTicketTat,
  formatDurationHm,
  tatUrgencyRank,
} from '../src/utils/oemAnalytics.js'
import {
  buildInitialPlatformState,
  selectInvoicesForSession,
  selectJobsForSession,
  selectPrimaryAndUpcomingJobs,
} from '../src/utils/workflow.js'

test('Customer overview prioritizes in_progress ahead of accepted and excludes duplicates from upcoming', () => {
  const state = buildInitialPlatformState()
  const custJobs = selectJobsForSession(state, { role: 'customer', userId: 'cust-101' })
  const { primary, upcoming } = selectPrimaryAndUpcomingJobs(custJobs)

  assert.ok(primary)
  assert.equal(primary.status, 'in_progress')
  assert.equal(upcoming.some((j) => j.id === primary.id), false)
  assert.equal(upcoming.some((j) => j.status === 'in_progress'), false)
  assert.equal(upcoming.some((j) => j.status === 'completed'), false)
  assert.equal(upcoming.some((j) => j.status === 'cancelled'), false)
  assert.ok(upcoming.some((j) => j.status === 'accepted'))
})

test('Corporate overdue invoice amount is calculated separately from total outstanding unpaid balance', () => {
  const state = buildInitialPlatformState()
  const now = new Date('2026-12-21T12:00:00+05:30').getTime()
  const clientSession = { role: 'client', userId: 'client-201' }
  const jobs = selectJobsForSession(state, clientSession)
  const invoices = selectInvoicesForSession(state, clientSession)

  const kpis = computeClientKpis(jobs, invoices, now)
  assert.equal(kpis.outstandingAmount, 249 + 349) // unpaid + overdue
  assert.equal(kpis.overdueAmount, 349) // ONLY overdue invoice inv-1005
  assert.equal(kpis.overdueCount, 1)

  const trend30 = computeTrendSeries(jobs, 30, now)
  const created30 = trend30.reduce((sum, b) => sum + b.created, 0)
  const trend90 = computeTrendSeries(jobs, 90, now)
  const created90 = trend90.reduce((sum, b) => sum + b.created, 0)
  assert.ok(created30 < jobs.length)
  assert.ok(created90 >= created30)
})

test('Canonical OEM warranty classifier handles missing metadata and reconciles all views exactly', () => {
  const legacyJobs = [
    { id: 'l1', status: 'requested', warrantyStatus: 'in_warranty' },
    { id: 'l2', status: 'requested', type: 1 }, // legacy missing warrantyStatus -> in_warranty
    { id: 'l3', status: 'requested', type: 0 }, // legacy missing warrantyStatus -> out_of_warranty
    { id: 'l4', status: 'requested' }, // missing both -> pending_verification
    { id: 'l5', status: 'requested', warrantyStatus: 'not_applicable' },
  ]
  assert.equal(classifyOemWarranty(legacyJobs[0]), 'in_warranty')
  assert.equal(classifyOemWarranty(legacyJobs[1]), 'in_warranty')
  assert.equal(classifyOemWarranty(legacyJobs[2]), 'out_of_warranty')
  assert.equal(classifyOemWarranty(legacyJobs[3]), 'pending_verification')
  assert.equal(classifyOemWarranty(legacyJobs[4]), 'not_applicable')

  const kpis = computeOemKpis(legacyJobs)
  const dist = computeOemWarrantyDistribution(legacyJobs)
  const mis = computeOemMisReport({ jobs: legacyJobs })
  const distTotal = dist.reduce((sum, d) => sum + d.value, 0)

  assert.equal(distTotal, legacyJobs.length)
  assert.equal(kpis.warrantyCalls, 2)
  assert.equal(mis.warrantyCalls, kpis.warrantyCalls)
  assert.equal(kpis.pendingWarranty, 1)

  // Expanded live seed reconciles exactly across Overview, Warranty View, and MIS Report
  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oemDist = computeOemWarrantyDistribution(oemJobs)
  assert.equal(oemDist.reduce((s, d) => s + d.value, 0), oemJobs.length)
  assert.equal(
    computeOemKpis(oemJobs).warrantyCalls,
    computeOemMisReport({ jobs: oemJobs }).warrantyCalls,
  )
})

test('TAT duration formatter outputs hours and minutes and urgency sorting orders actionable tickets first', () => {
  assert.equal(formatDurationHm(26.4), '26h 24m')
  assert.equal(formatDurationHm(19.2), '19h 12m')
  assert.equal(formatDurationHm(14.3), '14h 18m')
  assert.equal(formatDurationHm(0.5), '30m')
  assert.equal(formatDurationHm(12), '12h')

  const H = 3600000
  const base = 1000000000000
  const now = base + 30 * H
  const items = [
    { job: { id: 'ok', priority: 'Low', status: 'completed', createdAt: base, completedAt: base + 10 * H } },
    { job: { id: 'late', priority: 'High', status: 'completed', createdAt: base, completedAt: base + 29 * H } },
    { job: { id: 'track', priority: 'Low', status: 'requested', createdAt: base + 20 * H } },
    { job: { id: 'risk', priority: 'High', status: 'requested', createdAt: base + 10 * H } },
    { job: { id: 'other-od', priority: 'High', status: 'requested', createdAt: base } },
    { job: { id: 'urgent-od', priority: 'Urgent', status: 'requested', createdAt: base } },
  ].map(({ job }) => ({ job, tat: computeTicketTat(job, now) }))

  items.sort((a, b) => tatUrgencyRank(a.job, a.tat) - tatUrgencyRank(b.job, b.tat))
  assert.deepEqual(
    items.map((x) => x.job.id),
    ['urgent-od', 'other-od', 'risk', 'track', 'late', 'ok'],
  )
})

test('Expanded OEM 90-day seed migrates idempotently, keeps unique IDs and preserves provider capacity', () => {
  const state = buildInitialPlatformState()
  assert.equal(state.demoSeedVersion, DEMO_SEED_VERSION)
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  assert.ok(oemJobs.length >= 30 && oemJobs.length <= 45, `Expected 30-45 OEM jobs, got ${oemJobs.length}`)

  // Unique IDs across all jobs and invoices
  assert.equal(new Set(state.jobs.map((j) => j.id)).size, state.jobs.length)
  assert.equal(new Set(state.invoices.map((i) => i.id)).size, state.invoices.length)

  // Every available provider remains below capacity
  for (const p of state.serviceProviders) {
    if (p.availability === 'available') {
      assert.ok(countOpenJobsForProvider(p, state.jobs) < (p.maxOpenJobs ?? 4))
    }
  }

  // Migrating from v3 with legacy job-401 (no warrantyStatus) preserves record & backfills v4 cleanly
  const oldV3 = {
    version: 2,
    demoSeedVersion: 3,
    jobs: state.jobs
      .slice(0, 8)
      .map((j) => (j.id === 'job-401' ? { ...j, warrantyStatus: undefined } : j)),
  }
  const migrated = sanitizeV2State(oldV3)
  assert.equal(migrated.state.demoSeedVersion, DEMO_SEED_VERSION)
  assert.equal(new Set(migrated.state.jobs.map((j) => j.id)).size, migrated.state.jobs.length)
  assert.equal(classifyOemWarranty(migrated.state.jobs.find((j) => j.id === 'job-401')), 'in_warranty')
})
