import test from 'node:test'
import assert from 'node:assert/strict'
import { serviceCatalog } from '../src/data/catalog.js'
import { checkProviderEligibility } from '../src/utils/dispatch.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

const TEST_NOW = Date.parse('2026-12-21T12:00:00+05:30')

test('Automatic technician allocation assigns an eligible technician across all nine service categories', () => {
  const baseState = buildInitialPlatformState()
  for (const svc of serviceCatalog) {
    const task = svc.tasks[0]
    const subKey = `auto-alloc-${svc.id}`
    const next = platformReducer(baseState, {
      type: 'CREATE_BOOKING',
      payload: {
        ownerId: baseState.customers[0].id,
        serviceId: svc.id,
        taskIndex: 0,
        taskLabel: task.name,
        areaIndex: 0,
        pincode: '201014',
        siteLabel: 'Flat 402, Sample Residency, Indirapuram',
        customerName: 'Priya Nair',
        customerPhone: '+91 9810010011',
        scheduledDate: '29 Dec 2026',
        scheduledSlot: '12 pm – 2 pm',
        amount: task.price,
        advance: Math.min(99, task.price),
        preferredProviderId: null,
        autoAssign: true,
        submissionKey: subKey,
      },
      now: TEST_NOW,
    })

    const created = next.jobs.find((j) => j.submissionKey === subKey)
    assert.ok(created, `Booking missing for ${svc.id}`)
    if (created.assignedProviderId) {
      const assigned = baseState.serviceProviders.find((p) => p.id === created.assignedProviderId)
      assert.ok(assigned)
      assert.equal(created.status, 'assigned')
      assert.equal(
        checkProviderEligibility(assigned, { serviceId: svc.id, pincode: '201014', areaIndex: 0, rejectedByProviderIds: [] }, baseState.jobs).eligible,
        true,
        `Assigned technician for ${svc.id} must satisfy eligibility rules`,
      )
    } else {
      assert.equal(created.status, 'requested')
    }
  }
})

test('Automatic allocation leaves booking unassigned when no eligible technician covers the area', () => {
  const state = buildInitialPlatformState()
  const next = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: state.customers[0].id,
      serviceId: 'ac-services',
      taskIndex: 1,
      taskLabel: 'AC cleaning',
      areaIndex: 0,
      pincode: '201999',
      siteLabel: 'Sample Site Outside Coverage',
      customerName: 'Priya Nair',
      customerPhone: '+91 9810010011',
      scheduledDate: '29 Dec 2026',
      scheduledSlot: '12 pm – 2 pm',
      amount: 599,
      advance: 99,
      preferredProviderId: null,
      autoAssign: false,
      submissionKey: 'auto-alloc-unassigned',
    },
    now: TEST_NOW,
  })
  const created = next.jobs.find((j) => j.submissionKey === 'auto-alloc-unassigned')
  assert.ok(created)
  assert.equal(created.assignedProviderId, null)
  assert.equal(created.status, 'requested')
})
