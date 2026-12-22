import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildActiveFilterChips,
  buildPaginationItems,
  computeRequestSummary,
  filterAndSortRequests,
  formatCompactSchedule,
  getBoardColumns,
  getPriorityMeta,
  getRequestProgressIndex,
  getStatusMeta,
  getTabCounts,
  groupRequestRows,
  isAwaitingAssignment,
  isUrgentUnassigned,
} from '../src/utils/corporateRequests.js'
import { buildInitialPlatformState, selectJobsForSession } from '../src/utils/workflow.js'

const DAY_MS = 86400000
const NOW = new Date(2026, 11, 22, 12, 0).getTime()

const JOBS = [
  { id: '1', ref: 'CL-101', siteId: 's1', siteLabel: 'HQ Noida', serviceId: 'ac-services', taskLabel: 'Cooling check', priority: 'Urgent', status: 'requested', assignedProviderId: null, customerName: 'Riya Sharma', pincode: '201309', scheduledDate: '25 Dec 2026', createdAt: NOW - 1 * DAY_MS },
  { id: '2', ref: 'CL-102', siteId: 's1', siteLabel: 'HQ Noida', serviceId: 'electrician', taskLabel: 'Wiring check', priority: 'High', status: 'assigned', assignedProviderId: 'p1', createdAt: NOW - 10 * DAY_MS },
  { id: '3', ref: 'CL-103', siteId: 's2', siteLabel: 'Hub GZB', serviceId: 'plumber', taskLabel: 'Tap leak', priority: 'Medium', status: 'in_progress', assignedProviderId: 'p2', scheduledDate: '22 Dec 2026', createdAt: NOW - 2 * DAY_MS },
  { id: '4', ref: 'CL-104', siteId: 's1', siteLabel: 'HQ Noida', serviceId: 'cctv', taskLabel: 'DVR check', priority: 'Low', status: 'completed', assignedProviderId: 'p1', createdAt: NOW - 40 * DAY_MS },
  { id: '5', ref: 'CL-105', siteId: 's2', siteLabel: 'Hub GZB', serviceId: 'ro-services', taskLabel: 'Filter check', priority: 'Urgent', status: 'cancelled', assignedProviderId: null, createdAt: NOW - 5 * DAY_MS },
]

test('computeRequestSummary tracks total, awaiting assignment, in_progress, completed, and urgent unassigned', () => {
  const all = computeRequestSummary(JOBS, 'all')
  assert.deepEqual(all, {
    total: 5,
    awaitingAssignment: 1, // cancelled job excluded from active awaiting
    inProgress: 1,
    completed: 1,
    urgentUnassigned: 1,
  })
  assert.equal(isAwaitingAssignment(JOBS[0]), true)
  assert.equal(isUrgentUnassigned(JOBS[0]), true)
  assert.equal(isUrgentUnassigned(JOBS[4]), false) // cancelled

  const s1 = computeRequestSummary(JOBS, 's1')
  assert.equal(s1.total, 3)
  assert.equal(s1.completed, 1)
})

test('filterAndSortRequests supports tabs, status filters, multi-field search, date range, and sorting', () => {
  const bySearchCustomer = filterAndSortRequests({
    jobs: JOBS,
    search: 'riya sharma',
    now: NOW,
  })
  assert.deepEqual(bySearchCustomer.map((j) => j.id), ['1'])

  const byPin = filterAndSortRequests({
    jobs: JOBS,
    search: '201309',
    now: NOW,
  })
  assert.deepEqual(byPin.map((j) => j.id), ['1'])

  const byProvider = filterAndSortRequests({
    jobs: JOBS,
    search: 'arjun',
    getProviderName: (id) => (id === 'p2' ? 'Arjun Mehta' : 'Other'),
    now: NOW,
  })
  assert.deepEqual(byProvider.map((j) => j.id), ['3'])

  const urgentUnassigned = filterAndSortRequests({
    jobs: JOBS,
    statusFilter: 'urgent_unassigned',
    now: NOW,
  })
  assert.deepEqual(urgentUnassigned.map((j) => j.id), ['1'])

  const last7 = filterAndSortRequests({
    jobs: JOBS,
    dateRange: '7d',
    now: NOW,
  })
  assert.deepEqual(last7.map((j) => j.id), ['1', '3', '5'])

  const byPriority = filterAndSortRequests({
    jobs: JOBS,
    historyTab: 'active',
    sortBy: 'priority',
    now: NOW,
  })
  assert.deepEqual(byPriority.map((j) => j.id), ['1', '2', '3'])

  const bySchedule = filterAndSortRequests({
    jobs: JOBS,
    sortBy: 'schedule',
    now: NOW,
  })
  assert.equal(bySchedule[0].id, '3') // 22 Dec before 25 Dec
})

