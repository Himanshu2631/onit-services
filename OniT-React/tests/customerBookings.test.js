import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PAST_BOOKINGS_PAGE_SIZE,
  buildPastMonthOptions,
  filterAndSortBookings,
  filterPastBookingsByMonth,
  getBookingActions,
  getFriendlyStatusMessage,
  getRelativeDateMeta,
  groupPastBookingsByMonth,
  partitionCustomerBookings,
} from '../src/utils/customerBookings.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectJobsForSession,
} from '../src/utils/workflow.js'
import { SERVICE_THUMB_MAP, resolveServiceIdForBooking } from '../src/utils/taskMedia.js'

const DAY = 86400000

test('partitionCustomerBookings prioritizes in_progress as happeningNow and never duplicates in upcomingVisits', () => {
  const jobs = [
    { id: 'j-req', status: 'requested', scheduledDate: '20 Dec 2026', createdAt: 100 },
    { id: 'j-acc-later', status: 'accepted', scheduledDate: '25 Dec 2026', createdAt: 200 },
    { id: 'j-acc-soon', status: 'accepted', scheduledDate: '22 Dec 2026', createdAt: 210 },
    { id: 'j-asg', status: 'assigned', scheduledDate: '21 Dec 2026', createdAt: 150 },
    { id: 'j-prog', status: 'in_progress', scheduledDate: '23 Dec 2026', startedAt: 500, createdAt: 120 },
    { id: 'j-rev', status: 'under_review', scheduledDate: '24 Dec 2026', createdAt: 110 },
    { id: 'j-done', status: 'completed', completedAt: 900, createdAt: 50 },
    { id: 'j-can', status: 'cancelled', updatedAt: 800, createdAt: 40 },
  ]

  const res = partitionCustomerBookings(jobs)
  assert.deepEqual(res.happeningNow.map((j) => j.id), ['j-prog'])
  assert.deepEqual(res.upcomingVisits.map((j) => j.id), ['j-acc-soon', 'j-acc-later', 'j-asg', 'j-req'])
  assert.ok(!res.upcomingVisits.some((j) => j.id === 'j-prog'))
  assert.deepEqual(res.underReview.map((j) => j.id), ['j-rev'])
  assert.deepEqual(res.pastBookings.map((j) => j.id), ['j-done', 'j-can'])
  assert.deepEqual(res.counts, {
    all: 8,
    active: 6,
    completed: 1,
    cancelled: 1,
    under_review: 1,
  })
})

test('getRelativeDateMeta produces Today, Tomorrow, Yesterday and month/day tile in local time', () => {
  const now = new Date(2026, 11, 21, 14, 30, 0).getTime() // 21 Dec 2026 local
  const today = getRelativeDateMeta('21 Dec 2026', now)
  const tomorrow = getRelativeDateMeta('22 Dec 2026', now)
  const yesterday = getRelativeDateMeta('20 Dec 2026', now)
  const later = getRelativeDateMeta('28 Dec 2026', now)

  assert.equal(today.label, 'Today')
  assert.equal(today.day, '21')
  assert.equal(today.month, 'DEC')
  assert.equal(today.isToday, true)

  assert.equal(tomorrow.label, 'Tomorrow')
  assert.equal(tomorrow.day, '22')
  assert.equal(tomorrow.isTomorrow, true)

  assert.equal(yesterday.label, 'Yesterday')
  assert.equal(later.day, '28')
  assert.equal(later.isToday, false)
  assert.equal(later.isTomorrow, false)
})

test('groupPastBookingsByMonth groups history entries newest month first', () => {
  const nov = new Date(2026, 10, 14, 12, 0, 0).getTime()
  const dec1 = new Date(2026, 11, 18, 12, 0, 0).getTime()
  const dec2 = new Date(2026, 11, 4, 12, 0, 0).getTime()
  const decPrevYear = new Date(2025, 11, 20, 12, 0, 0).getTime()

  const groups = groupPastBookingsByMonth([
    { id: '3', completedAt: nov },
    { id: '1', completedAt: dec1 },
    { id: '4', completedAt: decPrevYear },
    { id: '2', completedAt: dec2 },
  ])

  assert.equal(groups.length, 3)
  assert.equal(groups[0].key, '2026-12')
  assert.match(groups[0].label, /December 2026/i)
  assert.deepEqual(groups[0].items.map((i) => i.id), ['1', '2'])
  assert.equal(groups[1].key, '2026-11')
  assert.match(groups[1].label, /November 2026/i)
  assert.deepEqual(groups[1].items.map((i) => i.id), ['3'])
  assert.equal(groups[2].key, '2025-12')
  assert.match(groups[2].label, /December 2025/i)
  assert.deepEqual(groups[2].items.map((i) => i.id), ['4'])
})

