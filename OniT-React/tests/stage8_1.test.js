import { test } from 'node:test'
import assert from 'node:assert/strict'
import { serviceCatalog, warrantyDays } from '../src/data/catalog.js'
import { DEMO_SEED_VERSION } from '../src/data/mockData.js'
import { buildSampleBulkCsv, parseCsv, validateBulkCsvRows } from '../src/utils/csv.js'
import { computeClientKpis, computeSitePerformance } from '../src/utils/clientAnalytics.js'
import { checkProviderEligibility, countOpenJobsForProvider } from '../src/utils/dispatch.js'
import {
  loadPlatformState,
  PLATFORM_STORAGE_KEY,
  sanitizeV2State,
} from '../src/utils/migration.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectJobsForSession,
  selectPendingReviewsForCustomer,
  selectRoleMetrics,
  selectSitesForClient,
} from '../src/utils/workflow.js'

test('Idempotent demo migration upgrades sparse pre-8.1 localStorage without duplicating records', () => {
  // Simulate old Stage 3 stored state: no demoSeedVersion, only 1 customer & 2 corporate jobs
  const sparseOldV2 = {
    version: 2,
    area: 1,
    session: { role: 'client', userId: 'client-201', name: 'Northgate Workspace Pvt. Ltd.' },
    jobs: [
      {
        id: 'job-204',
        ref: 'AC-204',
        source: 'customer',
        ownerRole: 'customer',
        ownerId: 'cust-101',
        serviceId: 'ac-services',
        taskLabel: 'Cooling check',
        status: 'completed',
        createdAt: 1000,
        updatedAt: 2000,
        completedAt: 2000,
      },
      {
        id: 'job-301',
        ref: 'CL-301',
        source: 'client',
        ownerRole: 'client',
        ownerId: 'client-201',
        siteId: 'site-201-a',
        serviceId: 'cctv',
        taskLabel: 'Custom edited title',
        status: 'in_progress',
        createdAt: 3000,
        updatedAt: 4000,
        completedAt: null,
      },
      {
        id: 'job-999-custom',
        ref: 'CL-999',
        source: 'client',
        ownerRole: 'client',
        ownerId: 'client-201',
        siteId: 'site-201-a',
        serviceId: 'plumber',
        taskLabel: 'User-created custom ticket',
        status: 'requested',
        createdAt: 5000,
        updatedAt: 5000,
        completedAt: null,
      },
    ],
  }

  const firstPass = sanitizeV2State(sparseOldV2)
  assert.equal(firstPass.state.demoSeedVersion, DEMO_SEED_VERSION)
  // Preserves custom user record & edited seeded record
  assert.ok(firstPass.state.jobs.some((j) => j.id === 'job-999-custom'))
  assert.equal(
    firstPass.state.jobs.find((j) => j.id === 'job-301')?.taskLabel,
    'Custom edited title',
  )
  // Backfills full curated corporate & customer history
  const corpCount = selectJobsForSession(firstPass.state, {
    role: 'client',
    userId: 'client-201',
  }).length
  assert.ok(corpCount >= 40 && corpCount <= 60, `Expected 40-60 corporate jobs, got ${corpCount}`)

  // Second pass must be 100% idempotent — zero duplicates
  const secondPass = loadPlatformState({
    getItem: (k) => (k === PLATFORM_STORAGE_KEY ? JSON.stringify(firstPass.state) : null),
  })
  assert.equal(secondPass.state.jobs.length, firstPass.state.jobs.length)
  assert.equal(
    new Set(secondPass.state.jobs.map((j) => j.id)).size,
    secondPass.state.jobs.length,
  )
})

test('Curated customer demo history populates realistic KPIs, pending reviews and repeat window', () => {
  const state = buildInitialPlatformState()
  const custSession = { role: 'customer', userId: 'cust-101' }
  const metrics = selectRoleMetrics(state, custSession)

  assert.equal(metrics.openJobs, 2)
  assert.equal(metrics.completedJobs, 6)
  assert.equal(metrics.cancelledJobs, 1)
  assert.equal(metrics.openComplaints, 1)
  assert.equal(metrics.pendingReviews, 2)

  const pendingIds = selectPendingReviewsForCustomer(state, 'cust-101').map((j) => j.id)
  assert.ok(pendingIds.includes('job-204'))
  assert.ok(pendingIds.includes('job-207'))

  // Ensure an active accepted/assigned booking is immediately available for tracking timeline
  const custJobs = selectJobsForSession(state, custSession)
  assert.ok(custJobs.some((j) => j.status === 'accepted' || j.status === 'assigned'))

  // Verify repeat-service eligibility distinction (job-204 inside 30d window, job-209 outside)
  const now = new Date('2026-12-21T12:00:00+05:30').getTime()
  const job204 = custJobs.find((j) => j.id === 'job-204')
  const job209 = custJobs.find((j) => j.id === 'job-209')
  const rem204 = Math.max(0, warrantyDays - Math.floor((now - job204.completedAt) / 86400000))
  const rem209 = Math.max(0, warrantyDays - Math.floor((now - job209.completedAt) / 86400000))
  assert.ok(rem204 > 0)
  assert.equal(rem209, 0)
})

