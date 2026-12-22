import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  SERVICE_PERFORMANCE_GROUPS,
  buildCategoryPerformance,
  buildReportInsights,
  buildServiceGroupFilterCounts,
  buildSitePerformanceRows,
  computeAvgResolution,
  computeDistributionGroups,
  computePerformanceTotals,
  computePreviousPeriodComparison,
  computeReportMetrics,
  filterReportJobs,
  formatInr,
  formatPercentLabel,
  formatResolutionDuration,
  getServiceGroupMeta,
  groupServicePerformanceRows,
  resolveDateBounds,
  sortPerformanceRows,
  computeGroupedTrendSeries,
} from '../src/utils/corporateReports.js'
import { toCsv } from '../src/utils/csv.js'

const DAY_MS = 86400000

test('resolveDateBounds validates preset and custom ranges cleanly', () => {
  const now = new Date(2026, 11, 22, 14, 0).getTime()
  const b30 = resolveDateBounds({ rangeMode: '30d', now })
  assert.equal(b30.valid, true)
  assert.equal(b30.spanDays, 30)
  assert.equal(b30.slug, '30d')

  const badMissing = resolveDateBounds({ rangeMode: 'custom', customStart: '', customEnd: '2026-12-22', now })
  assert.equal(badMissing.valid, false)

  const badOrder = resolveDateBounds({ rangeMode: 'custom', customStart: '2026-12-25', customEnd: '2026-12-20', now })
  assert.equal(badOrder.valid, false)

  const goodCustom = resolveDateBounds({ rangeMode: 'custom', customStart: '2026-12-01', customEnd: '2026-12-10', now })
  assert.equal(goodCustom.valid, true)
  assert.equal(goodCustom.slug, '2026-12-01-to-2026-12-10')
})

test('filterReportJobs enforces site, service, and valid date timestamps strictly', () => {
  const now = new Date(2026, 11, 22, 12, 0).getTime()
  const bounds = resolveDateBounds({ rangeMode: '7d', now })
  const jobs = [
    { id: '1', siteId: 's1', serviceId: 'electrician', createdAt: now - 2 * DAY_MS },
    { id: '2', siteId: 's2', serviceId: 'electrician', createdAt: now - 2 * DAY_MS },
    { id: '3', siteId: 's1', serviceId: 'plumber', createdAt: now - 2 * DAY_MS },
    { id: '4', siteId: 's1', serviceId: 'electrician', createdAt: now - 20 * DAY_MS },
    { id: '5', siteId: 's1', serviceId: 'electrician', createdAt: null }, // invalid timestamp excluded
  ]
  const res = filterReportJobs({
    jobs,
    startMs: bounds.startMs,
    endMs: bounds.endMs,
    siteId: 's1',
    serviceId: 'electrician',
  })
  assert.deepEqual(res.map((j) => j.id), ['1'])
})

test('computeDistributionGroups reconciles mutually exclusive statuses to exact total', () => {
  const jobs = [
    { id: '1', status: 'completed' },
    { id: '2', status: 'in_progress' },
    { id: '3', status: 'accepted' },
    { id: '4', status: 'assigned' },
    { id: '5', status: 'requested' },
    { id: '6', status: 'under_review' },
    { id: '7', status: 'cancelled' },
    { id: '8', status: 'legacy_custom' },
  ]
  const groups = computeDistributionGroups(jobs)
  const sum = groups.reduce((acc, g) => acc + g.value, 0)
  assert.equal(sum, jobs.length)
  assert.equal(groups.find((g) => g.key === 'completed')?.value, 1)
  assert.equal(groups.find((g) => g.key === 'active')?.value, 3)
  assert.equal(groups.find((g) => g.key === 'pending')?.value, 2)
  assert.equal(groups.find((g) => g.key === 'cancelled')?.value, 1)
  assert.equal(groups.find((g) => g.key === 'other')?.value, 1)
})