test('buildPastMonthOptions and filterPastBookingsByMonth handle multiple years and counts dynamically', () => {
  const jobs = [
    { id: 'a', completedAt: new Date(2026, 11, 18).getTime() },
    { id: 'b', completedAt: new Date(2026, 11, 5).getTime() },
    { id: 'c', updatedAt: new Date(2026, 10, 12).getTime() },
    { id: 'd', createdAt: new Date(2025, 11, 25).getTime() },
  ]

  const options = buildPastMonthOptions(jobs)
  assert.equal(PAST_BOOKINGS_PAGE_SIZE, 5)
  assert.deepEqual(
    options.map((o) => ({ key: o.key, count: o.count })),
    [
      { key: '2026-12', count: 2 },
      { key: '2026-11', count: 1 },
      { key: '2025-12', count: 1 },
    ],
  )
  assert.match(options[0].label, /December 2026/i)
  assert.match(options[2].label, /December 2025/i)

  assert.deepEqual(filterPastBookingsByMonth(jobs, 'all').map((j) => j.id), ['a', 'b', 'c', 'd'])
  assert.deepEqual(filterPastBookingsByMonth(jobs, '2026-12').map((j) => j.id), ['a', 'b'])
  assert.deepEqual(filterPastBookingsByMonth(jobs, '2025-12').map((j) => j.id), ['d'])
  assert.deepEqual(filterPastBookingsByMonth(jobs, '2026-09'), [])
  assert.deepEqual(buildPastMonthOptions([]), [])
})

test('getBookingActions enforces strict status-specific action permissions', () => {
  const now = Date.now()
  const pendingReviewIds = new Set(['j-done-fresh'])

  const inProg = getBookingActions({ id: 'j-prog', status: 'in_progress' }, { pendingReviewIds, now })
  assert.equal(inProg.canTrack, true)
  assert.equal(inProg.canReschedule, false)
  assert.equal(inProg.canCancel, false)
  assert.equal(inProg.canRebook, false)
  assert.equal(inProg.canReview, false)

  const accepted = getBookingActions({ id: 'j-acc', status: 'accepted' }, { pendingReviewIds, now })
  assert.equal(accepted.canTrack, true)
  assert.equal(accepted.canReschedule, true)
  assert.equal(accepted.canCancel, true)

  const completedFresh = getBookingActions(
    { id: 'j-done-fresh', status: 'completed', completedAt: now - 5 * DAY },
    { pendingReviewIds, warrantyDays: 30, now },
  )
  assert.equal(completedFresh.canTrack, false)
  assert.equal(completedFresh.canRebook, true)
  assert.equal(completedFresh.canReview, true)
  assert.equal(completedFresh.canRepeat, true)
  assert.equal(completedFresh.repeatDaysLeft, 25)

  const completedOld = getBookingActions(
    { id: 'j-done-old', status: 'completed', completedAt: now - 45 * DAY },
    { pendingReviewIds, warrantyDays: 30, now },
  )
  assert.equal(completedOld.canRebook, true)
  assert.equal(completedOld.canReview, false)
  assert.equal(completedOld.canRepeat, false)
  assert.equal(completedOld.repeatDaysLeft, 0)

  const cancelled = getBookingActions({ id: 'j-can', status: 'cancelled' }, { pendingReviewIds, now })
  assert.equal(cancelled.canTrack, false)
  assert.equal(cancelled.canReschedule, false)
  assert.equal(cancelled.canCancel, false)
  assert.equal(cancelled.canRebook, false)
  assert.equal(cancelled.canReview, false)
})

test('filterAndSortBookings searches by booking ID, service name, technician name and task description', () => {
  const jobs = [
    {
      id: 'j1',
      ref: 'CU-206',
      serviceId: 'elec',
      taskLabel: 'Switchboard repair',
      description: 'MCB trips frequently',
      assignedProviderId: 'prov-1',
      status: 'in_progress',
      scheduledDate: '21 Dec 2026',
      createdAt: 100,
    },
    {
      id: 'j2',
      ref: 'CU-205',
      serviceId: 'ro',
      taskLabel: 'Filter change',
      description: 'Low water flow',
      assignedProviderId: 'prov-2',
      status: 'accepted',
      scheduledDate: '22 Dec 2026',
      createdAt: 200,
    },
  ]
  const opts = {
    getServiceName: (id) => (id === 'elec' ? 'Electrician' : 'RO Services'),
    getProviderName: (id) => (id === 'prov-1' ? 'Ajay Verma' : 'Arjun Mehta'),
  }

  assert.deepEqual(filterAndSortBookings(jobs, { ...opts, search: 'CU-206' }).map((j) => j.id), ['j1'])
  assert.deepEqual(filterAndSortBookings(jobs, { ...opts, search: 'electrician' }).map((j) => j.id), ['j1'])
  assert.deepEqual(filterAndSortBookings(jobs, { ...opts, search: 'Arjun' }).map((j) => j.id), ['j2'])
  assert.deepEqual(filterAndSortBookings(jobs, { ...opts, search: 'water flow' }).map((j) => j.id), ['j2'])
  assert.deepEqual(filterAndSortBookings(jobs, { ...opts, tab: 'active', sortBy: 'newest' }).map((j) => j.id), ['j2', 'j1'])
  assert.deepEqual(filterAndSortBookings(jobs, { ...opts, tab: 'active', sortBy: 'priority' }).map((j) => j.id), ['j1', 'j2'])
})

