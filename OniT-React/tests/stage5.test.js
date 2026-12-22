import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCustomerDestination,
  DEMO_OTP,
  parseBookingContext,
  resolveRoleOrFallback,
  validateBusinessEmail,
  validateDemoPassword,
  validateIndianMobile,
  validateOtp,
} from '../src/utils/auth.js'
import { serviceCatalog } from '../src/data/catalog.js'
import { pincodeCoverage, serviceProviders } from '../src/data/mockData.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'
import { loadPlatformState, PLATFORM_STORAGE_KEY } from '../src/utils/migration.js'
import { ACTIVE_ROLES, ROLE_DEFINITIONS } from '../src/data/roles.js'

test('Role selection exposes 4 valid login routes and rejects invalid roles safely', () => {
  assert.deepEqual(ACTIVE_ROLES, ['customer', 'client', 'oem', 'provider'])
  for (const role of ACTIVE_ROLES) {
    assert.equal(resolveRoleOrFallback(role), role)
    assert.equal(ROLE_DEFINITIONS[role].loginPath, `/login/${role}`)
  }
  assert.equal(resolveRoleOrFallback('super_admin'), null)
  assert.equal(resolveRoleOrFallback('unknown-role'), null)
})

test('Indian mobile and simulated OTP validation enforce expected rules', () => {
  assert.equal(validateIndianMobile('9810010011'), '')
  assert.ok(validateIndianMobile('1234567890'))
  assert.ok(validateIndianMobile('98100'))
  assert.ok(validateIndianMobile(''))

  assert.equal(validateOtp(DEMO_OTP), '')
  assert.ok(validateOtp('000000'))
  assert.ok(validateOtp('123'))

  assert.equal(validateBusinessEmail('ops@demo.example'), '')
  assert.ok(validateBusinessEmail('not-an-email'))
  assert.equal(validateDemoPassword('Demo@1234'), '')
  assert.ok(validateDemoPassword('123'))
})

test('Demo login, session restoration, role switching and logout preserve shared business state', () => {
  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: { ownerId: 'cust-101', serviceId: 'ac-services', taskIndex: 0, description: 'Check AC' },
    now: 1000,
  })
  const createdJobId = state.jobs[0].id
  const jobCount = state.jobs.length

  // Demo login as customer -> persist -> restore
  state = platformReducer(state, { type: 'DEMO_LOGIN', role: 'customer' })
  assert.equal(state.session?.role, 'customer')
  const restored = loadPlatformState({
    getItem: (k) => (k === PLATFORM_STORAGE_KEY ? JSON.stringify(state) : null),
  })
  assert.equal(restored.state.session?.role, 'customer')
  assert.equal(restored.state.jobs.length, jobCount)

  // Role switching retains all shared state
  for (const nextRole of ['client', 'oem', 'provider', 'customer']) {
    state = platformReducer(state, { type: 'DEMO_LOGIN', role: nextRole })
    assert.equal(state.session?.role, nextRole)
    assert.equal(state.jobs.length, jobCount)
    assert.ok(state.jobs.some((j) => j.id === createdJobId))
  }

  // Logout clears active session without deleting shared bookings/data
  state = platformReducer(state, { type: 'DEMO_LOGOUT' })
  assert.equal(state.session, null)
  assert.equal(state.jobs.length, jobCount)
  assert.ok(state.jobs.some((j) => j.id === createdJobId))
})

test('Booking query parameters (service, pin, provider) are validated and preserved cleanly', () => {
  const valid = parseBookingContext(
    '?service=ac-services&pin=201014&provider=prov-401',
    serviceCatalog,
    pincodeCoverage,
    serviceProviders,
  )
  assert.equal(valid.hasContext, true)
  assert.equal(valid.service, 'ac-services')
  assert.equal(valid.pin, '201014')
  assert.equal(valid.provider, 'prov-401')
  assert.equal(
    buildCustomerDestination(valid),
    '/customer/bookings?service=ac-services&pin=201014&provider=prov-401',
  )

  // Invalid / unsupported values are stripped safely
  const invalid = parseBookingContext(
    '?service=fake&pin=999999&provider=prov-999',
    serviceCatalog,
    pincodeCoverage,
    serviceProviders,
  )
  assert.equal(invalid.hasContext, false)
  assert.equal(invalid.service, '')
  assert.equal(invalid.pin, '')
  assert.equal(invalid.provider, '')
  assert.equal(buildCustomerDestination(invalid), '/customer')
})
