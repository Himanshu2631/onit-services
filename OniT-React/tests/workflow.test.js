import { test } from 'node:test'
import assert from 'node:assert/strict'
import { serviceCatalog } from '../src/data/catalog.js'
import { classifyService } from '../src/utils/classifier.js'
import { checkProviderEligibility, searchPublicTechnicians } from '../src/utils/dispatch.js'
import {
  buildInitialPlatformState,
  canTransition,
  platformReducer,
  selectEarningsForSession,
  selectJobsForSession,
  selectRoleMetrics,
} from '../src/utils/workflow.js'
import {
  LEGACY_STORAGE_KEY,
  PLATFORM_STORAGE_KEY,
  loadPlatformState,
  migrateLegacyV1ToV2,
} from '../src/utils/migration.js'

test('Service catalog exposes all 9 required OniT categories with stable unique IDs', () => {
  const names = serviceCatalog.map((s) => s.name)
  assert.deepEqual(names, [
    'Electrician',
    'Plumber',
    'Carpenter',
    'RO Services',
    'Kitchen Appliances',
    'AC Services',
    'CCTV',
    'Digital Lock',
    'Pick & Drop',
  ])
  const ids = new Set(serviceCatalog.map((s) => s.id))
  assert.equal(ids.size, 9)
})

test('classifyService matches newly added catalog categories without breaking legacy classify', () => {
  assert.equal(classifyService('RO filter leaking').serviceId, 'ro-services')
  assert.equal(classifyService('CCTV dome camera installation').serviceId, 'cctv')
  assert.equal(classifyService('smart digital lock keypad not working').serviceId, 'digital-lock')
  assert.equal(classifyService('appliance pick and drop service').serviceId, 'pick-and-drop')
  assert.equal(classifyService('AC phir se kharab ho gaya').serviceId, 'ac-services')
  assert.equal(classifyService('AC phir se kharab ho gaya').repeat, true)
})

test('Role-based record filtering restricts visible jobs strictly to the signed-in demo user', () => {
  const state = buildInitialPlatformState()
  const cust1 = { role: 'customer', userId: 'cust-101', name: 'Priya Nair' }
  const cust2 = { role: 'customer', userId: 'cust-102', name: 'Rohan Deshmukh' }
  const client1 = { role: 'client', userId: 'client-201', name: 'Northgate Workspace Pvt. Ltd.' }
  const oem1 = { role: 'oem', userId: 'oem-301', name: 'Breezeline Appliances' }
  const prov1 = { role: 'provider', userId: 'prov-401', name: 'Arjun Mehta' }

  assert.ok(selectJobsForSession(state, cust1).every((j) => j.ownerId === 'cust-101'))
  assert.ok(selectJobsForSession(state, cust2).every((j) => j.ownerId === 'cust-102'))
  assert.ok(selectJobsForSession(state, client1).every((j) => j.ownerId === 'client-201'))
  assert.ok(selectJobsForSession(state, oem1).every((j) => j.ownerId === 'oem-301'))
  assert.ok(selectJobsForSession(state, prov1).every((j) => j.assignedProviderId === 'prov-401'))
  assert.deepEqual(selectJobsForSession(state, null), [])
})

test('Shared booking state synchronizes across Customer, Client, OEM and Provider dashboards', () => {
  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: 'cust-101',
      serviceId: 'ro-services',
      taskIndex: 0,
      areaIndex: 0,
      pincode: '201014',
      description: 'Annual RO filter service',
    },
    now: 1000,
  })
  const createdJob = state.jobs[0]
  assert.equal(createdJob.source, 'customer')
  assert.equal(createdJob.status, 'requested')

  // Assign eligible RO provider Arjun Mehta (prov-401)
  state = platformReducer(state, {
    type: 'ASSIGN_TECHNICIAN',
    payload: { jobId: createdJob.id, providerId: 'prov-401' },
    now: 2000,
  })
  const provSession = { role: 'provider', userId: 'prov-401', name: 'Arjun Mehta' }
  const custSession = { role: 'customer', userId: 'cust-101', name: 'Priya Nair' }
  assert.equal(
    selectJobsForSession(state, provSession).find((j) => j.id === createdJob.id)?.status,
    'assigned',
  )
  assert.equal(
    selectJobsForSession(state, custSession).find((j) => j.id === createdJob.id)?.status,
    'assigned',
  )

  // Accept -> Start -> Complete
  state = platformReducer(state, {
    type: 'ACCEPT_JOB',
    payload: { jobId: createdJob.id, providerId: 'prov-401' },
    now: 3000,
  })
  state = platformReducer(state, {
    type: 'START_JOB',
    payload: { jobId: createdJob.id, providerId: 'prov-401' },
    now: 4000,
  })
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: { jobId: createdJob.id, providerId: 'prov-401' },
    now: 5000,
  })

  assert.equal(
    selectJobsForSession(state, custSession).find((j) => j.id === createdJob.id)?.status,
    'completed',
  )
  assert.ok(state.invoices.some((inv) => inv.jobId === createdJob.id))
  assert.ok(state.warranties.some((w) => w.jobId === createdJob.id))
  assert.equal(state.earnings.filter((e) => e.jobId === createdJob.id).length, 1)
})

