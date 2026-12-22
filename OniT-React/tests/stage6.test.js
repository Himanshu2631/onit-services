import { test } from 'node:test'
import assert from 'node:assert/strict'
import { serviceCatalog } from '../src/data/catalog.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectAddressesForCustomer,
  selectJobsForSession,
  selectNotificationsForSession,
  selectPendingReviewsForCustomer,
} from '../src/utils/workflow.js'

test('Unified booking supports all 9 service categories with unique IDs and duplicate submission prevention', () => {
  let state = buildInitialPlatformState()
  const ids = new Set()
  for (const svc of serviceCatalog) {
    state = platformReducer(state, {
      type: 'CREATE_BOOKING',
      payload: {
        ownerId: 'cust-101',
        serviceId: svc.id,
        taskIndex: 0,
        pincode: '201014',
        areaIndex: 0,
        scheduledDate: '22 Dec 2026',
        scheduledSlot: '9 am – 11 am',
        siteLabel: 'Flat 804, Sample Residency',
        submissionKey: `key-${svc.id}`,
      },
      now: 1000,
    })
    ids.add(state.jobs[0].id)
  }
  assert.equal(ids.size, 9)

  // Replay exact submissionKey — must NOT create a duplicate booking
  const countBefore = state.jobs.length
  state = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: 'cust-101',
      serviceId: 'ac-services',
      taskIndex: 0,
      pincode: '201014',
      areaIndex: 0,
      submissionKey: 'key-ac-services',
    },
    now: 2000,
  })
  assert.equal(state.jobs.length, countBefore)
})

test('Selected eligible technician is preserved, and ineligible technician is never silently swapped', () => {
  let state = buildInitialPlatformState()
  // Eligible: Arjun Mehta (prov-401) supports ro-services, available, covers 201014
  state = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: 'cust-101',
      serviceId: 'ro-services',
      taskIndex: 0,
      pincode: '201014',
      areaIndex: 0,
      preferredProviderId: 'prov-401',
    },
    now: 1000,
  })
  const eligibleJob = state.jobs[0]
  assert.equal(eligibleJob.assignedProviderId, 'prov-401')
  assert.equal(eligibleJob.status, 'assigned')

  // Ineligible: Pooja Roy (prov-407) is offline — must NOT be silently replaced!
  state = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: 'cust-101',
      serviceId: 'ro-services',
      taskIndex: 0,
      pincode: '201014',
      areaIndex: 0,
      preferredProviderId: 'prov-407',
    },
    now: 2000,
  })
  const ineligibleJob = state.jobs[0]
  assert.equal(ineligibleJob.assignedProviderId, null)
  assert.equal(ineligibleJob.originalProviderId, 'prov-407')
  assert.equal(ineligibleJob.status, 'requested')
  assert.ok(ineligibleJob.preferredProviderNote.includes('Pooja Roy'))
})

test('Customer booking synchronizes directly with assigned provider, supports reschedule and cancel', () => {
  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: 'cust-101',
      serviceId: 'ac-services',
      taskIndex: 0,
      pincode: '201014',
      areaIndex: 0,
      scheduledDate: '22 Dec 2026',
      scheduledSlot: '9 am – 11 am',
      autoAssign: true,
    },
    now: 1000,
  })
  const job = state.jobs[0]
  assert.ok(job.assignedProviderId)
  const provSession = { role: 'provider', userId: job.assignedProviderId }
  const custSession = { role: 'customer', userId: 'cust-101' }
  assert.ok(selectJobsForSession(state, provSession).some((j) => j.id === job.id))

  // Reschedule reflects on both roles
  state = platformReducer(state, {
    type: 'RESCHEDULE_BOOKING',
    payload: { jobId: job.id, scheduledDate: '23 Dec 2026', scheduledSlot: '4 pm – 6 pm' },
    now: 2000,
  })
  assert.equal(selectJobsForSession(state, provSession).find((j) => j.id === job.id)?.scheduledSlot, '4 pm – 6 pm')
  assert.equal(selectJobsForSession(state, custSession).find((j) => j.id === job.id)?.scheduledDate, '23 Dec 2026')

  // Provider accepts -> customer sees accepted
  state = platformReducer(state, {
    type: 'ACCEPT_JOB',
    payload: { jobId: job.id, providerId: job.assignedProviderId },
    now: 3000,
  })
  assert.equal(selectJobsForSession(state, custSession).find((j) => j.id === job.id)?.status, 'accepted')

  // Cancel valid active booking
  state = platformReducer(state, {
    type: 'CANCEL_BOOKING',
    payload: { jobId: job.id, reason: 'Changed plan' },
    now: 4000,
  })
  assert.equal(state.jobs.find((j) => j.id === job.id)?.status, 'cancelled')
})