test('Corporate 90-day curated dataset totals reconcile across KPIs and site performance', () => {
  const state = buildInitialPlatformState()
  const clientSession = { role: 'client', userId: 'client-201' }
  const corpJobs = selectJobsForSession(state, clientSession)
  const sites = selectSitesForClient(state, 'client-201')
  const kpis = computeClientKpis(corpJobs, state.invoices)
  const sitePerf = computeSitePerformance(sites, corpJobs)

  assert.equal(corpJobs.length, 48)
  assert.equal(kpis.active + kpis.resolved + kpis.cancelled, corpJobs.length)
  assert.equal(
    sitePerf.reduce((sum, s) => sum + s.total, 0),
    corpJobs.length,
  )
  // Multiple statuses represented
  const statuses = new Set(corpJobs.map((j) => j.status))
  for (const s of ['completed', 'assigned', 'accepted', 'in_progress', 'requested', 'under_review', 'cancelled']) {
    assert.ok(statuses.has(s), `Missing corporate status: ${s}`)
  }
})

test('Historical timestamps remain internally consistent across all seeded jobs', () => {
  const state = buildInitialPlatformState()
  for (const job of state.jobs) {
    assert.ok(Number.isFinite(job.createdAt), `Missing createdAt on ${job.id}`)
    assert.ok(Number.isFinite(job.updatedAt), `Missing updatedAt on ${job.id}`)
    assert.ok(job.updatedAt >= job.createdAt, `updatedAt < createdAt on ${job.id}`)
    if (job.status === 'completed') {
      assert.ok(
        Number.isFinite(job.completedAt) && job.completedAt >= job.createdAt,
        `Invalid completedAt on ${job.id}`,
      )
    } else {
      assert.equal(job.completedAt, null, `Non-completed job ${job.id} should have null completedAt`)
    }
  }
})

test('All available providers retain open capacity and new demo bookings have eligible pros', () => {
  const state = buildInitialPlatformState()
  for (const provider of state.serviceProviders) {
    if (provider.availability === 'available') {
      const open = countOpenJobsForProvider(provider, state.jobs)
      assert.ok(
        open < (provider.maxOpenJobs ?? 4),
        `Provider ${provider.name} is overloaded (${open}/${provider.maxOpenJobs})`,
      )
    }
  }
  for (const svc of serviceCatalog) {
    const draft = { serviceId: svc.id, pincode: '201014', areaIndex: 0, rejectedByProviderIds: [] }
    const eligible = state.serviceProviders.filter(
      (p) => checkProviderEligibility(p, draft, state.jobs).eligible,
    )
    assert.ok(eligible.length >= 1, `No eligible provider for ${svc.id} in 201014`)
  }
})

test('Sample CSV runs cleanly through real parser/validator and imports without bypass', () => {
  let state = buildInitialPlatformState()
  const sites = selectSitesForClient(state, 'client-201')
  const sampleCsv = buildSampleBulkCsv(sites, serviceCatalog)
  const parsed = parseCsv(sampleCsv)
  assert.equal(parsed.unclosedQuote, false)
  const checked = validateBulkCsvRows({
    headers: parsed.headers,
    records: parsed.records,
    sites,
    serviceCatalog,
    pincodeCoverage: state.pincodeCoverage,
  })
  assert.equal(checked.fatalError, '')
  assert.equal(checked.invalidRows.length, 0)
  assert.equal(checked.validRows.length, 3)

  const before = state.jobs.length
  state = platformReducer(state, {
    type: 'BULK_CREATE_CLIENT_TICKETS',
    payload: { batchKey: 'sample-try-81', ownerId: 'client-201', rows: checked.validRows },
    now: 999999,
  })
  assert.equal(state.jobs.length, before + 3)
  assert.equal(state.lastBatchResult?.count, 3)

  // Replay prevented
  state = platformReducer(state, {
    type: 'BULK_CREATE_CLIENT_TICKETS',
    payload: { batchKey: 'sample-try-81', ownerId: 'client-201', rows: checked.validRows },
    now: 1000000,
  })
  assert.equal(state.jobs.length, before + 3)
})

test('RESET_DEMO restores complete curated Stage 8.1 dataset and seed version', () => {
  let state = buildInitialPlatformState()
  const initialCount = state.jobs.length
  state = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: 'cust-101',
      serviceId: 'ac-services',
      pincode: '201014',
      areaIndex: 0,
    },
    now: 1000,
  })
  assert.equal(state.jobs.length, initialCount + 1)

  state = platformReducer(state, { type: 'RESET_DEMO' })
  assert.equal(state.demoSeedVersion, DEMO_SEED_VERSION)
  assert.equal(state.jobs.length, initialCount)
  assert.equal(selectJobsForSession(state, { role: 'client', userId: 'client-201' }).length, 48)
  assert.equal(selectJobsForSession(state, { role: 'customer', userId: 'cust-101' }).length, 9)
})