test('pagination, filter chips, status/priority metadata, timeline index, and board columns work cleanly', () => {
  assert.deepEqual(buildPaginationItems(1, 5), [1, 2, 3, 4, 5])
  assert.deepEqual(buildPaginationItems(5, 10), [1, 'ellipsis-start', 4, 5, 6, 'ellipsis-end', 10])
  assert.equal(getRequestProgressIndex('under_review'), 0)
  assert.equal(getRequestProgressIndex('in_progress'), 3)
  assert.equal(getStatusMeta('in_progress').label, 'In progress')
  assert.equal(getPriorityMeta('Urgent').tone, 'urgent')

  const chips = buildActiveFilterChips({
    statusFilter: 'urgent_unassigned',
    serviceFilter: 'cctv',
    priorityFilter: 'Urgent',
    dateRange: '30d',
  })
  assert.equal(chips.length, 4)

  assert.equal(getBoardColumns({ includeHistory: false }).length, 4)
  assert.equal(getBoardColumns({ includeHistory: true }).length, 7)
  assert.equal(getBoardColumns({ statusFilter: 'completed' }).length, 7)
})

test('reconciles with seeded client-201 corporate dataset (48 tickets)', () => {
  const state = buildInitialPlatformState()
  const corpJobs = selectJobsForSession(state, { role: 'client', userId: 'client-201' })
  const summary = computeRequestSummary(corpJobs, 'all')
  assert.equal(summary.total, 48)
  const activeTab = filterAndSortRequests({ jobs: corpJobs, historyTab: 'active' })
  const completedTab = filterAndSortRequests({ jobs: corpJobs, historyTab: 'completed' })
  const cancelledTab = filterAndSortRequests({ jobs: corpJobs, historyTab: 'cancelled' })
  assert.equal(activeTab.length + completedTab.length + cancelledTab.length, 48)
})

test('tab counts, compact schedule formatting, assignment filter, and dynamic grouping work cleanly', () => {
  const counts = getTabCounts(JOBS, 'all')
  assert.deepEqual(counts, {
    all: 5,
    active: 3,
    unassigned: 1,
    completed: 1,
    cancelled: 1,
  })

  assert.equal(formatCompactSchedule('22 Dec 2026', '9 am – 11 am', NOW), 'Today · 9–11 AM')
  assert.equal(formatCompactSchedule('23 Dec 2026', '2 pm – 4 pm', NOW), 'Tomorrow · 2–4 PM')
  assert.match(formatCompactSchedule('25 Dec 2026', '10 am – 12 pm', NOW), /25 Dec · 10 AM–12 PM/i)
  assert.match(formatCompactSchedule('5 Jan 2027', '', NOW), /2027/)

  const unassignedOnly = filterAndSortRequests({
    jobs: JOBS,
    historyTab: 'unassigned',
    now: NOW,
  })
  assert.deepEqual(unassignedOnly.map((j) => j.id), ['1'])

  const assignedOnly = filterAndSortRequests({
    jobs: JOBS,
    assignmentFilter: 'assigned',
    now: NOW,
  })
  assert.deepEqual(assignedOnly.map((j) => j.id), ['3', '2', '4'])

  const groupedBySite = groupRequestRows(JOBS.slice(0, 3), 'site', JOBS)
  assert.equal(groupedBySite.length, 2)
  assert.equal(groupedBySite[0].label, 'HQ Noida')
  assert.equal(groupedBySite[0].totalCount, 3) // total across all filtered JOBS, not just slice
  assert.equal(groupedBySite[0].items.length, 2)
  assert.deepEqual(groupRequestRows(JOBS, 'none'), [])
})