test('Technician eligibility enforces skills, availability, location and rejection history', () => {
  const state = buildInitialPlatformState()
  const roJob = {
    id: 'job-test-ro',
    serviceId: 'ro-services',
    pincode: '201014',
    areaIndex: 0,
    rejectedByProviderIds: [],
  }
  const arjun = state.serviceProviders.find((p) => p.id === 'prov-401') // has ro-services, available
  const ritu = state.serviceProviders.find((p) => p.id === 'prov-406') // lacks ro-services
  const pooja = state.serviceProviders.find((p) => p.id === 'prov-407') // offline

  assert.equal(checkProviderEligibility(arjun, roJob, state.jobs).eligible, true)
  assert.equal(checkProviderEligibility(ritu, roJob, state.jobs).eligible, false)
  assert.equal(checkProviderEligibility(pooja, roJob, state.jobs).eligible, false)
  assert.equal(
    checkProviderEligibility(arjun, { ...roJob, rejectedByProviderIds: ['prov-401'] }, state.jobs)
      .eligible,
    false,
  )
})

test('Duplicate job completion is prevented and cannot create duplicate earnings', () => {
  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: { jobId: 'job-401', providerId: 'prov-401' },
    now: 10000,
  })
  const countAfterFirst = state.earnings.filter((e) => e.jobId === 'job-401').length
  const totalAfterFirst = selectEarningsForSession(state, {
    role: 'provider',
    userId: 'prov-401',
  }).reduce((sum, e) => sum + e.payoutAmount, 0)

  // Replay completion again
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: { jobId: 'job-401', providerId: 'prov-401' },
    now: 20000,
  })
  const countAfterSecond = state.earnings.filter((e) => e.jobId === 'job-401').length
  const totalAfterSecond = selectEarningsForSession(state, {
    role: 'provider',
    userId: 'prov-401',
  }).reduce((sum, e) => sum + e.payoutAmount, 0)

  assert.equal(countAfterFirst, 1)
  assert.equal(countAfterSecond, 1)
  assert.equal(totalAfterSecond, totalAfterFirst)
  assert.equal(state.lastError, 'Job is already completed.')
})

test('Earnings calculation and payout settlement derive live metrics accurately', () => {
  let state = buildInitialPlatformState()
  const provSession = { role: 'provider', userId: 'prov-405', name: 'Ajay Verma' }
  const before = selectRoleMetrics(state, provSession)
  const expectedTotal = state.earnings
    .filter((e) => e.providerId === 'prov-405')
    .reduce((sum, e) => sum + e.payoutAmount, 0)
  assert.equal(before.totalEarnings, expectedTotal)
  assert.equal(before.pendingEarnings, 174)
  assert.equal(before.settledEarnings, expectedTotal - 174)

  state = platformReducer(state, {
    type: 'UPDATE_EARNINGS',
    payload: { earningId: 'earn-1102', status: 'settled' },
    now: 5000,
  })
  const after = selectRoleMetrics(state, provSession)
  assert.equal(after.totalEarnings, expectedTotal)
  assert.equal(after.pendingEarnings, 0)
  assert.equal(after.settledEarnings, expectedTotal)
})

test('Existing v1 localStorage data migrates safely into v2 state without losing records or reviews', () => {
  const v1 = {
    area: 1,
    records: [
      { id: 205, i: 0, task: 1, area: 1, type: 0, done: false, cancel: false, tech: '', q: 'AC clean' },
    ],
    reviews: { 204: { stars: 5, comment: 'Great AC repair!' } },
  }
  const migrated = migrateLegacyV1ToV2(v1)
  assert.equal(migrated.migratedFromV1, true)
  assert.equal(migrated.recovered, false)
  assert.equal(migrated.state.area, 1)
  assert.equal(migrated.state.legacyRecords.length, 1)
  assert.equal(migrated.state.legacyRecords[0].serviceId, 'ac-services')
  assert.deepEqual(migrated.state.legacyReviews['204'], { stars: 5, comment: 'Great AC repair!' })

  const mockStorage = {
    getItem: (k) => (k === LEGACY_STORAGE_KEY ? JSON.stringify(v1) : null),
  }
  const loaded = loadPlatformState(mockStorage)
  assert.equal(loaded.migratedFromV1, true)
  assert.equal(loaded.volatile, false)
  assert.equal(loaded.state.legacyRecords[0].id, 205)
})

test('Every service category defines formFields and availablePincodes including Indirapuram 201014', () => {
  for (const svc of serviceCatalog) {
    assert.ok(Array.isArray(svc.formFields) && svc.formFields.length > 0, svc.id + ' formFields')
    assert.ok(svc.availablePincodes?.includes('201014'), svc.id + ' includes 201014')
  }
})

