import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCsvFilename,
  computeCalendarSnapshot,
  computeEarningsChartSeries,
  computeProviderPayout,
  computeRangeTotals,
  enrichProviderEarnings,
  filterAndSortHistory,
  filterByRollingRange,
  formatInr,
  resolveProviderJobEarnings,
} from '../src/utils/providerEarnings.js'
import { repairProviderEarningsData, sanitizeV2State } from '../src/utils/migration.js'
import { computeProviderOverviewBundle } from '../src/utils/providerOverview.js'
import { enrichProviderJobs } from '../src/utils/providerJobs.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Every completed job across Customer, Corporate Client and OEM has one accurate earning record matching payoutRatio', () => {
  const state = buildInitialPlatformState()
  const provMap = new Map(state.serviceProviders.map((p) => [p.id, p]))
  const completed = state.jobs.filter((j) => j.status === 'completed' && j.assignedProviderId)

  // Verify zero duplicate jobId entries in earnings
  const jobIds = state.earnings.map((e) => e.jobId)
  assert.equal(new Set(jobIds).size, jobIds.length)

  const earnByJob = new Map(state.earnings.map((e) => [e.jobId, e]))
  assert.ok(completed.length >= 70)

  for (const source of ['customer', 'client', 'oem']) {
    const srcJobs = completed.filter((j) => j.source === source)
    assert.ok(srcJobs.length > 0, `expected completed ${source} jobs`)
    for (const job of srcJobs) {
      const earning = earnByJob.get(job.id)
      const provider = provMap.get(job.assignedProviderId)
      const expected = computeProviderPayout(job.amount, provider)
      assert.ok(earning, `missing earning record for ${source} job ${job.id} (${job.ref})`)
      assert.equal(earning.providerId, job.assignedProviderId)
      assert.equal(earning.grossAmount, job.amount)
      assert.equal(earning.payoutAmount, expected, `payout mismatch on ${job.ref}`)
      assert.equal(job.payoutAmount, expected, `job.payoutAmount mismatch on ${job.ref}`)
    }
  }
})

test('Financial reconciliation matches prov-401 records exactly across Overview and Earnings & Payments', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]
  const all = enrichProviderEarnings({
    earnings: state.earnings,
    jobs: state.jobs,
    providerId: p1.id,
  })
  const totals = computeRangeTotals(all)

  const expectedTotal = all.reduce((s, e) => s + e.payoutAmount, 0)
  const expectedPending = all.filter((e) => e.status === 'pending').reduce((s, e) => s + e.payoutAmount, 0)
  const expectedSettled = all.filter((e) => e.status === 'settled').reduce((s, e) => s + e.payoutAmount, 0)

  assert.equal(totals.totalAmount, expectedTotal)
  assert.equal(totals.settledAmount, expectedSettled)
  assert.equal(totals.pendingAmount, expectedPending)
  assert.equal(totals.pendingAmount, 431)
  assert.equal(totals.settledAmount + totals.pendingAmount, totals.totalAmount)
  assert.equal(Number((totals.settledPct + totals.pendingPct).toFixed(1)), 100)

  assert.equal(formatInr(1112), '₹1,112')
  assert.equal(formatInr(125000), '₹1,25,000')
  assert.equal(formatInr(1112, true), '₹••••')
  assert.equal(formatInr(null), '—')

  const snap = computeCalendarSnapshot(all)
  assert.equal(snap.avgPerJob, Math.round(expectedTotal / all.length))
  assert.equal(computeCalendarSnapshot([]).avgPerJob, null)

  // Every completed job shown in Overview -> Recent Jobs resolves to a real earning amount (not blank/unavailable)
  const overview = computeProviderOverviewBundle({
    provider: p1,
    jobs: state.jobs,
    earnings: state.earnings,
    reviews: state.reviews,
    providerKyc: state.providerKyc,
    providerSupport: state.providerSupport,
    pincodeCoverage: state.pincodeCoverage,
  })
  for (const job of overview.recentJobs) {
    if (job.status === 'completed') {
      assert.ok(job.earning, `Overview recent job ${job.ref} missing earning`)
      assert.equal(job.earningsInfo.isUnavailable, false)
      assert.equal(job.earningsInfo.amount, job.earning.payoutAmount)
    }
  }
})

