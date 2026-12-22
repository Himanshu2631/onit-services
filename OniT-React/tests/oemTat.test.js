import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeTargetConsumptionPct,
  computeTatSummary,
  DEFAULT_TAT_TARGETS,
  enrichTatRows,
  filterAndSortTatRows,
  formatTatOutcomeLabel,
} from '../src/utils/oemTat.js'
import { computeOemMisReport } from '../src/utils/oemAnalytics.js'
import { buildInitialPlatformState, selectJobsForSession } from '../src/utils/workflow.js'

test('TAT summary separates active overdue from completed late and matches MIS Reports within-target %', () => {
  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oemProducts = state.products.filter((p) => p.oemId === 'oem-301')
  const now = Date.now()

  const rows = enrichTatRows({
    jobs: oemJobs,
    products: oemProducts,
    providers: state.serviceProviders,
    partsUsage: state.partsUsage,
    now,
  })
  const summary = computeTatSummary(rows, oemJobs, now)
  const mis = computeOemMisReport({ jobs: oemJobs, partsUsage: state.partsUsage, invoices: state.invoices, now })

  // Exact MIS consistency
  assert.equal(summary.withinTargetPct, mis.withinTargetPct)
  // Active health segments sum to activeValidTotal
  assert.equal(summary.onTrack + summary.atRisk + summary.overdue, summary.activeValidTotal)
  // Completed late tickets never appear inside active overdue
  const activeOverdueRows = rows.filter((r) => r.tat.state === 'overdue')
  assert.ok(activeOverdueRows.every((r) => !r.isCompleted))
  assert.equal(activeOverdueRows.length, summary.overdue)
})

test('Changing at-risk threshold reclassifies active tickets without modifying completed ticket metrics', () => {
  const H = 3600000
  const base = Date.parse('2026-12-01T00:00:00Z')
  const jobs = [
    // Active High (24h target), 18h elapsed -> 6h remaining (25% of target)
    { id: 'a1', ref: 'OEM-1', status: 'requested', priority: 'High', createdAt: base },
    // Completed High (24h target), resolved in 12h (frozen)
    { id: 'c1', ref: 'OEM-2', status: 'completed', priority: 'High', createdAt: base, completedAt: base + 12 * H },
    // Completed High (24h target), resolved in 30h (late, frozen)
    { id: 'c2', ref: 'OEM-3', status: 'completed', priority: 'High', createdAt: base, completedAt: base + 30 * H },
  ]
  const now = base + 18 * H

  const rows15 = enrichTatRows({ jobs, now, atRiskRatio: 0.15 })
  const rows25 = enrichTatRows({ jobs, now, atRiskRatio: 0.25 })
  const s15 = computeTatSummary(rows15, jobs, now)
  const s25 = computeTatSummary(rows25, jobs, now)

  assert.equal(s15.onTrack, 1)
  assert.equal(s15.atRisk, 0)
  assert.equal(s25.onTrack, 0)
  assert.equal(s25.atRisk, 1)

  // Completed percentage stays frozen across threshold changes
  assert.equal(s15.withinTargetPct, 50)
  assert.equal(s25.withinTargetPct, 50)
})

test('Target consumption exceeds 100% for overdue tickets while visual bar caps at 100%', () => {
  const H = 3600000
  const base = Date.parse('2026-12-01T00:00:00Z')
  const jobs = [
    { id: 'ov', ref: 'OEM-411', status: 'under_review', priority: 'Urgent', createdAt: base },
  ]
  // 48h 48m = 48.8h elapsed against 12h target => 406.7%
  const rows = enrichTatRows({ jobs, now: base + 48.8 * H })
  assert.equal(rows[0].tat.state, 'overdue')
  assert.equal(rows[0].tat.targetHours, DEFAULT_TAT_TARGETS.Urgent)
  assert.equal(computeTargetConsumptionPct(rows[0].tat), 406.7)
  assert.equal(rows[0].barPct, 100)
  assert.equal(formatTatOutcomeLabel(rows[0].tat), '36h 48m overdue')
})

test('Missing timestamps are surfaced honestly and cancelled tickets are excluded', () => {
  const jobs = [
    { id: 'm1', ref: 'OEM-9', status: 'requested', priority: 'Medium' }, // missing createdAt
    { id: 'x1', ref: 'OEM-10', status: 'cancelled', priority: 'Urgent', createdAt: Date.now() - 86400000 },
  ]
  const rows = enrichTatRows({ jobs })
  assert.equal(rows.length, 1) // cancelled excluded
  assert.equal(rows[0].tat.state, 'unknown')
  assert.equal(rows[0].consumptionPct, null)
  const summary = computeTatSummary(rows, jobs)
  assert.equal(summary.unknown, 1)
  assert.equal(summary.unknownActive, 1)
  assert.equal(summary.activeValidTotal, 0)
  assert.equal(summary.withinTargetPct, null)
})

test('Urgency-first sorting places urgent overdue ahead of other active and completed tickets', () => {
  const H = 3600000
  const base = Date.parse('2026-12-01T00:00:00Z')
  const jobs = [
    { id: 'done', ref: '1', status: 'completed', priority: 'Low', createdAt: base, completedAt: base + 10 * H },
    { id: 'on', ref: '2', status: 'requested', priority: 'Medium', createdAt: base + 20 * H },
    { id: 'hi-ov', ref: '3', status: 'requested', priority: 'High', createdAt: base },
    { id: 'ur-ov', ref: '4', status: 'requested', priority: 'Urgent', createdAt: base },
  ]
  const rows = enrichTatRows({ jobs, now: base + 30 * H })
  const sorted = filterAndSortTatRows(rows, { scopeTab: 'all', sortBy: 'urgency' })
  assert.deepEqual(
    sorted.map((r) => r.id),
    ['ur-ov', 'hi-ov', 'on', 'done'],
  )
})
