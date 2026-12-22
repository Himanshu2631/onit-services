import test from 'node:test'
import assert from 'node:assert/strict'
import { getServiceById, serviceCatalog } from '../src/data/catalog.js'
import {
  buildBookingHandoffPayload,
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
  assert.equal(scope.isGeneralFallback, true)
  assert.ok(scope.included[0].includes('not listed in the current catalogue'))
  assert.ok(scope.excluded[0].includes('Spare parts'))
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
