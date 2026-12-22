import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildOemPerformanceBreakdown,
  computeDetailedTatBreakdown,
  computeDetailedWarrantyAnalysis,
  computeOemMisInsights,
  computeOemMisKpis,
  computeOemPerformanceTotals,
  computeOemPreviousComparisons,
  computeOperationalCosts,
  computeServiceTypeDistribution,
  filterOemMisJobs,
  formatMisInr,
  formatMisTatHours,
  getActiveOemModels,
  resolveDateBounds,
  sortOemPerformanceRows,
} from '../src/utils/oemReports.js'
import { buildInitialPlatformState, selectJobsForSession } from '../src/utils/workflow.js'
import { computeOemMisReport } from '../src/utils/oemAnalytics.js'

test('OEM MIS filters maintain account isolation, dependent models and date bounds', () => {
  const state = buildInitialPlatformState()
  const oem1Jobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oem2Jobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-302' })
  const oem1Products = state.products.filter((p) => p.oemId === 'oem-301')

  assert.ok(oem1Jobs.length >= 30)
  assert.ok(oem1Jobs.every((j) => j.ownerId === 'oem-301'))
  assert.ok(oem2Jobs.every((j) => j.ownerId === 'oem-302'))

  // Dependent models filter by category
  const acModels = getActiveOemModels(oem1Products, 'ac-services')
  assert.ok(acModels.length >= 1)
  assert.ok(acModels.every((p) => p.serviceId === 'ac-services'))

  const acJobs = filterOemMisJobs({
    jobs: oem1Jobs,
    selectedCategory: 'ac-services',
  })
  assert.ok(acJobs.every((j) => j.serviceId === 'ac-services'))

  // Invalid custom date range rejected cleanly
  const badBounds = resolveDateBounds({
    rangeMode: 'custom',
    customStart: '2026-12-20',
    customEnd: '2026-12-10',
  })
  assert.equal(badBounds.valid, false)
  assert.match(badBounds.error, /Start date/)
})

test('OEM MIS metrics reconcile cleanly with computeOemMisReport and distribute service types accurately', () => {
  const state = buildInitialPlatformState()
  const oem1Jobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oem1Parts = state.partsUsage.filter((u) => u.oemId === 'oem-301')
  const oem1Invoices = state.invoices.filter((i) => i.billedRole === 'oem' && i.billedToId === 'oem-301')
  const now = Date.now()

  const base = computeOemMisReport({ jobs: oem1Jobs, partsUsage: oem1Parts, invoices: oem1Invoices, now })
  const kpis = computeOemMisKpis({ jobs: oem1Jobs, now })
  const costs = computeOperationalCosts({ filteredJobs: oem1Jobs, partsUsage: oem1Parts, invoices: oem1Invoices })
  const dist = computeServiceTypeDistribution(oem1Jobs)

  assert.equal(kpis.total, base.total)
  assert.equal(kpis.completed, base.completed)
  assert.equal(kpis.installations, base.installations)
  assert.equal(kpis.repairs, base.repairs)
  assert.equal(kpis.warrantyCalls, base.warrantyCalls)
  assert.equal(kpis.completionRate, base.completionRate)
  assert.equal(kpis.avgTatHours, base.avgTatHours)
  assert.equal(kpis.withinTargetPct, base.withinTargetPct)
  assert.equal(costs.partsCost, base.partsCost)
  assert.equal(costs.outstandingInvoices, base.outstandingInvoices)
  assert.equal(costs.partsCost, 1340)
  assert.equal(costs.outstandingInvoices, 2148)

  // Service distribution counts sum strictly to total tickets
  assert.equal(dist.total, oem1Jobs.length)
  assert.equal(
    dist.rows.reduce((sum, r) => sum + r.value, 0),
    oem1Jobs.length,
  )
})

test('TAT breakdown distinguishes resolved within/late, active states, excluded and missing timestamps', () => {
  const H = 3600000
  const base = Date.parse('2026-12-01T00:00:00Z')
  const sampleJobs = [
    { id: '1', status: 'completed', priority: 'High', createdAt: base, completedAt: base + 12 * H },
    { id: '2', status: 'completed', priority: 'High', createdAt: base, completedAt: base + 30 * H },
    { id: '3', status: 'completed', priority: 'High', createdAt: base }, // missing completedAt
    { id: '4', status: 'requested', priority: 'High', createdAt: base + 80 * H }, // on_track at +90h
    { id: '5', status: 'requested', priority: 'High', createdAt: base + 70 * H }, // at_risk at +90h
    { id: '6', status: 'under_review', priority: 'Urgent', createdAt: base + 60 * H }, // overdue at +90h
    { id: '7', status: 'cancelled', priority: 'Medium', createdAt: base },
  ]
  const breakdown = computeDetailedTatBreakdown({ jobs: sampleJobs, now: base + 90 * H })
  assert.equal(breakdown.resolvedWithin, 1)
  assert.equal(breakdown.resolvedLate, 1)
  assert.equal(breakdown.resolvedTotal, 2)
  assert.equal(breakdown.withinTargetPct, 50)
  assert.equal(breakdown.activeOnTrack, 1)
  assert.equal(breakdown.activeAtRisk, 1)
  assert.equal(breakdown.activeOverdue, 1)
  assert.equal(breakdown.missingData, 1)
  assert.equal(breakdown.excluded, 1)
  assert.equal(breakdown.avgTatHours, 21)
})

