import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildOemCoverageMatrix,
  enrichOemCoverageLocations,
  getEligibleOemTechnicians,
  getOemCoverageModels,
  resolveOemCoverageLookup,
} from '../src/utils/oemCoverage.js'
import { buildInitialPlatformState } from '../src/utils/workflow.js'

test('OEM coverage lookup handles active, pending, invalid, unknown and unsupported products', () => {
  const state = buildInitialPlatformState()
  const oem = state.oemCompanies.find((o) => o.id === 'oem-301')
  const products = state.products.filter((p) => p.oemId === 'oem-301')

  // Invalid PIN
  const invalid = resolveOemCoverageLookup({
    query: '2010',
    oemCategories: oem.categories,
    products,
    pincodeCoverage: state.pincodeCoverage,
    providers: state.serviceProviders,
  })
  assert.equal(invalid.status, 'invalid_pin')
  assert.match(invalid.error, /6-digit/)

  // Unknown PIN
  const unknown = resolveOemCoverageLookup({
    query: '999999',
    oemCategories: oem.categories,
    products,
    pincodeCoverage: state.pincodeCoverage,
    providers: state.serviceProviders,
  })
  assert.equal(unknown.status, 'unsupported_pin')

  // Pending coverage area
  const pendingPin = state.pincodeCoverage.find((e) => !e.active)?.pincode
  const pending = resolveOemCoverageLookup({
    query: pendingPin,
    oemCategories: oem.categories,
    products,
    pincodeCoverage: state.pincodeCoverage,
    providers: state.serviceProviders,
  })
  assert.equal(pending.status, 'pending')

  // Active area supported for oem-301
  const active = resolveOemCoverageLookup({
    query: '201014',
    oemCategories: oem.categories,
    products,
    pincodeCoverage: state.pincodeCoverage,
    providers: state.serviceProviders,
  })
  assert.equal(active.status, 'active')
  assert.equal(active.entry.areaName, 'Indirapuram')
  assert.ok(active.uniqueEligibleCount >= 1)
})

test('Unique eligible technicians are never double-counted across multiple OEM categories and strip PII', () => {
  const state = buildInitialPlatformState()
  const oem = state.oemCompanies.find((o) => o.id === 'oem-301')
  const uniquePros = getEligibleOemTechnicians({
    providers: state.serviceProviders,
    pincode: '201014',
    categoryIds: oem.categories,
  })

  // Ensure unique IDs
  const ids = new Set(uniquePros.map((p) => p.id))
  assert.equal(ids.size, uniquePros.length)

  // Ensure phone/email stripped
  for (const pro of uniquePros) {
    assert.equal(pro.phone, undefined)
    assert.equal(pro.email, undefined)
  }

  // Unique count must be <= sum of individual category counts
  const sumCatCounts = oem.categories.reduce(
    (s, cid) =>
      s +
      getEligibleOemTechnicians({
        providers: state.serviceProviders,
        pincode: '201014',
        categoryIds: [cid],
      }).length,
    0,
  )
  assert.ok(uniquePros.length <= sumCatCounts)
})

test('Dependent models and coverage matrix reflect authenticated OEM categories accurately', () => {
  const state = buildInitialPlatformState()
  const oem1 = state.oemCompanies.find((o) => o.id === 'oem-301')
  const oem2 = state.oemCompanies.find((o) => o.id === 'oem-302')
  const oem1Products = state.products.filter((p) => p.oemId === 'oem-301')

  const acModels = getOemCoverageModels(oem1Products, 'ac-services')
  assert.equal(acModels.length, 1)
  assert.equal(acModels[0].sku, 'BL-AC15-INV')

  const matrix1 = buildOemCoverageMatrix({
    pincodeCoverage: state.pincodeCoverage,
    oemCategories: oem1.categories,
    providers: state.serviceProviders,
    statusTab: 'all',
  })
  const matrix2 = buildOemCoverageMatrix({
    pincodeCoverage: state.pincodeCoverage,
    oemCategories: oem2.categories,
    providers: state.serviceProviders,
    statusTab: 'all',
  })

  assert.equal(matrix1.columns.length, oem1.categories.length)
  assert.equal(matrix2.columns.length, oem2.categories.length)
  assert.equal(matrix1.rows.length, state.pincodeCoverage.length)

  // Pending rows report pending status across all categories and null eligible count
  const pendingRows = matrix1.rows.filter((r) => !r.active)
  for (const row of pendingRows) {
    assert.equal(row.uniqueEligibleCount, null)
    assert.ok(row.categoryCells.every((c) => c.status === 'pending'))
  }
})

test('enrichOemCoverageLocations maps verified Delhi NCR coordinates and scopes strictly to OEM categories', () => {
  const state = buildInitialPlatformState()
  const oem = state.oemCompanies.find((o) => o.id === 'oem-301')
  const products = state.products.filter((p) => p.oemId === 'oem-301')

  const enriched = enrichOemCoverageLocations({
    pincodeCoverage: state.pincodeCoverage,
    oemCategories: oem.categories,
    products,
    providers: state.serviceProviders,
  })

  assert.equal(enriched.length, 5)
  assert.ok(enriched.every((l) => l.hasCoordinates))

  const indirapuram = enriched.find((l) => l.pincode === '201014')
  assert.equal(indirapuram.active, true)
  assert.equal(indirapuram.supportedCategoryCount, oem.categories.length)
  assert.deepEqual(indirapuram.supportedCategories, oem.categories)
  assert.ok(indirapuram.eligibleCount > 0)

  const pending = enriched.find((l) => !l.active)
  assert.equal(pending.eligibleCount, null)
  assert.equal(pending.supportedCategoryCount, 0)
  assert.deepEqual(pending.supportedCategories, [])
})
