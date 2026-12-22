import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildTechnicianWorkloadRows,
  buildVerifiedMatchReasons,
  computeAllocationSummary,
  enrichUnassignedQueue,
  filterAndSortAllocationQueue,
  getWorkloadTone,
} from '../src/utils/oemAllocation.js'
import { buildInitialPlatformState, platformReducer, selectJobsForSession } from '../src/utils/workflow.js'

test('Allocation queue identifies unassigned OEM tickets, unique eligible technicians and verified reasons', () => {
  const state = buildInitialPlatformState()
  const oem = state.oemCompanies.find((o) => o.id === 'oem-301')
  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oemProducts = state.products.filter((p) => p.oemId === 'oem-301')

  const queue = enrichUnassignedQueue({
    oemJobs,
    allJobs: state.jobs,
    products: oemProducts,
    providers: state.serviceProviders,
  })
  assert.ok(queue.length >= 1)
  assert.ok(queue.every((q) => !q.job.assignedProviderId && !['completed', 'cancelled'].includes(q.job.status)))

  const summary = computeAllocationSummary(queue)
  assert.equal(summary.unassignedCount, queue.length)
  assert.equal(summary.urgentCount, queue.filter((q) => q.priority === 'Urgent').length)

  // Every returned candidate strips private phone/email
  for (const item of queue) {
    for (const cand of item.rankedCandidates) {
      assert.equal(cand.provider.phone, undefined)
      assert.equal(cand.provider.email, undefined)
      assert.ok(cand.reasons.length >= 1)
    }
  }
})

test('Workload tone calculates accurate percentages and protects zero capacity denominators', () => {
  assert.deepEqual(getWorkloadTone(1, 4), { pct: 25, tone: 'low' })
  assert.deepEqual(getWorkloadTone(3, 4), { pct: 75, tone: 'medium' })
  assert.deepEqual(getWorkloadTone(4, 4), { pct: 100, tone: 'high' })
  assert.deepEqual(getWorkloadTone(0, 0), { pct: 0, tone: 'low' })
})

test('Technician workload view isolates assigned ticket details to authenticated OEM account', () => {
  const state = buildInitialPlatformState()
  const oem1 = state.oemCompanies.find((o) => o.id === 'oem-301')
  const oem1Jobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const rows = buildTechnicianWorkloadRows({
    providers: state.serviceProviders,
    allJobs: state.jobs,
    oemJobs: oem1Jobs,
    oemCategories: oem1.categories,
  })

  for (const row of rows) {
    assert.equal(row.phone, undefined)
    assert.equal(row.email, undefined)
    assert.ok(row.oemAssignedTickets.every((j) => j.ownerId === 'oem-301'))
  }
})

test('Assigning an eligible technician updates queue, workload and preserves job lifecycle', () => {
  let state = buildInitialPlatformState()
  const oemJobsBefore = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const queueBefore = enrichUnassignedQueue({
    oemJobs: oemJobsBefore,
    allJobs: state.jobs,
    products: state.products.filter((p) => p.oemId === 'oem-301'),
    providers: state.serviceProviders,
  })
  const target = queueBefore.find((q) => q.hasEligible)
  assert.ok(target)
  const chosen = target.rankedCandidates[0]
  const activeBefore = chosen.openJobs

  state = platformReducer(state, {
    type: 'ASSIGN_TECHNICIAN',
    payload: { jobId: target.id, providerId: chosen.provider.id },
  })

  const updatedJob = state.jobs.find((j) => j.id === target.id)
  assert.equal(updatedJob.assignedProviderId, chosen.provider.id)
  assert.equal(updatedJob.status, 'assigned') // never auto-accepted or completed

  const oemJobsAfter = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const queueAfter = enrichUnassignedQueue({
    oemJobs: oemJobsAfter,
    allJobs: state.jobs,
    products: state.products.filter((p) => p.oemId === 'oem-301'),
    providers: state.serviceProviders,
  })
  assert.equal(queueAfter.some((q) => q.id === target.id), false)
  assert.equal(queueAfter.length, queueBefore.length - 1)

  const workloadAfter = buildTechnicianWorkloadRows({
    providers: state.serviceProviders,
    allJobs: state.jobs,
    oemJobs: oemJobsAfter,
    oemCategories: ['ac-services', 'ro-services', 'kitchen-appliances'],
  }).find((r) => r.id === chosen.provider.id)
  assert.equal(workloadAfter.activeJobs, activeBefore + 1)
})

test('Verified match reasons reflect exact eligibility conditions only', () => {
  const provider = {
    id: 'p1',
    skills: ['ac-services'],
    pincodes: ['201014'],
    availability: 'available',
    maxOpenJobs: 4,
  }
  const job = { id: 'j1', serviceId: 'ac-services', pincode: '201014', rejectedByProviderIds: [] }
  const reasons = buildVerifiedMatchReasons(provider, job, 1)
  assert.ok(reasons.some((r) => r.includes('201014')))
  assert.ok(reasons.some((r) => r.includes('3 remaining job slots')))
  assert.ok(reasons.every((r) => !/\bai\b|\bmatch%|\b98%|\bbest\b/i.test(r)))
})