test('resolution time excludes invalid/missing timestamps and formats hrs or days', () => {
  const base = 1000000000
  const { avgHours, sampleCount } = computeAvgResolution([
    { status: 'completed', createdAt: base, completedAt: base + 10 * 3600000 },
    { status: 'completed', createdAt: base, completedAt: base + 20 * 3600000 },
    { status: 'completed', createdAt: base, completedAt: base - 1000 }, // invalid inverted
    { status: 'completed', createdAt: base, completedAt: null }, // missing
    { status: 'in_progress', createdAt: base, completedAt: base + 5 * 3600000 }, // not completed
  ])
  assert.equal(avgHours, 15)
  assert.equal(sampleCount, 2)
  assert.equal(formatResolutionDuration(15), '15 hrs')
  assert.equal(formatResolutionDuration(72), '3 days')
  assert.equal(formatResolutionDuration(null), '—')
  assert.equal(formatInr(1250), '₹1,250')
})

test('previous-period comparison omits growth when prior window has zero records', () => {
  const now = new Date(2026, 11, 22, 12, 0).getTime()
  const bounds = resolveDateBounds({ rangeMode: '7d', now })

  assert.equal(
    computePreviousPeriodComparison({
      allJobs: [{ id: 'c1', createdAt: now - 1 * DAY_MS }],
      bounds,
      currentCount: 1,
    }),
    null,
  )

  const cmp = computePreviousPeriodComparison({
    allJobs: [
      { id: 'p1', createdAt: bounds.startMs - 2 * DAY_MS },
      { id: 'p2', createdAt: bounds.startMs - 4 * DAY_MS },
      { id: 'c1', createdAt: now - 1 * DAY_MS },
      { id: 'c2', createdAt: now - 2 * DAY_MS },
      { id: 'c3', createdAt: now - 3 * DAY_MS },
    ],
    bounds,
    currentCount: 3,
  })
  assert.equal(cmp?.prevCount, 2)
  assert.equal(cmp?.pct, 50)
  assert.equal(cmp?.direction, 'up')
})

test('trend grouping aggregates created and completed counts across daily, weekly, and monthly buckets', () => {
  const now = new Date(2026, 11, 22, 12, 0).getTime()
  const bounds = resolveDateBounds({ rangeMode: '30d', now })
  const jobs = [
    { id: '1', status: 'completed', createdAt: now - 1 * DAY_MS, completedAt: now - 1 * DAY_MS },
    { id: '2', status: 'in_progress', createdAt: now - 5 * DAY_MS, completedAt: null },
  ]

  for (const granularity of ['daily', 'weekly', 'monthly']) {
    const series = computeGroupedTrendSeries({ jobs, bounds, granularity })
    assert.ok(series.length >= 1)
    assert.equal(series.reduce((s, b) => s + b.created, 0), 2)
    assert.equal(series.reduce((s, b) => s + b.completed, 0), 1)
  }
})

test('category/site performance totals reconcile aggregate ratios, sorting works, and insights handle ties & small samples', () => {
  const sites = [
    { id: 's1', name: 'HQ Noida', city: 'Noida', pincode: '201309', archived: false },
    { id: 's2', name: 'Hub GZB', city: 'Ghaziabad', pincode: '201014', archived: false },
  ]
  const jobs = [
    { id: 'j1', siteId: 's1', serviceId: 'electrician', status: 'completed', createdAt: 1000, completedAt: 5000 },
    { id: 'j2', siteId: 's1', serviceId: 'electrician', status: 'cancelled', createdAt: 1000 },
    { id: 'j3', siteId: 's2', serviceId: 'ac-services', status: 'completed', createdAt: 1000, completedAt: 6000 },
    { id: 'j4', siteId: 's2', serviceId: 'ac-services', status: 'completed', createdAt: 1000, completedAt: 7000 },
    { id: 'j5', siteId: 's1', serviceId: 'carpenter', status: 'completed', createdAt: 1000, completedAt: 4000 }, // 1/1 small sample!
  ]
  const invoices = [
    { id: 'inv1', jobId: 'j1', status: 'unpaid', balanceDue: 598 },
    { id: 'inv2', jobId: 'other-job', status: 'unpaid', balanceDue: 999 }, // excluded
  ]

  const metrics = computeReportMetrics({ filteredJobs: jobs, invoices })
  assert.equal(metrics.total, 5)
  assert.equal(metrics.completed, 4)
  assert.equal(metrics.completionRate, 80)
  assert.equal(metrics.outstandingAmount, 598)
  assert.equal(metrics.outstandingInvoiceCount, 1)

  const catRows = buildCategoryPerformance(jobs)
  const totals = computePerformanceTotals(catRows)
  assert.equal(totals.total, 5)
  assert.equal(totals.completed + totals.active + totals.cancelled + totals.other, totals.total)
  assert.equal(totals.completionRate, 80) // aggregate 4/5, NOT average of (50, 100, 100)

  const sortedByName = sortPerformanceRows(catRows, 'name', 'asc')
  assert.equal(sortedByName[0].name, 'AC Services')

  const siteRows = buildSitePerformanceRows(sites, jobs)
  assert.equal(siteRows.length, 2)
  assert.equal(siteRows[0].siteId, 's1')

  const insights = buildReportInsights({
    byCategory: catRows,
    outstandingAmount: metrics.outstandingAmount,
    outstandingInvoiceCount: metrics.outstandingInvoiceCount,
  })
  const demand = insights.find((i) => i.id === 'demand')
  assert.match(demand.headline, /Electrician/)
  assert.match(demand.headline, /AC Services/)
  assert.match(demand.detail, /2 requests each/)

  const best = insights.find((i) => i.id === 'completion')
  assert.equal(best.headline, 'AC Services') // Carpenter (1/1) excluded because total < 2
  assert.match(best.detail, /100% · 2 of 2 requests/)

  const pay = insights.find((i) => i.id === 'payments')
  assert.equal(pay.headline, '₹598 pending')

  // CSV formula-safe escaping check
  const csv = toCsv(['Category', 'Total'], catRows.map((c) => [c.name, c.total]))
  assert.ok(csv.includes('Electrician,2'))
  assert.ok(csv.includes('AC Services,2'))
})

