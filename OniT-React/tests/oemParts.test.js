import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeExpenditureBreakdown,
  computePartsSummary,
  enrichPartsCatalogue,
  enrichPartsUsage,
  getCompatiblePartsForJob,
  resolveEffectiveUnitCost,
  resolveInitialPartSelection,
  validatePartUsageDraft,
} from '../src/utils/oemParts.js'
import { computeOemMisReport } from '../src/utils/oemAnalytics.js'
import { buildInitialPlatformState, platformReducer, selectJobsForSession } from '../src/utils/workflow.js'

test('REGRESSION: initial part selection for RO ticket resolves RO Filter Kit ₹890 instead of AC Capacitor ₹450', () => {
  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oemProducts = state.products.filter((p) => p.oemId === 'oem-301')
  const prodIds = new Set(oemProducts.map((p) => p.id))
  const oemParts = state.spareParts.filter((sp) => prodIds.has(sp.productId))

  // First eligible OEM ticket is job-401 (RO product prod-502)
  const roJob = oemJobs.find((j) => j.id === 'job-401')
  assert.equal(roJob.productId, 'prod-502')

  const sel = resolveInitialPartSelection({ jobs: [roJob], parts: oemParts })
  assert.equal(sel.jobId, 'job-401')
  assert.equal(sel.partId, 'part-603') // RO Sediment + Carbon Filter Kit
  assert.equal(sel.unitCost, 890) // Must NEVER carry over AC Capacitor ₹450!

  const compatible = getCompatiblePartsForJob(oemParts, roJob)
  assert.ok(compatible.every((p) => p.productId === 'prod-502'))
  assert.ok(!compatible.some((p) => p.id === 'part-601'))
})

test('Effective unit cost tracks catalogue price unless explicit override is enabled', () => {
  const part = { id: 'part-603', name: 'RO Filter Kit', price: 890 }

  assert.deepEqual(resolveEffectiveUnitCost({ selectedPart: part }), {
    cataloguePrice: 890,
    effectiveCost: 890,
    isOverridden: false,
    valid: true,
  })

  // Changing to another part with override off always uses the new part's price
  const cap = { id: 'part-601', name: 'AC Dual Capacitor', price: 450 }
  assert.equal(resolveEffectiveUnitCost({ selectedPart: cap }).effectiveCost, 450)

  // Explicit valid override is honoured clearly
  const overridden = resolveEffectiveUnitCost({
    selectedPart: part,
    overrideEnabled: true,
    overrideValue: '920',
  })
  assert.equal(overridden.effectiveCost, 920)
  assert.equal(overridden.cataloguePrice, 890)
  assert.equal(overridden.isOverridden, true)
  assert.equal(overridden.valid, true)

  // Invalid override rejected
  assert.equal(
    resolveEffectiveUnitCost({ selectedPart: part, overrideEnabled: true, overrideValue: '-5' }).valid,
    false,
  )
})

test('Validation blocks incompatible parts, fractional quantities and negative unit costs', () => {
  const acJob = { id: 'j1', productId: 'prod-501', status: 'assigned' }
  const roPart = { id: 'part-603', productId: 'prod-502', price: 890 }
  const acPart = { id: 'part-601', productId: 'prod-501', price: 450 }

  assert.equal(validatePartUsageDraft({ job: acJob, part: roPart, quantity: 1 }).valid, false)
  assert.equal(validatePartUsageDraft({ job: acJob, part: acPart, quantity: 1.5 }).valid, false)
  assert.equal(validatePartUsageDraft({ job: acJob, part: acPart, quantity: 0 }).valid, false)
  assert.equal(validatePartUsageDraft({ job: acJob, part: acPart, quantity: 2 }).totalCost, 900)
})

test('Parts summary, expenditure breakdown and invoice reconciliation match MIS Reports', () => {
  const state = buildInitialPlatformState()
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oemProducts = state.products.filter((p) => p.oemId === 'oem-301')
  const prodIds = new Set(oemProducts.map((p) => p.id))
  const oemParts = state.spareParts.filter((sp) => prodIds.has(sp.productId))
  const oemUsage = state.partsUsage.filter((u) => u.oemId === 'oem-301')
  const oemInvoices = state.invoices.filter((i) => i.billedRole === 'oem' && i.billedToId === 'oem-301')

  const enriched = enrichPartsUsage({
    partsUsage: oemUsage,
    jobs: oemJobs,
    products: oemProducts,
    invoices: oemInvoices,
    parts: oemParts,
  })
  const summary = computePartsSummary(enriched)
  const mis = computeOemMisReport({ jobs: oemJobs, partsUsage: oemUsage, invoices: oemInvoices })

  assert.equal(summary.totalExpenditure, mis.partsCost)
  assert.equal(summary.totalExpenditure, 1340)
  assert.equal(summary.totalQuantity, 2)
  assert.equal(summary.uniqueTickets, 2)
  assert.equal(summary.uniqueParts, 2)

  const byCat = computeExpenditureBreakdown(enriched, 'category')
  assert.equal(byCat.total, 1340)
  assert.equal(byCat.rows[0].label, 'RO Services')
  assert.equal(byCat.rows[0].amount, 890)
  assert.equal(byCat.rows[0].pct, 66.4)
  assert.equal(byCat.rows[1].label, 'AC Services')
  assert.equal(byCat.rows[1].amount, 450)
  assert.equal(byCat.rows[1].pct, 33.6)

  // Recording additional compatible usage preserves historical cost & reconciles invoice once
  const next = platformReducer(state, {
    type: 'ADD_PARTS_USAGE',
    payload: { oemId: 'oem-301', jobId: 'job-405', partId: 'part-602', quantity: 1, unitCost: 620 },
  })
  const inv405 = next.invoices.find((i) => i.jobId === 'job-405')
  assert.equal(inv405.partsCost, 1070) // 450 + 620
  assert.equal(inv405.total, 299 + 1070)

  // Catalogue scoping respects OEM isolation
  const catalogue = enrichPartsCatalogue({ parts: oemParts, products: oemProducts })
  assert.ok(catalogue.every((p) => prodIds.has(p.productId)))
})
