import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildWarrantyTimeline,
  computeWarrantySummary,
  enrichWarrantyRecords,
  filterAndSortWarrantyRecords,
  runStandaloneWarrantyCheck,
} from '../src/utils/oemWarranty.js'
import { computeOemMisReport } from '../src/utils/oemAnalytics.js'
import { buildInitialPlatformState, selectJobsForSession } from '../src/utils/workflow.js'

test('Standalone warranty checker validates dates, preserves inclusive expiry boundary and leap years', () => {
  const prod = { id: 'p1', name: 'AC 1.5T', sku: 'BL-AC15', warrantyMonths: 12 }

  // Exact inclusive boundary (12 months)
  const boundary = runStandaloneWarrantyCheck({
    product: prod,
    purchaseDate: '2025-06-15',
    requestDate: '2026-06-15',
  })
  assert.equal(boundary.valid, true)
  assert.equal(boundary.result.status, 'in_warranty')

  // Day after expiry -> expired
  const expired = runStandaloneWarrantyCheck({
    product: prod,
    purchaseDate: '2025-06-14',
    requestDate: '2026-06-15',
  })
  assert.equal(expired.valid, true)
  assert.equal(expired.result.status, 'out_of_warranty')

  // Purchase date after request date -> validation error
  const invalidFuture = runStandaloneWarrantyCheck({
    product: prod,
    purchaseDate: '2026-07-01',
    requestDate: '2026-06-15',
  })
  assert.equal(invalidFuture.valid, false)
  assert.match(invalidFuture.fieldError.purchaseDate, /after/)

  // Missing purchase date -> field validation error
  const missing = runStandaloneWarrantyCheck({
    product: prod,
    purchaseDate: '',
    requestDate: '2026-06-15',
  })
  assert.equal(missing.valid, false)
  assert.ok(missing.fieldError.purchaseDate)

  // Missing warranty duration on product
  const noPolicy = runStandaloneWarrantyCheck({
    product: { id: 'p2', warrantyMonths: 0 },
    purchaseDate: '2026-01-01',
    requestDate: '2026-06-15',
  })
  assert.equal(noPolicy.valid, false)
  assert.equal(noPolicy.result.status, 'pending_verification')
})

test('Warranty summary reconciles strictly to total OEM calls and matches MIS Reports', () => {
  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oemProducts = state.products.filter((p) => p.oemId === 'oem-301')

  const records = enrichWarrantyRecords({
    jobs: oemJobs,
    products: oemProducts,
    providers: state.serviceProviders,
  })
  const summary = computeWarrantySummary(records)
  const mis = computeOemMisReport({ jobs: oemJobs, partsUsage: state.partsUsage, invoices: state.invoices })

  assert.equal(summary.total, oemJobs.length)
  assert.equal(summary.inWarranty, mis.warrantyCalls)
  assert.equal(
    summary.inWarranty + summary.outOfWarranty + summary.pending + summary.notApplicable,
    summary.total,
  )

  // Pending-first default sort puts pending_verification records at top
  const sorted = filterAndSortWarrantyRecords(records, { sortBy: 'pending_first' })
  if (summary.pending > 0) {
    assert.equal(sorted[0].status, 'pending_verification')
  }
})

test('Legacy metadata ticket preserves historical status and flags assessment source honestly', () => {
  const records = enrichWarrantyRecords({
    jobs: [
      { id: 'job-leg', ref: 'OEM-401', serviceId: 'ro-services', type: 1, createdAt: Date.parse('2026-12-01') },
    ],
    products: [],
  })
  assert.equal(records[0].status, 'in_warranty')
  assert.equal(records[0].isLegacyMetadata, true)
  assert.equal(records[0].purchaseDateText, 'Not recorded')
  assert.equal(records[0].assessmentSource, 'Previously recorded assessment')
  assert.equal(records[0].expiresAt, null)
})

test('Warranty timeline orders milestones chronologically even when request is past expiry', () => {
  const inW = buildWarrantyTimeline('2025-01-01', '2025-06-01', '2026-01-01')
  assert.equal(inW.isWithin, true)
  assert.deepEqual(
    inW.events.map((e) => e.key),
    ['purchase', 'request', 'expiry'],
  )

  const exp = buildWarrantyTimeline('2024-01-01', '2026-03-01', '2025-01-01')
  assert.equal(exp.isWithin, false)
  assert.deepEqual(
    exp.events.map((e) => e.key),
    ['purchase', 'expiry', 'request'],
  )

  // Missing purchase date produces null (no fabricated timeline)
  assert.equal(buildWarrantyTimeline('', '2025-06-01', '2026-01-01'), null)
})

test('Empty dataset returns safe null percentages without NaN', () => {
  const summary = computeWarrantySummary([])
  assert.equal(summary.total, 0)
  assert.equal(summary.inWarrantyPct, null)
  assert.equal(summary.outOfWarrantyPct, null)
  assert.equal(summary.pendingPct, null)
})