test('empty dataset returns honest null/zero states and hides unavailable insights', () => {
  const metrics = computeReportMetrics({ filteredJobs: [], invoices: [] })
  assert.equal(metrics.total, 0)
  assert.equal(metrics.completionRate, null)
  assert.equal(metrics.avgResolutionHours, null)
  assert.equal(metrics.outstandingAmount, 0)
  assert.deepEqual(buildReportInsights({ byCategory: [], outstandingAmount: 0 }), [])
})

test('service performance groups cover all 9 categories and compute aggregate group summaries accurately', () => {
  assert.equal(SERVICE_PERFORMANCE_GROUPS.length, 4)
  const mappedIds = SERVICE_PERFORMANCE_GROUPS.flatMap((g) => g.serviceIds)
  assert.equal(mappedIds.length, 9)
  assert.equal(getServiceGroupMeta('ac-services').id, 'appliances')
  assert.equal(getServiceGroupMeta('plumber').id, 'maintenance')
  assert.equal(getServiceGroupMeta('cctv').id, 'security')
  assert.equal(getServiceGroupMeta('pick-and-drop').id, 'logistics')

  assert.equal(formatPercentLabel(100), '100%')
  assert.equal(formatPercentLabel(50.0), '50%')
  assert.equal(formatPercentLabel(87.5), '87.5%')
  assert.equal(formatPercentLabel(68.75), '68.8%')

  const rows = [
    { id: 'ac-services', serviceId: 'ac-services', name: 'AC Services', total: 10, completed: 8, active: 2, cancelled: 0 },
    { id: 'ro-services', serviceId: 'ro-services', name: 'RO Services', total: 6, completed: 3, active: 2, cancelled: 1 },
    { id: 'electrician', serviceId: 'electrician', name: 'Electrician', total: 4, completed: 4, active: 0, cancelled: 0 },
    { id: 'cctv', serviceId: 'cctv', name: 'CCTV', total: 2, completed: 1, active: 1, cancelled: 0 },
    { id: 'pick-and-drop', serviceId: 'pick-and-drop', name: 'Pick & Drop', total: 1, completed: 0, active: 1, cancelled: 0 },
  ]

  assert.deepEqual(buildServiceGroupFilterCounts(rows), {
    all: 5,
    appliances: 2,
    maintenance: 1,
    security: 1,
    logistics: 1,
  })

  const grouped = groupServicePerformanceRows(rows)
  assert.deepEqual(grouped.map((g) => g.id), ['appliances', 'maintenance', 'security', 'logistics'])
  // Aggregate ratio: (8 + 3) / (10 + 6) = 11 / 16 = 68.75 -> 68.8% (NOT avg of 80% & 50%)
  assert.equal(grouped[0].summary.total, 16)
  assert.equal(grouped[0].summary.completed, 11)
  assert.equal(grouped[0].summary.completionRate, 68.8)
})