test('resolveProviderJobEarnings distinguishes settled, pending, estimated, zero, unavailable and cancelled safely', () => {
  const provider = { id: 'prov-401', payoutRatio: 0.72 }

  // Settled earning record
  const settled = resolveProviderJobEarnings(
    { id: 'j1', assignedProviderId: 'prov-401', status: 'completed', amount: 500, payoutAmount: 360 },
    { earning: { id: 'e1', jobId: 'j1', providerId: 'prov-401', grossAmount: 500, payoutAmount: 360, status: 'settled' }, provider },
  )
  assert.equal(settled.state, 'settled')
  assert.equal(settled.amount, 360)
  assert.equal(settled.shortLabel, 'Settled')

  // Pending earning record
  const pending = resolveProviderJobEarnings(
    { id: 'j2', assignedProviderId: 'prov-401', status: 'completed', amount: 599, payoutAmount: 431 },
    { earning: { id: 'e2', jobId: 'j2', providerId: 'prov-401', grossAmount: 599, payoutAmount: 431, status: 'pending' }, provider },
  )
  assert.equal(pending.state, 'pending')
  assert.equal(pending.amount, 431)
  assert.equal(pending.shortLabel, 'Pending')

  // Unavailable completed job (no earning & no payoutAmount) -> NEVER substitutes customer charge or ₹0
  const missing = resolveProviderJobEarnings(
    { id: 'j3', assignedProviderId: 'prov-401', status: 'completed', amount: 999 },
    { earning: null, provider },
  )
  assert.equal(missing.state, 'unavailable')
  assert.equal(missing.amount, null)
  assert.equal(missing.isUnavailable, true)
  assert.equal(missing.label, 'Pending calculation')

  // Genuine zero payout only when actual earnings are zero
  const zero = resolveProviderJobEarnings(
    { id: 'j4', assignedProviderId: 'prov-401', status: 'completed', amount: 0, payoutAmount: 0 },
    { earning: { id: 'e4', jobId: 'j4', providerId: 'prov-401', grossAmount: 0, payoutAmount: 0, status: 'settled' }, provider },
  )
  assert.equal(zero.amount, 0)
  assert.equal(zero.isZero, true)
  assert.equal(zero.isUnavailable, false)

  // Cancelled job
  const cancelled = resolveProviderJobEarnings(
    { id: 'j5', assignedProviderId: 'prov-401', status: 'cancelled', amount: 349, payoutAmount: 0 },
    { earning: null, provider },
  )
  assert.equal(cancelled.state, 'not_applicable')
  assert.equal(cancelled.amount, null)

  // Active job estimates using payoutAmount or payoutRatio (never customer charge)
  const active = resolveProviderJobEarnings(
    { id: 'j6', assignedProviderId: 'prov-401', status: 'accepted', amount: 500 },
    { earning: null, provider },
  )
  assert.equal(active.state, 'estimated')
  assert.equal(active.amount, 360)
})

test('Chart buckets reconcile strictly, privacy hides amounts, and CSV filename formats cleanly', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id
  const all = enrichProviderEarnings({
    earnings: state.earnings,
    jobs: state.jobs,
    providerId: p1,
  })
  const range30 = filterByRollingRange(all, 30)
  const series = computeEarningsChartSeries(range30, 30)
  const chartSum = series.reduce((s, b) => s + b.payout, 0)
  const rangeSum = range30.reduce((s, e) => s + e.payoutAmount, 0)
  assert.equal(chartSum, rangeSum)
  assert.match(buildCsvFilename(new Date('2026-12-22').getTime()), /^OniT-Earnings-Dec-2026\.csv$/)
})

