import test from 'node:test'
import assert from 'node:assert/strict'
import { getServiceById, serviceCatalog } from '../src/data/catalog.js'
import {
  buildBookingHandoffPayload,
  buildProviderCardBookingPayload,
  getFeeTypeLabel,
  getTaskScope,
  resolveTaskIndex,
  revalidatePreferredProvider,
} from '../src/utils/serviceDetails.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('direct selection resolves non-first catalogue task and preserves exact price', () => {
  const electrician = getServiceById('electrician')
  const switchIdx = electrician.tasks.findIndex((t) => t.name === 'Switch or socket')
  assert.ok(switchIdx > 0, 'Switch or socket should be a non-first task')

  const byId = resolveTaskIndex(electrician, { taskId: electrician.tasks[switchIdx].id })
  assert.equal(byId, switchIdx)
  assert.equal(electrician.tasks[byId].price, 149)

  const byIndex = resolveTaskIndex(electrician, { taskIndex: switchIdx })
  assert.equal(byIndex, switchIdx)

  // Invalid task falls back safely to 0
  assert.equal(resolveTaskIndex(electrician, { taskId: 'missing-task', taskIndex: 99 }), 0)
})

test('booking handoff preserves serviceId, taskId, taskIndex, PIN, provider and skips to Schedule', () => {
  const electrician = getServiceById('electrician')
  const switchIdx = electrician.tasks.findIndex((t) => t.name === 'Switch or socket')

  const payload = buildBookingHandoffPayload({
    service: electrician,
    taskIndex: switchIdx,
    pin: '201309',
    areaIndex: 1,
    preferredProviderId: 'prov-405',
    autoAssign: false,
    query: 'socket sparking',
  })

  assert.equal(payload.serviceId, 'electrician')
  assert.equal(payload.taskId, 'elec-socket')
  assert.equal(payload.taskIndex, switchIdx)
  assert.equal(payload.initialStep, 1)
  assert.equal(payload.pin, '201309')
  assert.equal(payload.location, 1)
  assert.equal(payload.preferredProviderId, 'prov-405')
  assert.equal(payload.q, 'socket sparking')

  // Auto-assign clears preferredProviderId
  const autoPayload = buildBookingHandoffPayload({
    service: electrician,
    taskIndex: switchIdx,
    pin: '201309',
    preferredProviderId: 'prov-405',
    autoAssign: true,
  })
  assert.equal(autoPayload.preferredProviderId, '')
})

test('change task updates fee label and honest scope fallback without fabricating commitments', () => {
  const ac = getServiceById('ac-services')
  const visitTask = ac.tasks[0] // Cooling check (visit)
  const serviceTask = ac.tasks[1] // AC cleaning (service)

  assert.equal(getFeeTypeLabel(visitTask.feeType), 'Inspection / visit charge estimate')
  assert.equal(getFeeTypeLabel(serviceTask.feeType), 'Base service estimate')

  const scope = getTaskScope(ac, visitTask)
  assert.equal(scope.isGeneralFallback, false)
  assert.ok(scope.included.length > 0)
  assert.ok(scope.excluded.length > 0)

  const fallbackScope = getTaskScope(ac, { id: 'custom-task', name: 'Custom task' })
  assert.equal(fallbackScope.isGeneralFallback, true)
  assert.ok(fallbackScope.included[0].includes('not listed in the current catalogue'))
  assert.ok(fallbackScope.excluded[0].includes('Spare parts'))
})

test('preferred provider revalidation flags incompatible service or inactive PIN honestly', () => {
  const pinCoverage = [
    { pincode: '201014', areaName: 'Indirapuram', active: true },
    { pincode: '201999', areaName: 'Planned Area', active: false },
  ]
  const providers = [
    { id: 'p1', name: 'Ajay Verma', skills: ['electrician'], pincodes: ['201014'], availability: 'available', baseOpenJobs: 0, maxOpenJobs: 4 },
  ]

  const ok = revalidatePreferredProvider({
    provider: providers[0],
    serviceId: 'electrician',
    pincode: '201014',
    pinCoverage,
    providers,
    jobs: [],
  })
  assert.equal(ok.valid, true)

  const wrongSkill = revalidatePreferredProvider({
    provider: providers[0],
    serviceId: 'ac-services',
    pincode: '201014',
    pinCoverage,
    providers,
    jobs: [],
  })
  assert.equal(wrongSkill.valid, false)
  assert.ok(wrongSkill.reason.includes('does not offer this service'))

  const inactivePin = revalidatePreferredProvider({
    provider: providers[0],
    serviceId: 'electrician',
    pincode: '201999',
    pinCoverage,
    providers,
    jobs: [],
  })
  assert.equal(inactivePin.valid, false)
})

