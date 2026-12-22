import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeOemInvoiceSummary,
  enrichOemInvoices,
  filterAndSortOemInvoices,
  getOemInvoiceModels,
} from '../src/utils/oemInvoices.js'
import { computeOemMisReport } from '../src/utils/oemAnalytics.js'
import { buildInitialPlatformState, selectJobsForSession } from '../src/utils/workflow.js'

test('OEM invoices reconcile parts charges once and match MIS Reports outstanding total', () => {
  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oemProducts = state.products.filter((p) => p.oemId === 'oem-301')
  const oemParts = state.partsUsage.filter((u) => u.oemId === 'oem-301')
  const oemInvoices = state.invoices.filter(
    (inv) => inv.billedRole === 'oem' && inv.billedToId === 'oem-301',
  )

  const { scopedItems } = enrichOemInvoices({
    invoices: oemInvoices,
    jobs: oemJobs,
    products: oemProducts,
    partsUsage: oemParts,
  })
  const summary = computeOemInvoiceSummary(scopedItems)
  const mis = computeOemMisReport({ jobs: oemJobs, partsUsage: oemParts, invoices: oemInvoices })

  assert.equal(summary.totalOutstanding, mis.outstandingInvoices)
  assert.equal(summary.totalOutstanding, 2148)
  assert.equal(summary.overdueAmount, 1399)
  assert.equal(summary.unpaidAmount, 749)
  assert.equal(summary.overdueCount, 1)
  assert.equal(summary.unpaidCount, 1)
  assert.equal(summary.outstandingCount, 2)

  // Overdue is never double-counted inside unpaid
  assert.equal(summary.paidCount + summary.unpaidCount + summary.overdueCount, summary.totalCount)

  // Cost breakdown reconciles cleanly (service + parts === totalInvoiced)
  assert.equal(summary.breakdownReconciled, true)
  assert.equal(
    summary.totalServiceCharges + summary.totalPartsCharges,
    summary.totalInvoiced,
  )

  // Specific invoice inv-2001 includes parts once: 299 + 450 = 749
  const inv2001 = scopedItems.find((i) => i.id === 'inv-2001')
  assert.equal(inv2001.serviceCharge, 299)
  assert.equal(inv2001.partsCost, 450)
  assert.equal(inv2001.totalAmount, 749)
  assert.equal(inv2001.partsItems.length, 1)
})

test('OEM invoices enforce account isolation, dependent category/model filters and search', () => {
  const state = buildInitialPlatformState()
  const oem1Jobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oem1Products = state.products.filter((p) => p.oemId === 'oem-301')
  const oem1Invoices = state.invoices.filter(
    (inv) => inv.billedRole === 'oem' && inv.billedToId === 'oem-301',
  )
  const oem2Invoices = state.invoices.filter(
    (inv) => inv.billedRole === 'oem' && inv.billedToId === 'oem-302',
  )
  assert.ok(oem1Invoices.every((i) => !oem2Invoices.some((o) => o.id === i.id)))

  const acModels = getOemInvoiceModels(oem1Products, 'ac-services')
  assert.equal(acModels.length, 1)
  assert.equal(acModels[0].sku, 'BL-AC15-INV')

  const { scopedItems: acScoped } = enrichOemInvoices({
    invoices: oem1Invoices,
    jobs: oem1Jobs,
    products: oem1Products,
    selectedCategory: 'ac-services',
  })
  assert.ok(acScoped.length > 0)
  assert.ok(acScoped.every((i) => i.serviceId === 'ac-services'))

  const byModel = filterAndSortOemInvoices(acScoped, { search: 'OEM-405' })
  assert.equal(byModel.length, 1)
  assert.equal(byModel[0].id, 'inv-2001')
})

test('Default sorting places overdue first, unpaid second and paid afterwards', () => {
  const items = [
    { id: 'p', displayStatus: 'paid', dueDate: 100, totalAmount: 1000, searchHaystack: '' },
    { id: 'u', displayStatus: 'unpaid', dueDate: 300, totalAmount: 500, searchHaystack: '' },
    { id: 'o', displayStatus: 'overdue', dueDate: 200, totalAmount: 800, searchHaystack: '' },
  ]
  const sorted = filterAndSortOemInvoices(items, { sortBy: 'overdue_first' })
  assert.deepEqual(
    sorted.map((i) => i.id),
    ['o', 'u', 'p'],
  )

  const highest = filterAndSortOemInvoices(items, { sortBy: 'highest' })
  assert.deepEqual(
    highest.map((i) => i.id),
    ['p', 'o', 'u'],
  )
})

test('Empty dataset and all-paid invoices report ₹0 outstanding safely', () => {
  const emptySummary = computeOemInvoiceSummary([])
  assert.equal(emptySummary.totalCount, 0)
  assert.equal(emptySummary.totalOutstanding, 0)
  assert.equal(emptySummary.totalInvoiced, 0)

  const allPaid = computeOemInvoiceSummary([
    {
      displayStatus: 'paid',
      serviceCharge: 500,
      partsCost: 200,
      adjustmentAmount: 0,
      totalAmount: 700,
      balanceAmount: 0,
    },
  ])
  assert.equal(allPaid.totalOutstanding, 0)
  assert.equal(allPaid.outstandingCount, 0)
  assert.equal(allPaid.totalInvoiced, 700)
})

test('Positive adjustment is surfaced honestly as Other charges without fabricating taxes', () => {
  const { scopedItems } = enrichOemInvoices({
    invoices: [
      {
        id: 'inv-adj',
        jobId: 'job-x',
        serviceCharge: 400,
        partsCost: 100,
        total: 550,
        balanceDue: 550,
        status: 'issued',
        issuedAt: Date.now(),
        dueDate: Date.now() + 86400000 * 5,
      },
    ],
    jobs: [],
    products: [],
  })
  assert.equal(scopedItems[0].adjustmentAmount, 50)
  const summary = computeOemInvoiceSummary(scopedItems)
  assert.equal(summary.breakdownReconciled, true)
  assert.equal(summary.segments.find((s) => s.key === 'other')?.value, 50)
  assert.equal(summary.totalInvoiced, 550)
})