test('Rebooking creates a brand new booking ID and never modifies the completed original', () => {
  let state = buildInitialPlatformState()
  const original = state.jobs.find((j) => j.id === 'job-204')
  state = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: original.ownerId,
      serviceId: original.serviceId,
      taskIndex: original.taskIndex,
      pincode: original.pincode,
      areaIndex: original.areaIndex,
      siteLabel: original.siteLabel,
      scheduledDate: '25 Dec 2026',
      scheduledSlot: '12 pm – 2 pm',
    },
    now: 5000,
  })
  const rebooked = state.jobs[0]
  assert.notEqual(rebooked.id, original.id)
  assert.equal(rebooked.status, 'requested')
  assert.equal(state.jobs.find((j) => j.id === 'job-204')?.status, 'completed')
})

test('Complaints, review eligibility, duplicate review prevention and notifications work cleanly', () => {
  let state = buildInitialPlatformState()
  const custNotiBefore = selectNotificationsForSession(state, {
    role: 'customer',
    userId: 'cust-101',
  }).length

  state = platformReducer(state, {
    type: 'RAISE_COMPLAINT',
    payload: {
      jobId: 'job-204',
      raisedByRole: 'customer',
      raisedById: 'cust-101',
      category: 'Follow-up check',
      description: 'Low airflow again',
    },
    now: 1000,
  })
  assert.ok(state.complaints.some((c) => c.jobId === 'job-204'))
  assert.equal(
    selectNotificationsForSession(state, { role: 'customer', userId: 'cust-101' }).length,
    custNotiBefore + 1,
  )

  // job-204 is completed and pending review for cust-101
  assert.ok(selectPendingReviewsForCustomer(state, 'cust-101').some((j) => j.id === 'job-204'))
  state = platformReducer(state, {
    type: 'SUBMIT_REVIEW',
    payload: { jobId: 'job-204', customerId: 'cust-101', stars: 5, comment: 'Great service!' },
    now: 2000,
  })
  assert.equal(selectPendingReviewsForCustomer(state, 'cust-101').some((j) => j.id === 'job-204'), false)

  // Duplicate review submission blocked
  const reviewCount = state.reviews.length
  state = platformReducer(state, {
    type: 'SUBMIT_REVIEW',
    payload: { jobId: 'job-204', customerId: 'cust-101', stars: 1, comment: 'Duplicate!' },
    now: 3000,
  })
  assert.equal(state.reviews.length, reviewCount)
  assert.ok(state.lastError)
})

test('Saved address CRUD works and editing/deleting never alters historical booking addresses', () => {
  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: 'cust-101',
      serviceId: 'plumber',
      taskIndex: 0,
      pincode: '201014',
      areaIndex: 0,
      siteLabel: 'Original Tower B, Flat 804',
    },
    now: 1000,
  })
  const bookedId = state.jobs[0].id

  state = platformReducer(state, {
    type: 'ADD_ADDRESS',
    payload: {
      ownerId: 'cust-101',
      label: 'Other',
      addressLine: 'New Address Line 99',
      pincode: '201010',
      areaIndex: 2,
      isDefault: false,
    },
  })
  const added = selectAddressesForCustomer(state, 'cust-101').find((a) => a.label === 'Other')
  assert.ok(added)

  state = platformReducer(state, {
    type: 'SET_DEFAULT_ADDRESS',
    payload: { id: added.id, ownerId: 'cust-101' },
  })
  assert.equal(
    selectAddressesForCustomer(state, 'cust-101').find((a) => a.id === added.id)?.isDefault,
    true,
  )

  state = platformReducer(state, {
    type: 'UPDATE_ADDRESS',
    payload: {
      id: 'addr-101',
      label: 'Home',
      addressLine: 'Edited Home Address',
      pincode: '201309',
      areaIndex: 1,
    },
  })
  state = platformReducer(state, {
    type: 'DELETE_ADDRESS',
    payload: { id: 'addr-101', ownerId: 'cust-101' },
  })

  // Historical booking retains exact original address & PIN snapshot!
  assert.equal(state.jobs.find((j) => j.id === bookedId)?.siteLabel, 'Original Tower B, Flat 804')
  assert.equal(state.jobs.find((j) => j.id === bookedId)?.pincode, '201014')
})