test('Warranty analysis maps every ticket to one canonical bucket and handles legacy fields', () => {
  const jobs = [
    { id: 'a', serviceId: 'ac-services', warrantyStatus: 'in_warranty' },
    { id: 'b', serviceId: 'ac-services', warrantyStatus: 'out_of_warranty' },
    { id: 'c', serviceId: 'ro-services', warrantyStatus: 'pending_verification' },
    { id: 'd', serviceId: 'ro-services', type: 1 }, // legacy in_warranty
    { id: 'e', serviceId: 'kitchen-appliances' }, // missing -> pending_verification
  ]
  const res = computeDetailedWarrantyAnalysis(jobs)
  assert.equal(res.total, 5)
  assert.equal(res.buckets.find((b) => b.key === 'in_warranty')?.value, 2)
  assert.equal(res.buckets.find((b) => b.key === 'out_of_warranty')?.value, 1)
  assert.equal(res.buckets.find((b) => b.key === 'pending_verification')?.value, 2)
  assert.equal(
    res.buckets.reduce((s, b) => s + b.value, 0),
    res.total,
  )
})

test('Performance breakdown computes weighted totals from underlying tickets and keeps nulls last when sorting', () => {
  const H = 3600000
  const base = Date.parse('2026-12-01T00:00:00Z')
  const products = [
    { id: 'p1', name: 'Model A', sku: 'A-1', serviceId: 'ac-services' },
    { id: 'p2', name: 'Model B', sku: 'B-2', serviceId: 'ro-services' },
  ]
  const jobs = [
    // Model A: 1 completed / 1 total (100%), avg TAT 10h
    { id: 'j1', productId: 'p1', serviceId: 'ac-services', status: 'completed', createdAt: base, completedAt: base + 10 * H },
    // Model B: 0 completed / 3 total (0%), avg TAT null
    { id: 'j2', productId: 'p2', serviceId: 'ro-services', status: 'requested', createdAt: base },
    { id: 'j3', productId: 'p2', serviceId: 'ro-services', status: 'requested', createdAt: base },
    { id: 'j4', productId: 'p2', serviceId: 'ro-services', status: 'requested', createdAt: base },
  ]
  const rows = buildOemPerformanceBreakdown({ jobs, products, mode: 'product', now: base + 20 * H })
  const totals = computeOemPerformanceTotals(rows, base + 20 * H)
  // Weighted completion is 1/4 = 25%, NOT average of (100% + 0%) / 2 = 50%!
  assert.equal(totals.total, 4)
  assert.equal(totals.completed, 1)
  assert.equal(totals.completionRate, 25)
  assert.equal(totals.avgTatHours, 10)

  const sortedAsc = sortOemPerformanceRows(rows, 'avgTatHours', 'asc')
  assert.equal(sortedAsc[0].id, 'p1')
  assert.equal(sortedAsc[1].id, 'p2') // null stays last even in ascending order
})

test('Empty dataset, zero denominators and missing prior period return safe values and insights', () => {
  const kpis = computeOemMisKpis({ jobs: [] })
  assert.equal(kpis.total, 0)
  assert.equal(kpis.completionRate, null)
  assert.equal(kpis.avgTatHours, null)
  assert.equal(kpis.withinTargetPct, null)
  assert.equal(kpis.warrantyPct, null)

  assert.equal(formatMisTatHours(null), '—')
  assert.equal(formatMisTatHours(52), '2.2 days')
  assert.equal(formatMisInr(1340), '₹1,340')

  const bounds = resolveDateBounds({ rangeMode: '90d', now: Date.now() })
  const comp = computeOemPreviousComparisons({
    allJobs: [],
    bounds,
    currentKpis: kpis,
  })
  assert.equal(comp.total, null)
  assert.equal(comp.completionRate, null)
  assert.equal(comp.avgTatHours, null)
  assert.equal(comp.warrantyCalls, null)

  const insights = computeOemMisInsights({
    serviceDistRows: [{ name: 'Repair', value: 4 }, { name: 'Installation', value: 4 }],
    productRows: [],
    warrantyByCategory: [],
    categoryRows: [],
  })
  assert.match(insights.topServiceType, /tied/)
  assert.equal(insights.topProductVolume, null)
})