test('selectJobsForSession keeps customer bookings isolated to active customer owner', () => {
  const state = buildInitialPlatformState()
  const customerJobs = selectJobsForSession(state, { role: 'customer', userId: 'cust-101' })
  assert.ok(customerJobs.length > 0)
  assert.ok(customerJobs.every((j) => j.ownerId === 'cust-101'))

  const otherCustomerJobs = selectJobsForSession(state, { role: 'customer', userId: 'cust-nonexistent' })
  assert.equal(otherCustomerJobs.length, 0)
})

test('rebooking creates a new booking without modifying the original completed record', () => {
  const initial = buildInitialPlatformState()
  const original = initial.jobs.find((j) => j.ownerId === 'cust-101' && j.status === 'completed')
  assert.ok(original, 'Expected seeded completed booking for cust-101')
  const originalSnapshot = structuredClone(original)

  const next = platformReducer(initial, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: original.ownerId,
      serviceId: original.serviceId,
      taskLabel: original.taskLabel,
      description: 'Rebooking previous service',
      amount: original.amount,
      pincode: original.pincode,
      siteLabel: original.siteLabel,
      scheduledDate: '25 Dec 2026',
      scheduledSlot: '10 am – 12 pm',
    },
  })

  assert.equal(next.jobs.length, initial.jobs.length + 1)
  const preserved = next.jobs.find((j) => j.id === original.id)
  assert.deepEqual(preserved, originalSnapshot)
  const created = next.jobs.find((j) => !initial.jobs.some((old) => old.id === j.id))
  assert.ok(created)
  assert.notEqual(created.id, original.id)
  assert.notEqual(created.ref, original.ref)
  assert.equal(created.serviceId, original.serviceId)
})

test('getFriendlyStatusMessage generates accurate copy from actual status and provider', () => {
  assert.equal(
    getFriendlyStatusMessage({ status: 'in_progress' }, 'Ajay Verma', 'Electrician'),
    'Ajay Verma has started your electrician visit.',
  )
  assert.equal(
    getFriendlyStatusMessage({ status: 'cancelled', cancelReason: 'Plans changed' }, '', 'CCTV'),
    'Cancelled: Plans changed',
  )
})

test('resolveServiceIdForBooking maps all 9 categories, legacy aliases, and numeric indices to SERVICE_THUMB_MAP', () => {
  const expectedNine = [
    'electrician',
    'plumber',
    'carpenter',
    'ro-services',
    'kitchen-appliances',
    'ac-services',
    'cctv',
    'digital-lock',
    'pick-and-drop',
  ]
  for (const id of expectedNine) {
    assert.equal(resolveServiceIdForBooking({ serviceId: id }), id)
    assert.ok(SERVICE_THUMB_MAP[id]?.startsWith('/service-icons/'))
  }

  // Legacy aliases and numeric indices from stored localStorage records
  assert.equal(resolveServiceIdForBooking('ac-repair'), 'ac-services')
  assert.equal(resolveServiceIdForBooking('plumbing'), 'plumber')
  assert.equal(resolveServiceIdForBooking('electrical'), 'electrician')
  assert.equal(resolveServiceIdForBooking({ i: 0 }), 'ac-services')
  assert.equal(resolveServiceIdForBooking({ i: 1 }), 'plumber')
  assert.equal(resolveServiceIdForBooking({ i: 2 }), 'electrician')
  assert.equal(resolveServiceIdForBooking({ i: 4 }), 'kitchen-appliances')
  assert.equal(resolveServiceIdForBooking({ i: 5 }), 'carpenter')

  // Archived / unknown falls back honestly without mapping to a wrong image
  assert.equal(SERVICE_THUMB_MAP[resolveServiceIdForBooking('cleaning')], undefined)
  assert.equal(resolveServiceIdForBooking(null), '')
})
