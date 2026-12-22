import test from 'node:test'
import assert from 'node:assert/strict'
import { serviceCatalog } from '../src/data/catalog.js'
import {
  SERVICE_FILTERS,
  formatTaskExamples,
  getEligibleProviders,
  getSearchSuggestions,
  getServiceFilterMatches,
  getServiceGroup,
  getStartingPrice,
} from '../src/utils/servicesPage.js'

test('all 9 service categories map cleanly to expected filter groups', () => {
  assert.equal(serviceCatalog.length, 9)
  assert.deepEqual(
    SERVICE_FILTERS.map((f) => f.label),
    ['All Services', 'Repairs', 'Appliances', 'Security', 'Pick & Drop'],
  )

  assert.equal(getServiceGroup('electrician'), 'repairs')
  assert.equal(getServiceGroup('plumber'), 'repairs')
  assert.equal(getServiceGroup('carpenter'), 'repairs')
  assert.equal(getServiceGroup('ro-services'), 'appliances')
  assert.equal(getServiceGroup('kitchen-appliances'), 'appliances')
  assert.equal(getServiceGroup('ac-services'), 'appliances')
  assert.equal(getServiceGroup('cctv'), 'security')
  assert.equal(getServiceGroup('digital-lock'), 'security')
  assert.equal(getServiceGroup('pick-and-drop'), 'pick-drop')
})

test('getServiceFilterMatches combines category filter and English/Hinglish search accurately', () => {
  const repairs = getServiceFilterMatches(serviceCatalog, { group: 'repairs' })
  assert.equal(repairs.length, 3)

  const appliances = getServiceFilterMatches(serviceCatalog, { group: 'appliances' })
  assert.equal(appliances.length, 3)

  const security = getServiceFilterMatches(serviceCatalog, { group: 'security' })
  assert.equal(security.length, 2)

  const pickDrop = getServiceFilterMatches(serviceCatalog, { group: 'pick-drop' })
  assert.equal(pickDrop.length, 1)

  const hinglishAc = getServiceFilterMatches(serviceCatalog, { query: 'AC cooling nahi kar raha' })
  assert.ok(hinglishAc.some((s) => s.id === 'ac-services'))

  const restricted = getServiceFilterMatches(serviceCatalog, { group: 'security', query: 'AC' })
  assert.equal(restricted.length, 0)
})

test('getSearchSuggestions caps at 5 task-level matches for AC, tap leaking and Hinglish queries', () => {
  const acSug = getSearchSuggestions(serviceCatalog, 'AC cooling nahi kar raha')
  assert.ok(acSug.length >= 1 && acSug.length <= 5)
  assert.equal(acSug[0].serviceId, 'ac-services')
  assert.equal(acSug[0].kind, 'smart')
  assert.equal(typeof acSug[0].price, 'number')

  const acShort = getSearchSuggestions(serviceCatalog, 'AC')
  assert.ok(acShort.length <= 5)
  const acLabels = acShort.map((s) => s.label)
  assert.ok(acLabels.includes('Cooling check'))
  assert.ok(acLabels.includes('AC cleaning'))
  assert.ok(acLabels.includes('AC installation'))

  const tapSug = getSearchSuggestions(serviceCatalog, 'tap leaking')
  assert.ok(tapSug.some((s) => s.serviceId === 'plumber'))

  const fanSug = getSearchSuggestions(serviceCatalog, 'fan nahi chal raha')
  assert.ok(fanSug.some((s) => s.serviceId === 'electrician'))

  assert.deepEqual(getSearchSuggestions(serviceCatalog, 'a'), [])
})

test('getEligibleProviders enforces active PIN, skills, availability, capacity and uniqueness', () => {
  const pinCoverage = [
    { pincode: '201014', areaName: 'Indirapuram', active: true },
    { pincode: '201999', areaName: 'Planned Area', active: false },
  ]
  const providers = [
    { id: 'p1', availability: 'available', pincodes: ['201014'], skills: ['ac-services'], baseOpenJobs: 1, maxOpenJobs: 3 },
    { id: 'p1', availability: 'available', pincodes: ['201014'], skills: ['ac-services'], baseOpenJobs: 1, maxOpenJobs: 3 }, // duplicate
    { id: 'p2', availability: 'offline', pincodes: ['201014'], skills: ['ac-services'], baseOpenJobs: 0, maxOpenJobs: 3 },
    { id: 'p3', availability: 'available', pincodes: ['201014'], skills: ['ac-services'], baseOpenJobs: 2, maxOpenJobs: 3 },
    { id: 'p4', availability: 'available', pincodes: ['201014'], skills: ['plumber'], baseOpenJobs: 0, maxOpenJobs: 3 },
    { id: 'p5', availability: 'available', pincodes: ['201999'], skills: ['ac-services'], baseOpenJobs: 0, maxOpenJobs: 3 },
  ]
  // One active assigned job pushes p3 to 3/3 (at capacity)
  const jobs = [{ id: 'j1', assignedProviderId: 'p3', status: 'in_progress' }]

  const acEligible = getEligibleProviders({
    providers,
    jobs,
    pincode: '201014',
    pinCoverage,
    serviceId: 'ac-services',
  })
  assert.deepEqual(acEligible.map((p) => p.id), ['p1'])

  const allPin = getEligibleProviders({
    providers,
    jobs,
    pincode: '201014',
    pinCoverage,
  })
  assert.deepEqual(allPin.map((p) => p.id), ['p1', 'p4'])

  // Inactive coverage always returns empty
  assert.deepEqual(
    getEligibleProviders({ providers, jobs, pincode: '201999', pinCoverage }),
    [],
  )
})

test('getStartingPrice and formatTaskExamples derive accurately from catalog tasks', () => {
  for (const svc of serviceCatalog) {
    const expectedMin = Math.min(...svc.tasks.map((t) => t.price))
    assert.equal(getStartingPrice(svc), expectedMin)
    assert.ok(formatTaskExamples(svc, 3).length > 0)
  }
})