test('Settlement transition updates totals without mutating total earnings and isolates technicians', () => {
  let state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id
  const p2 = state.serviceProviders[1].id
  const p2Before = state.earnings.filter((e) => e.providerId === p2)
  const totalBefore = computeRangeTotals(
    enrichProviderEarnings({ earnings: state.earnings, jobs: state.jobs, providerId: p1 }),
  ).totalAmount

  state = platformReducer(state, {
    type: 'UPDATE_EARNINGS',
    payload: { earningId: 'earn-1104', status: 'settled' },
  })

  const after1 = enrichProviderEarnings({
    earnings: state.earnings,
    jobs: state.jobs,
    providerId: p1,
  })
  const totals = computeRangeTotals(after1)
  assert.equal(totals.totalAmount, totalBefore)
  assert.equal(totals.settledAmount, totalBefore)
  assert.equal(totals.pendingAmount, 0)
  assert.equal(filterAndSortHistory(after1, { statusFilter: 'pending' }).length, 0)

  const p2After = state.earnings.filter((e) => e.providerId === p2)
  assert.deepEqual(p2After, p2Before)
})

test('Migration repairs outdated persisted demo payouts and prevents duplicate earnings by jobId', () => {
  const base = buildInitialPlatformState()
  // Simulate an older v4 persisted browser state missing backfilled earnings & containing a custom earning for job-412
  const legacyPersisted = {
    ...base,
    demoSeedVersion: 4,
    jobs: base.jobs.map((j) =>
      j.id === 'job-312' ? { ...j, payoutAmount: Math.round(j.amount * 0.72) } : j,
    ),
    earnings: [
      ...base.earnings.slice(0, 6),
      {
        id: 'earn-1201',
        jobId: 'job-412',
        providerId: 'prov-401',
        grossAmount: 299,
        payoutAmount: 215,
        status: 'pending',
        recordedAt: Date.now() - 86400000,
      },
    ],
  }

  const migrated = sanitizeV2State(legacyPersisted).state
  // No duplicate earning for job-412 and user's existing pending record is preserved
  const job412Earns = migrated.earnings.filter((e) => e.jobId === 'job-412')
  assert.equal(job412Earns.length, 1)
  assert.equal(job412Earns[0].id, 'earn-1201')
  assert.equal(job412Earns[0].status, 'pending')

  // prov-406 job-312 payout repaired from legacy 0.72 (₹179) to 0.75 (₹187)
  const job312 = migrated.jobs.find((j) => j.id === 'job-312')
  assert.equal(job312.payoutAmount, 187)
  assert.equal(migrated.earnings.find((e) => e.jobId === 'job-312').payoutAmount, 187)

  // Re-running repair is 100% idempotent
  const secondPass = repairProviderEarningsData({
    jobs: migrated.jobs,
    earnings: migrated.earnings,
    baseEarnings: base.earnings,
    providers: migrated.serviceProviders,
  })
  assert.equal(secondPass.repaired, false)
  assert.equal(secondPass.earnings.length, migrated.earnings.length)
})

test('Completing a job updates Overview, My Jobs, and Earnings & Payments consistently without duplicates', () => {
  let state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]
  const job = state.jobs.find((j) => j.id === 'job-401') // OEM accepted job for prov-401
  assert.ok(job)

  const beforeSnap = computeCalendarSnapshot(
    enrichProviderEarnings({ earnings: state.earnings, jobs: state.jobs, providerId: p1.id }),
  )
  const now = Date.now()
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: { jobId: job.id, providerId: p1.id },
    now,
  })

  const earnRecords = state.earnings.filter((e) => e.jobId === job.id)
  assert.equal(earnRecords.length, 1)
  assert.equal(earnRecords[0].payoutAmount, job.payoutAmount)
  assert.equal(earnRecords[0].status, 'pending')

  const myJobs = enrichProviderJobs({ jobs: state.jobs, earnings: state.earnings, providerId: p1.id, provider: p1, now })
  const myJob = myJobs.find((j) => j.id === job.id)
  assert.equal(myJob.earningsInfo.state, 'pending')
  assert.equal(myJob.earningsInfo.amount, earnRecords[0].payoutAmount)

  const overview = computeProviderOverviewBundle({
    provider: p1,
    jobs: state.jobs,
    earnings: state.earnings,
    reviews: state.reviews,
    providerKyc: state.providerKyc,
    providerSupport: state.providerSupport,
    pincodeCoverage: state.pincodeCoverage,
    now,
  })
  assert.equal(overview.earningsSnapshot.today, beforeSnap.today + earnRecords[0].payoutAmount)
  assert.equal(overview.recentJobs[0].id, job.id)
  assert.equal(overview.recentJobs[0].earningsInfo.amount, earnRecords[0].payoutAmount)
})
