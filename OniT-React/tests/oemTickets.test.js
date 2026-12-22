import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeTicketSummary,
  enrichOemTickets,
  filterAndSortOemTickets,
  formatTicketTatBadge,
  formatTicketTatShort,
  getOemTabCounts,
} from '../src/utils/oemTickets.js'
import { classifyOemWarranty } from '../src/utils/oemAnalytics.js'
import { buildInitialPlatformState, selectJobsForSession } from '../src/utils/workflow.js'

test('REGRESSION ISSUE A: TAT badges format human-readable overdue/remaining durations without negative decimals', () => {
  assert.deepEqual(
    formatTicketTatBadge({ state: 'overdue', overdueHours: 36.4 }),
    { text: '36h 24m overdue', tone: 'overdue' },
  )
  assert.deepEqual(
    formatTicketTatBadge({ state: 'at_risk', remainingHours: 11.6 }),
    { text: '11h 36m left', tone: 'at_risk' },
  )
  assert.deepEqual(
    formatTicketTatBadge({ state: 'resolved_within_target', elapsedHours: 12 }),
    { text: 'Resolved on time', tone: 'completed' },
  )
  assert.deepEqual(
    formatTicketTatBadge({ state: 'resolved_late', overdueHours: 3.33 }),
    { text: 'Resolved 3h 20m late', tone: 'amber' },
  )
  // Ensure no leading minus sign appears anywhere
  assert.ok(!formatTicketTatBadge({ state: 'overdue', overdueHours: 37.4 }).text.startsWith('-'))
})

test('REGRESSION ISSUE B: Legacy #OEM-401 warranty matches Warranty Management (In warranty, not Pending)', () => {
  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oemProducts = state.products.filter((p) => p.oemId === 'oem-301')

  const rows = enrichOemTickets({
    jobs: oemJobs,
    products: oemProducts,
    providers: state.serviceProviders,
    partsUsage: state.partsUsage,
    invoices: state.invoices,
  })

  for (const row of rows) {
    assert.equal(row.warrantyKey, classifyOemWarranty(row.job))
  }

  const oem401 = rows.find((r) => r.job.ref === 'OEM-401')
  if (oem401) {
    assert.equal(oem401.warrantyKey, classifyOemWarranty(oem401.job))
    if (oem401.job.type === 1) {
      assert.equal(oem401.warrantyLabel, 'In warranty')
    }
  }
})

test('Ticket summary metrics allow overlapping unassigned/overdue counts accurately', () => {
  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const rows = enrichOemTickets({
    jobs: oemJobs,
    products: state.products.filter((p) => p.oemId === 'oem-301'),
    providers: state.serviceProviders,
    partsUsage: state.partsUsage,
    invoices: state.invoices,
  })
  const summary = computeTicketSummary(rows)
  assert.equal(summary.total, oemJobs.length)
  assert.equal(summary.awaitingAssignment, rows.filter((r) => r.isUnassigned).length)
  assert.equal(summary.overdue, rows.filter((r) => r.tat.state === 'overdue').length)
})

test('Combined filters and attention sorting stay consistent across List and Board datasets', () => {
  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const rows = enrichOemTickets({
    jobs: oemJobs,
    products: state.products.filter((p) => p.oemId === 'oem-301'),
    providers: state.serviceProviders,
  })

  const filtered = filterAndSortOemTickets(rows, {
    warrantyFilter: 'in_warranty',
    sortBy: 'attention',
  })
  assert.ok(filtered.every((r) => r.warrantyKey === 'in_warranty'))
  if (filtered.some((r) => r.isUrgentAttention)) {
    assert.equal(filtered[0].isUrgentAttention, true)
  }
})

test('formatTicketTatShort formats concise TAT labels for compact rows', () => {
  assert.deepEqual(
    formatTicketTatShort({ state: 'overdue', overdueHours: 42.6 }),
    { text: '42h 36m overdue', tone: 'overdue' },
  )
  assert.deepEqual(
    formatTicketTatShort({ state: 'on_track', remainingHours: 12 }),
    { text: '12h remaining', tone: 'on_track' },
  )
  assert.deepEqual(
    formatTicketTatShort({ state: 'at_risk', remainingHours: 2.5 }),
    { text: '2h 30m remaining', tone: 'at_risk' },
  )
  assert.deepEqual(
    formatTicketTatShort({ state: 'resolved_within_target', elapsedHours: 10 }),
    { text: 'Within target', tone: 'completed' },
  )
  assert.deepEqual(
    formatTicketTatShort({ state: 'resolved_late', overdueHours: 1.5 }),
    { text: '1h 30m late', tone: 'amber' },
  )
  assert.deepEqual(
    formatTicketTatShort({ state: 'excluded' }),
    { text: '', tone: 'muted' },
  )
})

test('getOemTabCounts and historyTab filter align accurately for All/Active/Unassigned/Completed/Cancelled', () => {
  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const rows = enrichOemTickets({
    jobs: oemJobs,
    products: state.products.filter((p) => p.oemId === 'oem-301'),
    providers: state.serviceProviders,
  })
  const counts = getOemTabCounts(rows)

  assert.equal(counts.all, rows.length)
  assert.equal(counts.active, filterAndSortOemTickets(rows, { historyTab: 'active' }).length)
  assert.equal(counts.unassigned, filterAndSortOemTickets(rows, { historyTab: 'unassigned' }).length)
  assert.equal(counts.completed, filterAndSortOemTickets(rows, { historyTab: 'completed' }).length)
  assert.equal(counts.cancelled, filterAndSortOemTickets(rows, { historyTab: 'cancelled' }).length)
  assert.ok(filterAndSortOemTickets(rows, { historyTab: 'active' }).every((r) => r.isActive))
  assert.ok(filterAndSortOemTickets(rows, { historyTab: 'unassigned' }).every((r) => r.isUnassigned))
  assert.ok(filterAndSortOemTickets(rows, { historyTab: 'completed' }).every((r) => r.status === 'completed'))
  assert.ok(filterAndSortOemTickets(rows, { historyTab: 'cancelled' }).every((r) => r.status === 'cancelled'))
})
