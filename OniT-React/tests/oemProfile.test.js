import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildOemCategoryRows,
  computeOemProfileGlance,
  createOemProfileDraft,
  deriveOemLocationLabel,
  getCompanyInitials,
  getPersonInitials,
  isOemProfileDirty,
  normalizeOemProfilePayload,
  validateOemProfile,
} from '../src/utils/oemProfile.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('OEM profile reuses initials helpers and derives city/PIN cleanly', () => {
  assert.equal(getCompanyInitials('Breezeline Appliances'), 'BA')
  assert.equal(getPersonInitials('Karan Malhotra'), 'KM')
  assert.equal(
    deriveOemLocationLabel({ address: 'Plot 22, Sample Industrial Estate, Noida 201309' }),
    'Noida · 201309',
  )
  assert.equal(deriveOemLocationLabel({ address: '' }), '')
})

test('buildOemCategoryRows and computeOemProfileGlance separate categories, models, tickets, warranty, and areas', () => {
  const state = buildInitialPlatformState()
  const oem = state.oemCompanies.find((o) => o.id === 'oem-301')
  const products = state.products.filter((p) => p.oemId === 'oem-301')
  const jobs = state.jobs.filter((j) => j.ownerRole === 'oem' && j.ownerId === 'oem-301')

  const catRows = buildOemCategoryRows(oem, products)
  assert.equal(catRows.length, 3)
  assert.equal(catRows.find((r) => r.serviceId === 'ac-services')?.modelCount, 1)

  const allGlance = computeOemProfileGlance({
    oem,
    products,
    jobs,
    pincodeCoverage: state.pincodeCoverage,
    selectedCategory: 'all',
  })
  assert.equal(allGlance.productModels, products.filter((p) => !p.archived).length)
  assert.equal(allGlance.coveredAreas, 3)
  assert.equal(allGlance.isCategoryScoped, false)
  assert.ok(allGlance.inWarrantyTickets > 0)

  const acGlance = computeOemProfileGlance({
    oem,
    products,
    jobs,
    pincodeCoverage: state.pincodeCoverage,
    selectedCategory: 'ac-services',
  })
  assert.equal(acGlance.isCategoryScoped, true)
  assert.equal(acGlance.scopeLabel, 'AC Services')
  assert.equal(acGlance.productModels, 1)
  assert.ok(acGlance.activeTickets <= allGlance.activeTickets)
})

test('OEM draft dirty detection, validation, and UPDATE_OEM_PROFILE persistence work accurately', () => {
  let state = buildInitialPlatformState()
  const oem = state.oemCompanies.find((o) => o.id === 'oem-301')
  const saved = createOemProfileDraft(oem)
  assert.equal(isOemProfileDirty(saved, saved), false)
  assert.equal(isOemProfileDirty({ ...saved, companyName: 'Breezeline Home' }, saved), true)
  assert.deepEqual(validateOemProfile(saved), {})

  const errs = validateOemProfile({
    companyName: 'A',
    contactName: '',
    email: 'bad',
    phone: '123',
    address: 'x',
  })
  assert.ok(errs.companyName && errs.contactName && errs.email && errs.phone && errs.address)

  const payload = normalizeOemProfilePayload('oem-301', {
    ...saved,
    companyName: '  Breezeline Home Systems  ',
  })
  state = platformReducer(state, { type: 'UPDATE_OEM_PROFILE', payload })
  const updated = state.oemCompanies.find((o) => o.id === 'oem-301')
  assert.equal(updated.companyName, 'Breezeline Home Systems')
  // Does not alter unrelated OEM
  assert.equal(state.oemCompanies.find((o) => o.id === 'oem-302')?.companyName, 'VoltCore Home Tech')
})
