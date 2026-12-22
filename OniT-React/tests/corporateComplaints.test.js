import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_MAX_LENGTH,
  computeComplaintCounts,
  enrichCorporateComplaints,
  filterAndSortComplaints,
  filterEligibleJobsForComplaint,
  formatComplaintRef,
  getComplaintProgressIndex,
  getComplaintStatusMeta,
  validateComplaintDraft,
} from '../src/utils/corporateComplaints.js'
import { buildInitialPlatformState, platformReducer, selectComplaintsForSession } from '../src/utils/workflow.js'

const SITES = [
  { id: 's1', name: 'Sector 62 HQ' },
  { id: 's2', name: 'Indirapuram Hub' },
]
const JOBS = [
  { id: 'j1', ref: 'CL-301', serviceId: 'electrician', taskLabel: 'Socket repair', siteId: 's1', siteLabel: 'Sector 62 HQ' },
  { id: 'j2', ref: 'CL-302', serviceId: 'ac-services', taskLabel: 'Cooling check', siteId: 's2', siteLabel: 'Indirapuram Hub' },
]
const COMPLAINTS = [
  { id: 'cmp-901', jobId: 'j1', category: 'Follow-up check', description: 'Socket still loose', status: 'open', createdAt: 3000 },
  { id: 'cmp-903', jobId: 'j2', category: 'Service quality', description: 'AC airflow uneven', status: 'investigating', createdAt: 2000 },
  { id: 'cmp-904', jobId: 'j1', category: 'Scheduling delay', description: 'Late arrival', status: 'resolved', createdAt: 1000 },
]

test('enrichCorporateComplaints scopes by site and derives service/site metadata accurately', () => {
  const all = enrichCorporateComplaints({ complaints: COMPLAINTS, jobs: JOBS, sites: SITES, selectedSiteId: 'all' })
  assert.equal(all.length, 3)
  assert.equal(all[0].refLabel, '#CMP-901')
  assert.equal(all[0].serviceName, 'Electrician')
  assert.equal(all[0].siteName, 'Sector 62 HQ')

  const s1Only = enrichCorporateComplaints({ complaints: COMPLAINTS, jobs: JOBS, sites: SITES, selectedSiteId: 's1' })
  assert.deepEqual(s1Only.map((c) => c.id), ['cmp-901', 'cmp-904'])
})

test('computeComplaintCounts and timeline progress map existing statuses accurately', () => {
  const enriched = enrichCorporateComplaints({ complaints: COMPLAINTS, jobs: JOBS, sites: SITES })
  const counts = computeComplaintCounts(enriched)
  assert.deepEqual(counts, { total: 3, open: 1, investigating: 1, resolved: 1, other: 0 })

  assert.equal(getComplaintStatusMeta('investigating').label, 'Investigating')
  assert.equal(getComplaintProgressIndex('open'), 0)
  assert.equal(getComplaintProgressIndex('investigating'), 1)
  assert.equal(getComplaintProgressIndex('resolved'), 2)
  assert.equal(formatComplaintRef('cmp-901'), '#CMP-901')
})

test('filterAndSortComplaints supports status, category, search across job/site/service, and sorting', () => {
  const enriched = enrichCorporateComplaints({ complaints: COMPLAINTS, jobs: JOBS, sites: SITES })

  assert.deepEqual(
    filterAndSortComplaints(enriched, { sortBy: 'unresolved' }).map((c) => c.id),
    ['cmp-901', 'cmp-903', 'cmp-904'],
  )
  assert.deepEqual(
    filterAndSortComplaints(enriched, { sortBy: 'oldest' }).map((c) => c.id),
    ['cmp-904', 'cmp-903', 'cmp-901'],
  )
  assert.deepEqual(
    filterAndSortComplaints(enriched, { statusFilter: 'investigating' }).map((c) => c.id),
    ['cmp-903'],
  )
  assert.deepEqual(
    filterAndSortComplaints(enriched, { search: 'CL-302' }).map((c) => c.id),
    ['cmp-903'],
  )
  assert.deepEqual(
    filterAndSortComplaints(enriched, { search: 'electrician', category: 'Scheduling delay' }).map((c) => c.id),
    ['cmp-904'],
  )
})

test('filterEligibleJobsForComplaint and validateComplaintDraft enforce rules', () => {
  const eligible = filterEligibleJobsForComplaint({ jobs: JOBS, selectedSiteId: 's2', query: 'cooling' })
  assert.deepEqual(eligible.map((j) => j.id), ['j2'])

  const errs = validateComplaintDraft({ jobId: '', category: 'Invalid', description: '   ' })
  assert.ok(errs.jobId)
  assert.ok(errs.category)
  assert.ok(errs.description)

  const tooLong = validateComplaintDraft({
    jobId: 'j1',
    category: COMPLAINT_CATEGORIES[0],
    description: 'a'.repeat(COMPLAINT_MAX_LENGTH + 1),
  })
  assert.ok(tooLong.description)

  assert.deepEqual(
    validateComplaintDraft({ jobId: 'j1', category: 'Service quality', description: 'Issue persists.' }),
    {},
  )
})

test('RAISE_COMPLAINT isolates corporate accounts and blocks duplicate submission keys', () => {
  let state = buildInitialPlatformState()
  const corpSession = { role: 'client', userId: 'client-201' }
  const before = selectComplaintsForSession(state, corpSession).length
  const job = state.jobs.find((j) => j.ownerRole === 'client' && j.ownerId === 'client-201')

  state = platformReducer(state, {
    type: 'RAISE_COMPLAINT',
    payload: {
      jobId: job.id,
      raisedByRole: 'client',
      raisedById: 'client-201',
      category: 'Service quality',
      description: 'Test corporate complaint',
      submissionKey: 'dup-check-1',
    },
    now: 999999,
  })
  assert.equal(selectComplaintsForSession(state, corpSession).length, before + 1)

  // Duplicate submission key must be ignored
  state = platformReducer(state, {
    type: 'RAISE_COMPLAINT',
    payload: {
      jobId: job.id,
      raisedByRole: 'client',
      raisedById: 'client-201',
      category: 'Service quality',
      description: 'Test corporate complaint',
      submissionKey: 'dup-check-1',
    },
    now: 1000000,
  })
  assert.equal(selectComplaintsForSession(state, corpSession).length, before + 1)

  // Must not leak into customer session
  const custComplaints = selectComplaintsForSession(state, { role: 'customer', userId: 'cust-101' })
  assert.equal(custComplaints.some((c) => c.submissionKey === 'dup-check-1'), false)
})
