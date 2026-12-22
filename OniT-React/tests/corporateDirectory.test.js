import { test } from 'node:test'
import assert from 'node:assert/strict'
import { serviceCatalog } from '../src/data/catalog.js'
import {
  checkPinServiceCoverage,
  computeCustomerJobStats,
  computeDirectorySummary,
  computeSiteJobStats,
  filterCustomers,
  filterSites,
  getDynamicCities,
  validateCustomerDraft,
  validateSiteDraft,
} from '../src/utils/corporateDirectory.js'
import { sanitizeV2State } from '../src/utils/migration.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectCustomersForClient,
} from '../src/utils/workflow.js'

test('directory summary counts active sites, archived sites, customers, and active requests accurately', () => {
  const sites = [
    { id: 's1', archived: false },
    { id: 's2', archived: false },
    { id: 's3', archived: true },
  ]
  const customers = [
    { id: 'c1', archived: false },
    { id: 'c2', archived: true },
  ]
  const jobs = [
    { id: 'j1', status: 'in_progress' },
    { id: 'j2', status: 'completed' },
    { id: 'j3', status: 'requested' },
  ]
  assert.deepEqual(computeDirectorySummary({ sites, customers, jobs }), {
    activeSites: 2,
    archivedSites: 1,
    activeCustomers: 1,
    activeRequests: 2,
  })
})

test('site & customer filtering, dynamic cities, and coverage checks work accurately', () => {
  const sites = [
    { id: 's1', name: 'Sector 62 HQ', city: 'Noida', pincode: '201309', address: 'Tower A', contactName: 'Siddharth Rao', isDefault: true, archived: false },
    { id: 's2', name: 'Indirapuram Hub', city: 'Ghaziabad', pincode: '201014', address: 'Wing B', contactName: 'Kavita Menon', isDefault: false, archived: false },
    { id: 's3', name: 'Old Annex', city: 'Noida', pincode: '201301', address: 'Plot 3', contactName: '', isDefault: false, archived: true },
  ]
  assert.deepEqual(getDynamicCities(sites), ['Ghaziabad', 'Noida'])
  assert.equal(filterSites(sites, { statusFilter: 'active' }).length, 2)
  assert.equal(filterSites(sites, { statusFilter: 'archived' }).length, 1)
  assert.equal(filterSites(sites, { statusFilter: 'active', cityFilter: 'Noida' }).length, 1)
  assert.deepEqual(filterSites(sites, { search: 'kavita' }).map((s) => s.id), ['s2'])

  const cov = [
    { pincode: '201014', active: true },
    { pincode: '201012', active: false },
  ]
  assert.equal(checkPinServiceCoverage({ pincode: '201014', pincodeCoverage: cov, serviceCatalog }).state, 'available')
  assert.equal(checkPinServiceCoverage({ pincode: '201012', pincodeCoverage: cov, serviceCatalog }).state, 'pending')
  assert.equal(checkPinServiceCoverage({ pincode: '999999', pincodeCoverage: cov, serviceCatalog }).state, 'unavailable')
  assert.equal(checkPinServiceCoverage({ pincode: '123', pincodeCoverage: cov, serviceCatalog }).state, 'invalid')

  const customers = [
    { id: 'c1', name: 'Riya Verma', phone: '+91 98111 00001', city: 'Noida', pincode: '201309', siteId: 's1', archived: false },
    { id: 'c2', name: 'Amit Shah', phone: '+91 98111 00002', city: 'Ghaziabad', pincode: '201014', siteId: 's2', archived: true },
  ]
  assert.deepEqual(filterCustomers(customers, { statusFilter: 'active', siteFilter: 's1' }).map((c) => c.id), ['c1'])
  assert.deepEqual(filterCustomers(customers, { statusFilter: 'archived' }).map((c) => c.id), ['c2'])
})

test('site and customer validation enforce required fields and duplicate-site prevention', () => {
  const existing = [{ id: 's1', name: 'Sector 62 HQ', archived: false }]
  const dupErr = validateSiteDraft(
    { name: 'sector 62 hq', city: 'Noida', pincode: '201309', address: 'Tower A, Noida' },
    existing,
  )
  assert.ok(dupErr.name)

  const okEdit = validateSiteDraft(
    { name: 'Sector 62 HQ', city: 'Noida', pincode: '201309', address: 'Tower A, Noida' },
    existing,
    's1',
  )
  assert.deepEqual(okEdit, {})

  const badCust = validateCustomerDraft({
    name: 'A',
    phone: '123',
    email: 'invalid',
    city: '',
    pincode: '12',
    address: 'abc',
  })
  assert.ok(badCust.name && badCust.phone && badCust.email && badCust.city && badCust.pincode && badCust.address)
})

test('clientCustomers reducer actions persist independently, isolate corporate accounts, and link to jobs cleanly', () => {
  let state = buildInitialPlatformState()
  const beforeJobs = state.jobs.length

  state = platformReducer(state, {
    type: 'ADD_CLIENT_CUSTOMER',
    payload: {
      clientId: 'client-201',
      name: 'Neha Kapoor',
      phone: '+91 98100 55511',
      email: 'neha@example.com',
      city: 'Noida',
      pincode: '201309',
      address: 'B-12, Sector 62, Noida',
      siteId: 'site-201-a',
    },
    now: 1000,
  })
  const added = selectCustomersForClient(state, 'client-201')[0]
  assert.ok(added?.id)
  assert.equal(selectCustomersForClient(state, 'client-999').length, 0)

  state = platformReducer(state, {
    type: 'CREATE_CLIENT_TICKET',
    payload: {
      ownerId: 'client-201',
      siteId: 'site-201-a',
      siteLabel: 'Sector 62 HQ — Floor 3',
      serviceId: 'ac-services',
      taskLabel: 'Cooling check',
      pincode: '201309',
      customerId: added.id,
      customerName: added.name,
      customerPhone: added.phone,
    },
    now: 2000,
  })
  assert.equal(state.jobs.length, beforeJobs + 1)
  assert.equal(computeCustomerJobStats(added, state.jobs).total, 1)

  // Editing and archiving customer must NOT alter historical booking snapshot
  state = platformReducer(state, {
    type: 'UPDATE_CLIENT_CUSTOMER',
    payload: {
      id: added.id,
      clientId: 'client-201',
      name: 'Neha K. Updated',
      city: 'Noida',
      pincode: '201309',
      address: 'B-99, Sector 62, Noida',
    },
    now: 3000,
  })
  state = platformReducer(state, {
    type: 'ARCHIVE_CLIENT_CUSTOMER',
    payload: { id: added.id, clientId: 'client-201', archived: true },
    now: 4000,
  })
  const jobSnapshot = state.jobs.find((j) => j.customerId === added.id)
  assert.equal(jobSnapshot?.customerName, 'Neha Kapoor') // snapshot preserved!
  assert.equal(selectCustomersForClient(state, 'client-201')[0].archived, true)

  // Site stats link accurately
  const siteStats = computeSiteJobStats({ id: 'site-201-a', name: 'Sector 62 HQ — Floor 3' }, state.jobs)
  assert.ok(siteStats.total >= 1)

  // Backward-compatible migration when pre-existing localStorage lacks clientCustomers
  const migrated = sanitizeV2State({ version: 2, jobs: state.jobs.slice(0, 2) })
  assert.ok(Array.isArray(migrated.state.clientCustomers))
})
