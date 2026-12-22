import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildPaymentDistribution,
  computeInvoiceSummary,
  enrichCorporateInvoices,
  filterAndSortInvoices,
  formatInrExact,
  getDueDeltaLabel,
} from '../src/utils/corporateInvoices.js'
import { buildInitialPlatformState, selectInvoicesForSession, selectJobsForSession } from '../src/utils/workflow.js'

const DAY_MS = 86400000
const NOW = new Date(2026, 11, 22, 12, 0).getTime()

const JOBS = [
  { id: 'j1', ref: 'CL-101', siteId: 's1', siteLabel: 'HQ Noida', serviceId: 'electrician', pincode: '201309' },
  { id: 'j2', ref: 'CL-102', siteId: 's2', siteLabel: 'Hub GZB', serviceId: 'ac-services', pincode: '201014' },
]
const INVOICES = [
  { id: 'inv-1', jobId: 'j1', total: 249, advancePaid: 0, balanceDue: 249, status: 'issued', issuedAt: NOW - 5 * DAY_MS, dueDate: NOW + 3 * DAY_MS },
  { id: 'inv-2', jobId: 'j2', total: 349, advancePaid: 0, balanceDue: 349, status: 'issued', issuedAt: NOW - 20 * DAY_MS, dueDate: NOW - 9 * DAY_MS },
  { id: 'inv-3', jobId: 'j1', total: 599, advancePaid: 0, balanceDue: 0, status: 'paid', issuedAt: NOW - 40 * DAY_MS, dueDate: NOW - 25 * DAY_MS },
  { id: 'inv-4', jobId: 'j1', total: 999, status: 'void', issuedAt: NOW - 10 * DAY_MS }, // excluded
]

test('enrichCorporateInvoices computes statuses, overdue days, and filters void/site records', () => {
  const all = enrichCorporateInvoices({ invoices: INVOICES, jobs: JOBS, selectedSiteId: 'all', now: NOW })
  assert.equal(all.length, 3) // void excluded
  assert.equal(all.find((i) => i.id === 'inv-2')?.dueDeltaLabel, '9 days overdue')
  assert.equal(all.find((i) => i.id === 'inv-1')?.dueDeltaLabel, 'Due in 3 days')
  assert.equal(getDueDeltaLabel(NOW, 'unpaid', NOW), 'Due today')
  assert.equal(formatInrExact(1250), '₹1,250')
  assert.equal(formatInrExact(1250.5), '₹1,250.50')

  const s1Only = enrichCorporateInvoices({ invoices: INVOICES, jobs: JOBS, selectedSiteId: 's1', now: NOW })
  assert.equal(s1Only.length, 2)
})

test('computeInvoiceSummary never double-counts overdue invoices and computes paid count percentage', () => {
  const all = enrichCorporateInvoices({ invoices: INVOICES, jobs: JOBS, now: NOW })
  const summary = computeInvoiceSummary(all)
  assert.equal(summary.totalCount, 3)
  assert.equal(summary.paidCount, 1)
  assert.equal(summary.unpaidCount, 1)
  assert.equal(summary.overdueCount, 1)
  assert.equal(summary.overdueAmount, 349)
  assert.equal(summary.unpaidAmount, 249)
  assert.equal(summary.totalOutstanding, 598)
  assert.equal(summary.paidPct, 33.3)

  const dist = buildPaymentDistribution(summary)
  assert.equal(dist.reduce((s, d) => s + d.value, 0), 3)
})

test('filterAndSortInvoices handles tabs, search, date/amount filters, and overdue-first sorting', () => {
  const all = enrichCorporateInvoices({ invoices: INVOICES, jobs: JOBS, now: NOW })

  const defaultSorted = filterAndSortInvoices(all, { sortBy: 'overdue_first', now: NOW })
  assert.deepEqual(defaultSorted.items.map((i) => i.id), ['inv-2', 'inv-1', 'inv-3'])

  const outstanding = filterAndSortInvoices(all, { statusTab: 'outstanding', now: NOW })
  assert.deepEqual(outstanding.items.map((i) => i.id), ['inv-2', 'inv-1'])

  const byAmount = filterAndSortInvoices(all, { amountRange: '300_to_600', now: NOW })
  assert.deepEqual(byAmount.items.map((i) => i.id), ['inv-2', 'inv-3'])

  const bySearch = filterAndSortInvoices(all, { search: 'CL-102', now: NOW })
  assert.deepEqual(bySearch.items.map((i) => i.id), ['inv-2'])

  const last30 = filterAndSortInvoices(all, { dateRange: '30d', now: NOW })
  assert.deepEqual(last30.items.map((i) => i.id), ['inv-2', 'inv-1'])

  const badCustom = filterAndSortInvoices(all, { dateRange: 'custom', customStart: '2026-12-25', customEnd: '2026-12-10', now: NOW })
  assert.ok(badCustom.dateError)
})

test('reconciles with seeded client-201 corporate invoices without mutating records', () => {
  const state = buildInitialPlatformState()
  const session = { role: 'client', userId: 'client-201' }
  const invoices = selectInvoicesForSession(state, session)
  const jobs = selectJobsForSession(state, session)
  const enriched = enrichCorporateInvoices({ invoices, jobs, now: new Date('2026-12-21T12:00:00+05:30').getTime() })
  const summary = computeInvoiceSummary(enriched)
  assert.ok(summary.totalCount > 0)
  assert.equal(summary.overdueAmount, 349)
  assert.equal(summary.unpaidAmount, 249)
  assert.equal(summary.totalOutstanding, 598)
  assert.equal(summary.overdueCount, 1)
  assert.equal(summary.unpaidCount, 1)
})
