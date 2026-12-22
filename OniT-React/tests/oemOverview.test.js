import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildAttentionRows,
  buildOemOperationalSummary,
  computeOemOverviewBundle,
  computeProductActivity,
  getTimeBasedGreeting,
  selectPriorityTickets,
} from '../src/utils/oemOverview.js'
import {
  classifyOemWarranty,
  computeOemKpis,
  computeOemTatPerformance,
} from '../src/utils/oemAnalytics.js'
import { buildInitialPlatformState, selectJobsForSession } from '../src/utils/workflow.js'

test('Time-based greeting and dynamic operational summary follow exact priority rules', () => {
  assert.equal(getTimeBasedGreeting(new Date('2026-12-22T08:00:00')), 'Good morning')
  assert.equal(getTimeBasedGreeting(new Date('2026-12-22T14:00:00')), 'Good afternoon')
  assert.equal(getTimeBasedGreeting(new Date('2026-12-22T19:00:00')), 'Good evening')

  assert.match(buildOemOperationalSummary({ active: 0 }), /all caught up/i)
  assert.match(
    buildOemOperationalSummary({ active: 7, overdue: 5, unassigned: 2 }),
    /5 that have exceeded their turnaround target/i,
  )
  assert.match(
    buildOemOperationalSummary({ active: 4, overdue: 0, unassigned: 3 }),
    /3 service requests awaiting technician assignment/i,
  )
  assert.match(
    buildOemOperationalSummary({ active: 2, overdue: 0, unassigned: 0, atRisk: 1 }),
    /1 approaching its deadline/i,
  )
  assert.match(
    buildOemOperationalSummary({ active: 3, overdue: 0, unassigned: 0, atRisk: 0 }),
    /currently within target/i,
  )
})

test('OEM overview bundle reconciles strictly with canonical warranty, TAT and KPI utilities', () => {
  const state = buildInitialPlatformState()
  const now = Date.now()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oemProducts = state.products.filter((p) => p.oemId === 'oem-301')
  const oemPartsUsage = (state.partsUsage || []).filter((u) => u.oemId === 'oem-301')
  const oemInvoices = (state.invoices || []).filter((inv) => inv.ownerId === 'oem-301')

  const bundle = computeOemOverviewBundle({
    jobs: oemJobs,
    products: oemProducts,
    providers: state.serviceProviders,
    partsUsage: oemPartsUsage,
    invoices: oemInvoices,
    selectedCategory: 'all',
    rangeDays: 30,
    now,
  })

  const directKpis = computeOemKpis(oemJobs, now)
  const directPerf = computeOemTatPerformance(oemJobs, now)

  assert.equal(bundle.kpis.active, directKpis.active)
  assert.equal(bundle.kpis.warrantyCalls, directKpis.warrantyCalls)
  assert.equal(bundle.tatSummary.overdue, directKpis.overdue)
  assert.equal(bundle.tatPerf.withinPct, directPerf.withinPct)
  assert.equal(bundle.tatPerf.resolvedTotal, directPerf.resolvedTotal)

  // Warranty distribution sums strictly to total scoped OEM jobs
  const warrantyTotal = bundle.warrantyOverview.rows.reduce((s, r) => s + r.value, 0)
  assert.equal(warrantyTotal, oemJobs.length)
  assert.equal(
    oemJobs.filter((j) => classifyOemWarranty(j) === 'in_warranty').length,
    bundle.kpis.warrantyCalls,
  )

  // Active ticket health counts exclude invalid/missing timestamps from valid denominator
  assert.equal(
    bundle.tatSummary.onTrack + bundle.tatSummary.atRisk + bundle.tatSummary.overdue,
    bundle.tatSummary.activeValidTotal,
  )

  // Zero-count attention rows are hidden
  const zeroRows = buildAttentionRows({ overdue: 0, atRisk: 0, unassigned: 0, pendingWarranty: 0 })
  assert.equal(zeroRows.length, 0)
})

