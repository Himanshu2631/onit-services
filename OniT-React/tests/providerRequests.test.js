import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  enrichIncomingRequests,
  filterAndSortIncomingRequests,
  findScheduleConflicts,
  intervalsOverlap,
  selectTodaysConfirmedSchedule,
} from '../src/utils/providerRequests.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Schedule conflict detection flags true overlaps and treats adjacent slots as non-overlapping', () => {
  const existing = [
    { id: 'c1', status: 'accepted', scheduledDate: '22 Dec 2026', scheduledSlot: '12 pm – 2 pm' },
    { id: 'c2', status: 'cancelled', scheduledDate: '22 Dec 2026', scheduledSlot: '1 pm – 3 pm' },
    { id: 'c3', status: 'completed', scheduledDate: '22 Dec 2026', scheduledSlot: '9 am – 11 am' },
  ]

  // Overlapping (1 pm - 3 pm overlaps 12 pm - 2 pm)
  const overlap = findScheduleConflicts(
    { id: 'new1', scheduledDate: '22 Dec 2026', scheduledSlot: '1 pm – 3 pm' },
    existing,
  )
  assert.equal(overlap.known, true)
  assert.equal(overlap.conflicts.length, 1)
  assert.equal(overlap.conflicts[0].id, 'c1')

  // Adjacent (2 pm - 4 pm touches 12 pm - 2 pm end) -> NO conflict
  const adjacent = findScheduleConflicts(
    { id: 'new2', scheduledDate: '22 Dec 2026', scheduledSlot: '2 pm – 4 pm' },
    existing,
  )
  assert.equal(adjacent.conflicts.length, 0)
  assert.equal(intervalsOverlap(100, 200, 200, 300), false)

  // Missing schedule data -> unknown (never claims available)
  const unknown = findScheduleConflicts({ id: 'new3', scheduledDate: '' }, existing)
  assert.equal(unknown.known, false)
})

test('Incoming requests strip customer PII before acceptance and isolate technicians', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]
  const p2 = state.serviceProviders[1]

  const reqs1 = enrichIncomingRequests({
    jobs: state.jobs,
    provider: p1,
    pincodeCoverage: state.pincodeCoverage,
    todayKey: '2026-12-22',
  })
  assert.equal(reqs1.length, 1)
  const r = reqs1[0]
  assert.equal('customerName' in r, false)
  assert.equal('siteLabel' in r, false)
  assert.equal('phone' in r, false)
  assert.equal(r.ref, 'CU-502')
  assert.equal(r.relativeDay, 'Today')
  assert.ok(r.matchChecks.some((c) => c.key === 'skill'))
  assert.ok(r.matchChecks.some((c) => c.key === 'area'))

  // Today's confirmed schedule excludes assigned/pending CU-502
  const sched1 = selectTodaysConfirmedSchedule({
    jobs: state.jobs,
    providerId: p1.id,
    pincodeCoverage: state.pincodeCoverage,
    todayKey: '2026-12-22',
  })
  assert.equal(sched1.some((s) => s.ref === 'CU-502'), false)
  assert.equal(sched1.length, 2) // CU-205 and OEM-401

  // Technician isolation
  const reqs2 = enrichIncomingRequests({
    jobs: state.jobs,
    provider: p2,
    pincodeCoverage: state.pincodeCoverage,
  })
  assert.ok(reqs2.every((x) => x.ref !== 'CU-502'))
})

test('Accept moves request to confirmed My Jobs and Decline preserves original booking', () => {
  let state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id

  // Accept branch
  const accepted = platformReducer(state, {
    type: 'ACCEPT_JOB',
    payload: { jobId: 'job-502', providerId: p1 },
  })
  assert.equal(accepted.jobs.find((j) => j.id === 'job-502').status, 'accepted')

  // Decline branch
  const declined = platformReducer(state, {
    type: 'REJECT_JOB',
    payload: { jobId: 'job-502', providerId: p1, reason: 'Schedule conflict' },
  })
  const dJob = declined.jobs.find((j) => j.id === 'job-502')
  assert.equal(dJob.status, 'requested') // NOT cancelled
  assert.equal(dJob.assignedProviderId, null)
  assert.ok(dJob.rejectedByProviderIds.includes(p1))

  // Sorting check
  const sorted = filterAndSortIncomingRequests(
    [
      { id: 'a', serviceId: 'ac-services', source: 'customer', priority: 'Low', estimatedEarnings: 200, scheduledStartMs: 500, createdAt: 10 },
      { id: 'b', serviceId: 'ro-services', source: 'oem', priority: 'Urgent', estimatedEarnings: 500, scheduledStartMs: 100, createdAt: 20 },
    ],
    { sortBy: 'earnings' },
  )
  assert.equal(sorted[0].id, 'b')
})