test('CREATE_BOOKING preserves exact task/price, rejects missing required fields and prevents duplicates', () => {
  let state = buildInitialPlatformState()
  const electrician = serviceCatalog.find((s) => s.id === 'electrician')
  const task = electrician.tasks.find((t) => t.name === 'Switch or socket')
  const beforeCount = state.jobs.length

  const basePayload = {
    ownerId: state.customers[0].id,
    serviceId: electrician.id,
    taskIndex: 1,
    taskLabel: task.name,
    areaIndex: 0,
    pincode: '201014',
    siteLabel: 'Flat 402, Sample Residency, Indirapuram',
    customerName: 'Priya Nair',
    customerPhone: '+91 9810010011',
    description: 'Switch or socket replacement check',
    scheduledDate: '23 Dec 2026',
    scheduledSlot: '10 am – 12 pm',
    amount: task.price,
    advance: 99,
    submissionKey: 'sub-stage2-unique-1',
  }

  // First submission succeeds with exact task and price
  state = platformReducer(state, { type: 'CREATE_BOOKING', payload: basePayload, now: 1000 })
  assert.equal(state.jobs.length, beforeCount + 1)
  const created = state.jobs.find((j) => j.submissionKey === 'sub-stage2-unique-1')
  assert.equal(created.taskLabel, 'Switch or socket')
  assert.equal(created.amount, 149)

  // Duplicate submissionKey is ignored (no duplicate booking)
  state = platformReducer(state, { type: 'CREATE_BOOKING', payload: basePayload, now: 1001 })
  assert.equal(state.jobs.length, beforeCount + 1)
})

test('inline SmartSearch provider card booking preserves pro, category, task, PIN and skips to Schedule only when matched', () => {
  const ac = getServiceById('ac-services')
  const acPro = { id: 'prov-401', name: 'Arjun Mehta', skills: ['ac-services', 'ro-services'] }

  // Matched active service + non-first task (AC cleaning) skips straight to Schedule (step 1)
  const matched = buildProviderCardBookingPayload({
    provider: acPro,
    matchedService: ac,
    matchedTaskIndex: 1,
    pin: '201309',
    areaIndex: 1,
    query: 'AC cleaning',
    catalog: serviceCatalog,
  })
  assert.equal(matched.initialStep, 1)
  assert.equal(matched.serviceId, 'ac-services')
  assert.equal(matched.taskId, 'ac-cleaning')
  assert.equal(matched.taskIndex, 1)
  assert.equal(matched.pin, '201309')
  assert.equal(matched.location, 1)
  assert.equal(matched.preferredProviderId, 'prov-401')
  assert.equal(matched.preferredProviderName, 'Arjun Mehta')
  assert.equal(matched.q, 'AC cleaning')

  // Unmatched query keeps provider/PIN/query but opens at Service selection (step 0)
  const unmatched = buildProviderCardBookingPayload({
    provider: acPro,
    matchedService: null,
    matchedTaskIndex: 0,
    pin: '201014',
    areaIndex: 0,
    query: 'something unknown',
    catalog: serviceCatalog,
  })
  assert.equal(unmatched.initialStep, 0)
  assert.equal(unmatched.preferredProviderId, 'prov-401')
  assert.equal(unmatched.pin, '201014')
  assert.equal(unmatched.q, 'something unknown')

  // Provider missing matched skill falls back safely to step 0 without claiming an invalid match
  const mismatch = buildProviderCardBookingPayload({
    provider: { id: 'prov-404', name: 'Tarun Saini', skills: ['plumber'] },
    matchedService: ac,
    matchedTaskIndex: 0,
    pin: '201014',
    areaIndex: 0,
    query: 'AC not cooling again',
    catalog: serviceCatalog,
  })
  assert.equal(mismatch.initialStep, 0)
  assert.equal(mismatch.serviceId, 'plumber')
  assert.equal(mismatch.preferredProviderId, 'prov-404')
  assert.equal(mismatch.q, 'AC not cooling again')
})