test('searchPublicTechnicians filters accurately and strips personal contact details', () => {
  const state = buildInitialPlatformState()
  const results = searchPublicTechnicians(state.serviceProviders, {
    serviceId: 'ro-services',
    availability: 'available',
    pincode: '201014',
  })
  assert.ok(results.length >= 1)
  for (const tech of results) {
    assert.equal('phone' in tech, false)
    assert.equal('email' in tech, false)
    assert.equal(tech.availability, 'available')
    assert.ok(tech.skills.includes('ro-services'))
    assert.ok(tech.pincodes.includes('201014'))
  }
})

test('Invalid job status transitions are blocked cleanly by ALLOWED_TRANSITIONS', () => {
  assert.equal(canTransition('requested', 'completed'), false)
  assert.equal(canTransition('requested', 'in_progress'), false)
  assert.equal(canTransition('cancelled', 'assigned'), false)
  assert.equal(canTransition('completed', 'cancelled'), false)

  let state = buildInitialPlatformState()
  // job-402 is currently 'requested' — attempting to complete directly must fail
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: { jobId: 'job-402', providerId: 'prov-403' },
    now: 5000,
  })
  assert.equal(state.jobs.find((j) => j.id === 'job-402')?.status, 'requested')
  assert.ok(state.lastError)

  // Cancelling an already completed job (job-204) must fail
  state = platformReducer(state, {
    type: 'CANCEL_BOOKING',
    payload: { jobId: 'job-204' },
    now: 6000,
  })
  assert.equal(state.jobs.find((j) => j.id === 'job-204')?.status, 'completed')
})

test('v2 state persists session, bookings and earnings across reload round-trip', () => {
  let state = buildInitialPlatformState()
  state = platformReducer(state, { type: 'DEMO_LOGIN', role: 'client' })
  state = platformReducer(state, {
    type: 'CREATE_SERVICE_TICKET',
    payload: { source: 'client', serviceId: 'cctv', taskIndex: 1, description: 'New camera' },
    now: 9000,
  })
  const serialized = JSON.stringify(state)
  const loaded = loadPlatformState({
    getItem: (k) => (k === PLATFORM_STORAGE_KEY ? serialized : null),
  })
  assert.equal(loaded.migratedFromV1, false)
  assert.equal(loaded.recovered, false)
  assert.equal(loaded.state.session?.role, 'client')
  assert.equal(loaded.state.jobs.length, state.jobs.length)
  assert.equal(loaded.state.earnings.length, state.earnings.length)
})

test('location defaults to unselected, persists explicit choices, clears cleanly, and migrates seeded v2 defaults', () => {
  // First-time visit: no automatic PIN / Indirapuram selection
  let state = buildInitialPlatformState()
  assert.equal(state.area, null)
  assert.equal(state.locationSelected, false)

  // Explicit selection of Indirapuram (0) IS persisted across reloads
  state = platformReducer(state, { type: 'SET_AREA', area: 0 })
  assert.equal(state.area, 0)
  assert.equal(state.locationSelected, true)
  const reloadedSelected = loadPlatformState({
    getItem: (k) => (k === PLATFORM_STORAGE_KEY ? JSON.stringify(state) : null),
  })
  assert.equal(reloadedSelected.state.area, 0)
  assert.equal(reloadedSelected.state.locationSelected, true)

  // Clearing location resets and stays cleared after reload
  state = platformReducer(state, { type: 'SET_AREA', area: null })
  assert.equal(state.area, null)
  assert.equal(state.locationSelected, false)
  const reloadedCleared = loadPlatformState({
    getItem: (k) => (k === PLATFORM_STORAGE_KEY ? JSON.stringify(state) : null),
  })
  assert.equal(reloadedCleared.state.area, null)
  assert.equal(reloadedCleared.state.locationSelected, false)

  // Legacy v2 blob with auto-seeded area: 0 and no locationSelected flag resets to unselected
  const legacySeeded = loadPlatformState({
    getItem: (k) => (k === PLATFORM_STORAGE_KEY ? JSON.stringify({ area: 0, jobs: [] }) : null),
  })
  assert.equal(legacySeeded.state.area, null)
  assert.equal(legacySeeded.state.locationSelected, false)

  // Legacy v2 blob where user explicitly switched away from default 0 (e.g. Noida 62) stays selected
  const legacyExplicit = loadPlatformState({
    getItem: (k) => (k === PLATFORM_STORAGE_KEY ? JSON.stringify({ area: 1, jobs: [] }) : null),
  })
  assert.equal(legacyExplicit.state.area, 1)
  assert.equal(legacyExplicit.state.locationSelected, true)

  // Supported coverage database still includes Indirapuram 201014 for manual selection
  assert.equal(
    state.pincodeCoverage.some((p) => p.pincode === '201014' && p.active),
    true,
  )
})
