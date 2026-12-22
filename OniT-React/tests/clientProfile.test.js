import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildActiveSiteCountLabel,
  createProfileDraft,
  deriveProfilePincode,
  getBannerLocationLabel,
  getCompanyInitials,
  getPersonInitials,
  isProfileDirty,
  normalizeProfilePayload,
  resolveDefaultSite,
  validateClientProfile,
} from '../src/utils/clientProfile.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('getCompanyInitials strips legal suffixes and derives initials dynamically', () => {
  assert.equal(getCompanyInitials('Northgate Workspace Pvt. Ltd.'), 'NW')
  assert.equal(getCompanyInitials('Apex Services LLP'), 'AS')
  assert.equal(getCompanyInitials('Meridian'), 'ME')
  assert.equal(getCompanyInitials(''), 'CO')
})

test('getPersonInitials handles multi-word, single-word, and empty names', () => {
  assert.equal(getPersonInitials('Siddharth Rao'), 'SR')
  assert.equal(getPersonInitials('Kavita Devi Menon'), 'KM')
  assert.equal(getPersonInitials('Anand'), 'AN')
  assert.equal(getPersonInitials(''), 'PC')
})

test('resolveDefaultSite and location helpers derive accurate metadata', () => {
  const sites = [
    { id: 's1', name: 'HQ', city: 'Noida', pincode: '201309', isDefault: true, archived: false },
    { id: 's2', name: 'Hub', city: 'Ghaziabad', pincode: '201014', isDefault: false, archived: false },
  ]
  const client = {
    companyName: 'Northgate Workspace Pvt. Ltd.',
    defaultSiteId: 's2',
    registeredAddress: 'Tower A, Sector 62 Corporate Park, Noida 201309',
    pincode: '201309',
  }
  const def = resolveDefaultSite(client, sites)
  assert.equal(def?.id, 's2')
  assert.equal(deriveProfilePincode(client), '201309')
  assert.equal(deriveProfilePincode({ registeredAddress: 'Plot 5, Noida 201301' }), '201301')
  assert.equal(deriveProfilePincode({ registeredAddress: 'Plot 5, Noida' }), '')
  assert.equal(getBannerLocationLabel(client, def), 'Ghaziabad · 201014')
  assert.equal(getBannerLocationLabel(client, null), 'PIN 201309')
  assert.equal(buildActiveSiteCountLabel(0), 'No active business sites')
  assert.equal(buildActiveSiteCountLabel(1), '1 active business site')
  assert.equal(buildActiveSiteCountLabel(3), '3 active business sites')
})

test('draft dirty check, validation, and normalize payload enforce rules', () => {
  const sites = [{ id: 's1', name: 'HQ', pincode: '201309', isDefault: true }]
  const client = {
    id: 'client-201',
    companyName: 'Northgate Workspace Pvt. Ltd.',
    contactName: 'Siddharth Rao',
    email: 'facilities@northgate.demo.example',
    phone: '+91 98200 20011',
    registeredAddress: 'Tower A, Sector 62 Corporate Park, Noida 201309',
    defaultSiteId: 's1',
  }
  const saved = createProfileDraft(client, sites)
  assert.equal(isProfileDirty(saved, saved), false)
  assert.equal(isProfileDirty({ ...saved, companyName: '  Northgate Workspace Pvt. Ltd.  ' }, saved), false)
  assert.equal(isProfileDirty({ ...saved, companyName: 'Northgate Labs' }, saved), true)

  assert.deepEqual(validateClientProfile(saved, sites), {})

  const errs = validateClientProfile(
    {
      companyName: 'A',
      contactName: '',
      email: 'not-an-email',
      phone: '12345',
      registeredAddress: '12',
      defaultSiteId: '',
    },
    sites,
  )
  assert.ok(errs.companyName)
  assert.ok(errs.contactName)
  assert.ok(errs.email)
  assert.ok(errs.phone)
  assert.ok(errs.registeredAddress)
  assert.ok(errs.defaultSiteId)

  const payload = normalizeProfilePayload('client-201', {
    ...saved,
    companyName: '  Northgate Labs  ',
    contactName: '  Riya Kapoor  ',
  })
  assert.equal(payload.companyName, 'Northgate Labs')
  assert.equal(payload.contactName, 'Riya Kapoor')
})

test('UPDATE_CLIENT_PROFILE and SET_DEFAULT_CLIENT_SITE persist organisation edits without altering jobs', () => {
  let state = buildInitialPlatformState()
  const beforeJobs = state.jobs.length
  const client = state.corporateClients.find((c) => c.id === 'client-201')
  const altSite = state.clientSites.find((s) => s.clientId === 'client-201' && s.id !== client.defaultSiteId)

  state = platformReducer(state, {
    type: 'UPDATE_CLIENT_PROFILE',
    payload: {
      clientId: 'client-201',
      companyName: 'Northgate Tech Workspace',
      contactName: 'Meera Iyer',
      email: 'ops@northgate-tech.demo.example',
      phone: '+91 98200 20999',
      registeredAddress: 'Tower C, Sector 62, Noida 201309',
      defaultSiteId: altSite.id,
    },
  })
  state = platformReducer(state, {
    type: 'SET_DEFAULT_CLIENT_SITE',
    payload: { id: altSite.id, clientId: 'client-201' },
  })

  const updated = state.corporateClients.find((c) => c.id === 'client-201')
  assert.equal(updated.companyName, 'Northgate Tech Workspace')
  assert.equal(updated.contactName, 'Meera Iyer')
  assert.equal(updated.defaultSiteId, altSite.id)
  assert.equal(state.clientSites.find((s) => s.id === altSite.id)?.isDefault, true)
  assert.equal(state.jobs.length, beforeJobs)
})