test('Priority ticket queue sorts deterministically and deduplicates records', () => {
  const mk = (id, ref, { priority = 'Medium', tatState = 'on_track', unassigned = false, overdueHours = 0, deadlineAt = 1000 } = {}) => ({
    id,
    isActive: true,
    isUnassigned: unassigned,
    priority,
    warrantyKey: 'in_warranty',
    job: { id, ref },
    tat: { state: tatState, overdueHours, remainingHours: 2, deadlineAt },
  })

  const rows = [
    mk('a', 'OEM-1', { priority: 'Low', tatState: 'on_track' }),
    mk('b', 'OEM-2', { priority: 'High', tatState: 'overdue', overdueHours: 10 }),
    mk('c', 'OEM-3', { priority: 'Urgent', tatState: 'overdue', overdueHours: 4 }),
    mk('d', 'OEM-4', { priority: 'Urgent', tatState: 'on_track', unassigned: true }),
    mk('e', 'OEM-5', { priority: 'Medium', tatState: 'at_risk' }),
    mk('c', 'OEM-3', { priority: 'Urgent', tatState: 'overdue', overdueHours: 4 }), // duplicate
  ]

  const queue = selectPriorityTickets(rows, 5)
  assert.deepEqual(queue.map((r) => r.id), ['c', 'b', 'd', 'e', 'a'])
  assert.equal(new Set(queue.map((r) => r.id)).size, queue.length)
  assert.equal(queue[2].quickAction.kind, 'allocate')
})

test('Product activity preserves historical tickets for archived models and category filter isolates OEM scope', () => {
  const products = [
    { id: 'p1', name: 'Split AC', sku: 'BL-AC15', serviceId: 'ac-services', archived: false },
    { id: 'p2', name: 'Legacy RO', sku: 'BL-RO-OLD', serviceId: 'ro-services', archived: true },
    { id: 'p3', name: 'Unused Archived', sku: 'BL-X', serviceId: 'ac-services', archived: true },
  ]
  const jobs = [
    { id: 'j1', productId: 'p1', serviceId: 'ac-services' },
    { id: 'j2', productId: 'p2', serviceId: 'ro-services' },
    { id: 'j3', productId: 'p2', serviceId: 'ro-services' },
  ]

  const activity = computeProductActivity(products, jobs, 5)
  assert.equal(activity.totalTickets, 3)
  assert.equal(activity.rows.length, 2)
  assert.equal(activity.rows[0].productId, 'p2')
  assert.equal(activity.rows[0].archived, true)
  assert.equal(activity.rows[0].count, 2)
  assert.equal(activity.rows[0].sharePct, 66.7)

  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oemProducts = state.products.filter((p) => p.oemId === 'oem-301')
  const acOnly = computeOemOverviewBundle({
    jobs: oemJobs,
    products: oemProducts,
    providers: state.serviceProviders,
    selectedCategory: 'ac-services',
  })
  assert.ok(acOnly.scopedJobs.every((j) => j.serviceId === 'ac-services'))
  assert.ok(acOnly.productActivity.rows.every((p) => p.serviceId === 'ac-services'))
  assert.ok(acOnly.scopedJobs.length > 0 && acOnly.scopedJobs.length < oemJobs.length)
})

test('Empty dataset produces honest null/empty overview states without NaN or fake percentages', () => {
  const empty = computeOemOverviewBundle({
    jobs: [],
    products: [],
    providers: [],
    selectedCategory: 'all',
  })
  assert.equal(empty.kpis.active, 0)
  assert.equal(empty.kpis.avgTatHours, null)
  assert.equal(empty.tatPerf.withinPct, null)
  assert.equal(empty.priorityTickets.length, 0)
  assert.equal(empty.attentionRows.length, 0)
  assert.equal(empty.warrantyOverview.rows.length, 0)
  assert.equal(empty.productActivity.rows.length, 0)
  assert.match(empty.summarySentence, /all caught up/i)
})
