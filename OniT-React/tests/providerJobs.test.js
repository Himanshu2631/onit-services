import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildHeaderScheduleSummary,
  buildWeekDays,
  enrichProviderJobs,
  filterAndSortProviderJobs,
  getAuthorizedLocationText,
  getWeekStartMonday,
  selectFeaturedJob,
  shiftWeek,
  toLocalDateKey,
} from '../src/utils/providerJobs.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Featured job prioritizes in_progress over accepted and ignores unaccepted assigned jobs', () => {
  const assignedOnly = [
    { id: '1', status: 'assigned', dateKey: '2026-12-22', scheduledStartMs: 100 },
  ]
  assert.equal(selectFeaturedJob(assignedOnly), null)

  const mixed = [
    { id: 'a1', status: 'accepted', dateKey: '2026-12-22', scheduledStartMs: 200 },
    { id: 'a2', status: 'accepted', dateKey: '2026-12-22', scheduledStartMs: 100 },
    { id: 'p1', status: 'in_progress', dateKey: '2026-12-22', scheduledStartMs: 500 },
  ]
  assert.equal(selectFeaturedJob(mixed).id, 'p1')
  assert.equal(
    selectFeaturedJob(mixed.filter((j) => j.id !== 'p1')).id,
    'a2',
  )
})

test('Calendar counts exclude cancelled jobs and distinguish assigned from confirmed', () => {
  const weekStart = getWeekStartMonday(new Date(2026, 11, 22))
  const jobs = [
    { id: '1', status: 'accepted', dateKey: '2026-12-22' },
    { id: '2', status: 'assigned', dateKey: '2026-12-22' },
    { id: '3', status: 'cancelled', dateKey: '2026-12-22' },
  ]
  const days = buildWeekDays(weekStart, jobs, '2026-12-22')
  assert.equal(days.length, 7)
  const tue = days.find((d) => d.key === '2026-12-22')
  assert.equal(tue.confirmedCount, 1)
  assert.equal(tue.assignedCount, 1)
  assert.equal(tue.totalCount, 2)

  // Month/year rollover check
  const nextWeek = shiftWeek(new Date(2026, 11, 28), 1)
  assert.equal(toLocalDateKey(nextWeek), '2027-01-04')
})

test('Privacy hides exact street address before acceptance and acceptJob does not start work', () => {
  let state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id
  const assignedJob = state.jobs.find((j) => j.id === 'job-502')

  const locBefore = getAuthorizedLocationText(assignedJob)
  assert.equal(locBefore.includes(assignedJob.siteLabel), false)
  assert.ok(locBefore.includes(assignedJob.pincode))

  state = platformReducer(state, {
    type: 'ACCEPT_JOB',
    payload: { jobId: 'job-502', providerId: p1 },
  })
  const acceptedJob = state.jobs.find((j) => j.id === 'job-502')
  assert.equal(acceptedJob.status, 'accepted') // Never silently started or completed
  assert.ok(getAuthorizedLocationText(acceptedJob).includes(acceptedJob.siteLabel))
})

test('Combined search/source/status filtering and technician isolation work cleanly', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id
  const p2 = state.serviceProviders[1].id

  const e1 = enrichProviderJobs({
    jobs: state.jobs,
    earnings: state.earnings,
    providerId: p1,
    now: new Date(2026, 11, 22, 11, 30).getTime(),
  })
  const e2 = enrichProviderJobs({ jobs: state.jobs, earnings: state.earnings, providerId: p2 })

  assert.ok(e1.every((j) => j.assignedProviderId === p1))
  assert.ok(e2.every((j) => j.assignedProviderId === p2))

  // Past slot detection (CU-502 is 9-11 am on 22 Dec, now is 11:30 am)
  const cu502 = e1.find((j) => j.id === 'job-502')
  assert.equal(cu502.isPastSlot, true)

  const oemFiltered = filterAndSortProviderJobs(e1, {
    sourceFilter: 'oem',
    statusFilter: 'accepted',
    search: 'ro',
  })
  assert.equal(oemFiltered.length, 1)
  assert.equal(oemFiltered[0].ref, 'OEM-401')

  const summary = buildHeaderScheduleSummary(e1, '2026-12-22')
  assert.match(summary, /2 confirmed jobs today/i)
  assert.match(summary, /1 awaiting acceptance/i)
})
