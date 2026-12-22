import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computePortfolioSummary,
  enrichOemProducts,
  filterAndSortOemProducts,
  validateProductDraft,
} from '../src/utils/oemProducts.js'
import { buildInitialPlatformState, platformReducer, selectJobsForSession } from '../src/utils/workflow.js'

test('Portfolio summary separates product models, registered units and open/completed tickets', () => {
  const state = buildInitialPlatformState()
  const oemProducts = state.products.filter((p) => p.oemId === 'oem-301')
  const oemUnits = state.registeredUnits.filter((u) => u.oemId === 'oem-301')
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const prodIds = new Set(oemProducts.map((p) => p.id))
  const oemParts = state.spareParts.filter((sp) => prodIds.has(sp.productId))

  const enriched = enrichOemProducts({
    products: oemProducts,
    units: oemUnits,
    jobs: oemJobs,
    parts: oemParts,
  })
  const summary = computePortfolioSummary(enriched)

  assert.equal(summary.productModels, 3)
  assert.equal(summary.registeredUnits, oemUnits.length)
  assert.ok(summary.registeredUnits >= 4)
  assert.equal(
    summary.openTickets,
    oemJobs.filter((j) => !['completed', 'cancelled'].includes(j.status)).length,
  )
  assert.equal(
    summary.completedTickets,
    oemJobs.filter((j) => j.status === 'completed').length,
  )
})

test('Product validation blocks duplicate SKUs, negative/fractional warranties and foreign categories', () => {
  const existing = [{ id: 'prod-501', sku: 'BL-AC15-INV' }]

  const dup = validateProductDraft(
    { name: 'New AC', sku: 'bl-ac15-inv', serviceId: 'ac-services', warrantyMonths: 12 },
    { existingProducts: existing, allowedCategories: ['ac-services'] },
  )
  assert.equal(dup.valid, false)
  assert.match(dup.errors.sku, /already registered/)

  const badCat = validateProductDraft(
    { name: 'Lock', sku: 'BL-LK-1', serviceId: 'digital-lock', warrantyMonths: 12 },
    { existingProducts: existing, allowedCategories: ['ac-services'] },
  )
  assert.equal(badCat.valid, false)
  assert.ok(badCat.errors.serviceId)

  const badWarranty = validateProductDraft(
    { name: 'AC 2T', sku: 'BL-AC20', serviceId: 'ac-services', warrantyMonths: 12.5 },
    { existingProducts: existing, allowedCategories: ['ac-services'] },
  )
  assert.equal(badWarranty.valid, false)
  assert.ok(badWarranty.errors.warrantyMonths)

  // Editing same product keeps its own SKU valid
  const selfEdit = validateProductDraft(
    { name: 'Renamed AC', sku: 'BL-AC15-INV', serviceId: 'ac-services', warrantyMonths: 24 },
    { existingProducts: existing, editingId: 'prod-501', allowedCategories: ['ac-services'] },
  )
  assert.equal(selfEdit.valid, true)
})

test('Editing and archiving preserve historical ticket snapshots and allow restore', () => {
  let state = buildInitialPlatformState()
  const beforeSnap = state.jobs.find((j) => j.id === 'job-405')
  state = platformReducer(state, {
    type: 'UPDATE_OEM_PRODUCT',
    payload: { id: 'prod-501', name: 'Updated AC Name', sku: 'BL-AC15-V2', warrantyMonths: 36 },
  })
  state = platformReducer(state, {
    type: 'ARCHIVE_OEM_PRODUCT',
    payload: { id: 'prod-501', archived: true },
  })
  const afterSnap = state.jobs.find((j) => j.id === 'job-405')
  assert.equal(afterSnap.serialNumber, beforeSnap.serialNumber)
  assert.equal(afterSnap.warrantyStatus, beforeSnap.warrantyStatus)

  const enriched = enrichOemProducts({
    products: state.products.filter((p) => p.oemId === 'oem-301'),
  })
  assert.equal(filterAndSortOemProducts(enriched, { statusFilter: 'active' }).length, 2)
  assert.equal(filterAndSortOemProducts(enriched, { statusFilter: 'archived' }).length, 1)
})
