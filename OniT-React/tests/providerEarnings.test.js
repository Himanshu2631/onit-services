import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCsvFilename,
  computeCalendarSnapshot,
  computeEarningsChartSeries,
  computeRangeTotals,
  enrichProviderEarnings,
  filterAndSortHistory,
  filterByRollingRange,
  formatInr,
} from '../src/utils/providerEarnings.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Financial reconciliation matches prov-401 records exactly with Indian formatting', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id
  const all = enrichProviderEarnings({
    earnings: state.earnings,
    jobs: state.jobs,
    providerId: p1,
  })
  const totals = computeRangeTotals(all)

  assert.equal(totals.totalAmount, 1112)
  assert.equal(totals.settledAmount, 681)
  assert.equal(totals.pendingAmount, 431)
  assert.equal(totals.settledAmount + totals.pendingAmount, totals.totalAmount)
  assert.equal(totals.settledPct, 61.2)
  assert.equal(totals.pendingPct, 38.8)

  assert.equal(formatInr(1112), '₹1,112')
  assert.equal(formatInr(125000), '₹1,25,000')
  assert.equal(formatInr(1112, true), '₹••••')

  const snap = computeCalendarSnapshot(all)
  assert.equal(snap.avgPerJob, 278)
  assert.equal(computeCalendarSnapshot([]).avgPerJob, null)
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
  assert.equal(totals.totalAmount, 1112)
  assert.equal(totals.settledAmount, 1112)
  assert.equal(totals.pendingAmount, 0)
  assert.equal(filterAndSortHistory(after1, { statusFilter: 'pending' }).length, 0)

  const p2After = state.earnings.filter((e) => e.providerId === p2)
  assert.deepEqual(p2After, p2Before)
})
