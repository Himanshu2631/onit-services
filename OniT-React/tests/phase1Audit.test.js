import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { cleanMobile, formatIndianMobile, validateIndianMobile } from '../src/utils/auth.js'
import {
  filterSupportedServiceIds,
  getServiceById,
  isSupportedServiceId,
  serviceCatalog,
} from '../src/data/catalog.js'
import { checkProviderEligibility, searchPublicTechnicians } from '../src/utils/dispatch.js'
import { getProviderSkillNames, getProviderSpecialisation } from '../src/utils/providerProfile.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

const REF_NOW = new Date('2026-12-23T10:00:00+05:30').getTime()

test('Indian mobile normalisation prevents duplicated +91 truncation and preserves legitimate 91-prefix numbers', () => {
  assert.equal(cleanMobile('+91 9810010011'), '9810010011')
  assert.equal(cleanMobile('+919810010011'), '9810010011')
  assert.equal(cleanMobile('919810010011'), '9810010011')
  assert.equal(cleanMobile('00919810010011'), '9810010011')
  assert.equal(cleanMobile('09810010011'), '9810010011')
  // Legitimate 10-digit Indian mobile starting with 91 MUST stay intact
  assert.equal(cleanMobile('9123456789'), '9123456789')
  assert.equal(cleanMobile('+91 9123456789'), '9123456789')

  assert.equal(formatIndianMobile('+91 9810010011'), '+91 9810010011')
  assert.equal(formatIndianMobile('9810010011'), '+91 9810010011')
  assert.equal(formatIndianMobile('9123456789'), '+91 9123456789')
  assert.equal(validateIndianMobile('+91 9810010011'), '')
  assert.equal(validateIndianMobile('9123456789'), '')
})

test('Tarun Saini is ineligible for AC Services and CREATE_BOOKING never assigns an ineligible technician', () => {
  const state = buildInitialPlatformState()
  const tarun = state.serviceProviders.find((p) => p.name === 'Tarun Saini')
  assert.ok(tarun, 'Tarun Saini exists in seeded providers')

  const check = checkProviderEligibility(
    tarun,
    { serviceId: 'ac-services', pincode: '201014', areaIndex: 0, rejectedByProviderIds: [] },
    state.jobs,
  )
  assert.equal(check.eligible, false)
  assert.ok(check.reasons.includes('Missing required service skill'))

  const next = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: 'cust-101',
      serviceId: 'ac-services',
      taskIndex: 0,
      taskLabel: 'Cooling check',
      areaIndex: 0,
      pincode: '201014',
      siteLabel: 'Sample Address',
      customerName: 'Priya Nair',
      customerPhone: formatIndianMobile('+91 9810010011'),
      scheduledDate: '23 Dec 2026',
      scheduledSlot: '4 pm – 6 pm',
      amount: 299,
      advance: 99,
      preferredProviderId: tarun.id,
      autoAssign: false,
      submissionKey: 'phase1-test-tarun-ac',
    },
    now: REF_NOW,
  })
  const created = next.jobs.find((j) => j.submissionKey === 'phase1-test-tarun-ac')
  assert.ok(created)
  assert.equal(created.assignedProviderId, null)
  assert.equal(created.status, 'requested')
  assert.equal(created.customerPhone, '+91 9810010011')
})

test('Zero-eligible-technician booking creates an explicitly unassigned request', () => {
  const state = buildInitialPlatformState()
  const next = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: 'cust-101',
      serviceId: 'ac-services',
      taskIndex: 0,
      taskLabel: 'Cooling check',
      areaIndex: 0,
      pincode: '999999',
      siteLabel: 'Outside demo PIN',
      customerName: 'Priya Nair',
      customerPhone: '+91 9810010011',
      scheduledDate: '23 Dec 2026',
      scheduledSlot: '4 pm – 6 pm',
      amount: 299,
      advance: 99,
      preferredProviderId: null,
      autoAssign: false,
      submissionKey: 'phase1-test-zero-eligible',
    },
    now: REF_NOW,
  })
  const created = next.jobs.find((j) => j.submissionKey === 'phase1-test-zero-eligible')
  assert.ok(created)
  assert.equal(created.assignedProviderId, null)
  assert.equal(created.status, 'requested')
})

test('Cleaning (Legacy) is excluded from active catalog, public skills, and technician skill displays while preserving history lookup', () => {
  assert.equal(serviceCatalog.length, 9)
  assert.equal(serviceCatalog.some((s) => s.id === 'cleaning'), false)
  assert.equal(isSupportedServiceId('cleaning'), false)
  assert.deepEqual(filterSupportedServiceIds(['cleaning', 'ro-services', 'cctv']), [
    'ro-services',
    'cctv',
  ])

  // Simulate legacy localStorage provider record still holding 'cleaning'
  const legacyProvider = {
    id: 'prov-test',
    name: 'Legacy Demo Tech',
    skills: ['cleaning', 'pick-and-drop'],
    primarySkill: 'cleaning',
    pincodes: ['201014'],
    availability: 'available',
    sampleRating: 4.9,
  }
  const publicList = searchPublicTechnicians([legacyProvider], { pincode: '201014' })
  assert.deepEqual(publicList[0].skills, ['pick-and-drop'])
  assert.equal(
    getProviderSkillNames(legacyProvider).some((s) => s.name.includes('Legacy')),
    false,
  )
  assert.equal(getProviderSpecialisation(legacyProvider).includes('Legacy'), false)

  // Historical lookup still works so old records stay readable without resetting demo data
  assert.equal(getServiceById('cleaning')?.name, 'Cleaning (Legacy)')

  // Seeded providers no longer carry 'cleaning' in active skills
  const state = buildInitialPlatformState()
  for (const pro of state.serviceProviders) {
    assert.equal(pro.skills.includes('cleaning'), false, `${pro.name} still has legacy cleaning`)
  }
})

test('Vlogs page does not expose internal file paths to users', () => {
  const vlogsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/homepage/VlogsSection.jsx'),
    'utf8',
  )
  assert.equal(vlogsSrc.includes('src/data/company.js'), false)
})
