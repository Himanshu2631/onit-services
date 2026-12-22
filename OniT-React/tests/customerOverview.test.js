import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  INLINE_RATING_LABELS,
  OVERVIEW_PROGRESS_STEPS,
  addLocalDays,
  buildAttentionItems,
  buildContextualGreeting,
  buildWelcomeSummary,
  formatSlotDisplay,
  formatWeekMonthLabel,
  getDefaultSelectedDateKey,
  getFirstName,
  getProgressPercent,
  getProgressStepIndex,
  getShortProviderLabel,
  getStatusBannerLabel,
  getTimeBasedGreeting,
  getWeekDays,
  groupAppointmentsByDate,
  isBookingOverdue,
  parseSlotEndMinutes,
  parseSlotStartMinutes,
  selectHistoryBookings,
  selectOverviewSections,
  startOfWeekMonday,
  toLocalDateKey,
} from '../src/utils/customerOverview.js'
import {
  buildInitialPlatformState,
  selectJobsForSession,
  selectPendingReviewsForCustomer,
} from '../src/utils/workflow.js'

test('getTimeBasedGreeting returns morning, afternoon, and evening across hour boundaries', () => {
  assert.equal(getTimeBasedGreeting(new Date(2026, 11, 21, 5, 0)), 'Good morning')
  assert.equal(getTimeBasedGreeting(new Date(2026, 11, 21, 11, 59)), 'Good morning')
  assert.equal(getTimeBasedGreeting(new Date(2026, 11, 21, 12, 0)), 'Good afternoon')
  assert.equal(getTimeBasedGreeting(new Date(2026, 11, 21, 16, 59)), 'Good afternoon')
  assert.equal(getTimeBasedGreeting(new Date(2026, 11, 21, 17, 0)), 'Good evening')
  assert.equal(getTimeBasedGreeting(new Date(2026, 11, 21, 23, 30)), 'Good evening')
  assert.equal(getTimeBasedGreeting(new Date(2026, 11, 21, 0, 0)), 'Good evening')
  assert.equal(getTimeBasedGreeting(new Date(2026, 11, 21, 4, 59)), 'Good evening')
})

test('getFirstName extracts first token safely with fallback', () => {
  assert.equal(getFirstName('Priya Nair'), 'Priya')
  assert.equal(getFirstName('  Rahul   '), 'Rahul')
  assert.equal(getFirstName(''), 'there')
  assert.equal(getFirstName(null), 'there')
})

test('buildContextualGreeting enforces priority: overdue -> in_progress -> upcoming -> pending review -> caught up', () => {
  const getServiceName = (id) =>
    ({ electrician: 'Electrician', 'ac-services': 'AC Services', 'ro-services': 'RO Services' })[id] || id

  // Fixed reference: Mon 21 Dec 2026 11:00 local time
  const now = new Date(2026, 11, 21, 11, 0).getTime()

  // 1. Overdue priority
  const overdueMsg = buildContextualGreeting({
    jobs: [
      { id: '1', serviceId: 'ac-services', status: 'accepted', scheduledDate: '20 Dec 2026', scheduledSlot: '12 pm – 2 pm' },
      { id: '2', serviceId: 'electrician', status: 'in_progress', scheduledDate: '21 Dec 2026', scheduledSlot: '4 pm – 6 pm' },
    ],
    now,
    getServiceName,
  })
  assert.match(overdueMsg, /visit window has passed/i)
  assert.match(overdueMsg, /ac services/i)

  // Multiple overdue
  const multiOverdue = buildContextualGreeting({
    jobs: [
      { id: '1', serviceId: 'ac-services', status: 'accepted', scheduledDate: '19 Dec 2026' },
      { id: '2', serviceId: 'electrician', status: 'assigned', scheduledDate: '20 Dec 2026' },
    ],
    now,
    getServiceName,
  })
  assert.match(multiOverdue, /^2 scheduled visit windows have passed/)

  // 2. Active in_progress with 2 more visits today
  const inProgMsg = buildContextualGreeting({
    jobs: [
      { id: 'ip', serviceId: 'electrician', status: 'in_progress', scheduledDate: '21 Dec 2026', scheduledSlot: '4 pm – 6 pm' },
      { id: 'u1', serviceId: 'ac-services', status: 'accepted', scheduledDate: '21 Dec 2026', scheduledSlot: '2 pm – 4 pm' },
      { id: 'u2', serviceId: 'ro-services', status: 'assigned', scheduledDate: '21 Dec 2026', scheduledSlot: '6 pm – 8 pm' },
    ],
    now,
    getServiceName,
  })
  assert.match(inProgMsg, /electrician service is in progress/i)
  assert.match(inProgMsg, /2 more visits scheduled today/i)

  // 3. Upcoming visit tomorrow
  const upcomingMsg = buildContextualGreeting({
    jobs: [
      { id: 'u1', serviceId: 'ac-services', status: 'accepted', scheduledDate: '22 Dec 2026', scheduledSlot: '4 pm – 6 pm' },
    ],
    now,
    getServiceName,
  })
  assert.match(upcomingMsg, /ac services visit is scheduled tomorrow, 4:00 PM – 6:00 PM/i)

  // 4. Pending feedback
  const reviewMsg = buildContextualGreeting({
    jobs: [{ id: 'c1', serviceId: 'ac-services', status: 'completed', scheduledDate: '13 Dec 2026' }],
    pendingReviewCount: 1,
    now,
    getServiceName,
  })
  assert.equal(reviewMsg, "Your recent service is complete. We'd love to hear about your experience.")

  // 5. All caught up
  assert.equal(
    buildContextualGreeting({ jobs: [], pendingReviewCount: 0, now, getServiceName }),
    "You're all caught up. What can we help you with today?",
  )
})

test('buildWelcomeSummary handles zero state, singular/plural, and prevents double-counting', () => {
  assert.equal(
    buildWelcomeSummary({ activeCount: 0, upcomingCount: 0 }),
    "You're all caught up. What can we help you with today?",
  )
  assert.equal(
    buildWelcomeSummary({ activeCount: 2, upcomingCount: 5 }),
    'You have 2 active bookings, including 2 upcoming visits.',
  )
})

test('isBookingOverdue and slot parsing handle day and intra-day end boundaries accurately', () => {
  assert.equal(parseSlotStartMinutes('4 pm – 6 pm'), 16 * 60)
  assert.equal(parseSlotEndMinutes('4 pm – 6 pm'), 18 * 60)
  assert.equal(parseSlotEndMinutes('12:30 PM - 2:30 PM'), 14 * 60 + 30)
  assert.equal(formatSlotDisplay('12 pm – 2 pm'), '12:00 PM – 2:00 PM')
  assert.equal(formatSlotDisplay('4 pm – 6 pm'), '4:00 PM – 6:00 PM')

  const duringSlot = new Date(2026, 11, 21, 17, 30).getTime()
  const afterSlot = new Date(2026, 11, 21, 18, 5).getTime()
  const activeJob = { id: 'j1', status: 'in_progress', scheduledDate: '21 Dec 2026', scheduledSlot: '4 pm – 6 pm' }

  assert.equal(isBookingOverdue(activeJob, duringSlot), false)
  assert.equal(isBookingOverdue(activeJob, afterSlot), true)
  assert.equal(isBookingOverdue({ ...activeJob, status: 'completed' }, afterSlot), false)
  assert.equal(isBookingOverdue({ ...activeJob, status: 'cancelled' }, afterSlot), false)
  assert.equal(isBookingOverdue({ ...activeJob, scheduledDate: '20 Dec 2026' }, duringSlot), true)
  assert.equal(isBookingOverdue({ ...activeJob, scheduledDate: '22 Dec 2026' }, afterSlot), false)
})

test('progress tracker computes exact center-to-center percentages for all five stages', () => {
  assert.equal(OVERVIEW_PROGRESS_STEPS.length, 5)
  assert.equal(getProgressStepIndex('under_review'), 0)
  assert.equal(getProgressPercent('under_review'), 0)
  assert.equal(getProgressPercent('requested'), 0)
  assert.equal(getProgressPercent('assigned'), 25)
  assert.equal(getProgressPercent('accepted'), 50)
  assert.equal(getProgressPercent('in_progress'), 75)
  assert.equal(getProgressPercent('completed'), 100)
  assert.equal(getProgressStepIndex('cancelled'), -1)
  assert.equal(getStatusBannerLabel('in_progress'), 'SERVICE IN PROGRESS')
})

test('weekly calendar navigation handles month and year boundaries cleanly', () => {
  // Week spanning Dec 2026 -> Jan 2027 (Mon 28 Dec 2026 to Sun 3 Jan 2027)
  const dec31 = new Date(2026, 11, 31)
  const weekStart = startOfWeekMonday(dec31)
  assert.equal(toLocalDateKey(weekStart), '2026-12-28')
  const days = getWeekDays(weekStart, dec31.getTime())
  assert.equal(days.length, 7)
  assert.equal(days[0].key, '2026-12-28')
  assert.equal(days[6].key, '2027-01-03')
  assert.equal(days[3].isToday, true)
  assert.equal(formatWeekMonthLabel(weekStart), 'Dec 2026 – Jan 2027')

  // Cross-month within same year (Mon 30 Nov 2026 to Sun 6 Dec 2026)
  const nov30 = new Date(2026, 10, 30)
  assert.equal(formatWeekMonthLabel(nov30), 'Nov – Dec 2026')

  // Single month
  const dec21 = new Date(2026, 11, 21)
  assert.equal(formatWeekMonthLabel(dec21), 'December 2026')

  // Next week navigation crosses cleanly into Jan 2027
  const nextWeek = addLocalDays(weekStart, 7)
  assert.equal(toLocalDateKey(nextWeek), '2027-01-04')
  assert.equal(formatWeekMonthLabel(nextWeek), 'January 2027')
})

test('groupAppointmentsByDate excludes cancelled and sorts by slot time; default date prioritises upcoming', () => {
  const now = new Date(2026, 11, 21, 10, 0).getTime()
  const primary = { id: 'ip', status: 'in_progress', scheduledDate: '21 Dec 2026', scheduledSlot: '4 pm – 6 pm' }
  const jobs = [
    primary,
    { id: 'c1', status: 'cancelled', scheduledDate: '21 Dec 2026', scheduledSlot: '10 am – 12 pm' },
    { id: 't2', status: 'assigned', scheduledDate: '22 Dec 2026', scheduledSlot: '4 pm – 6 pm' },
    { id: 't1', status: 'accepted', scheduledDate: '22 Dec 2026', scheduledSlot: '12 pm – 2 pm' },
  ]
  const map = groupAppointmentsByDate(jobs)
  assert.equal((map.get('2026-12-21') || []).length, 1) // cancelled excluded
  assert.deepEqual(
    (map.get('2026-12-22') || []).map((j) => j.id),
    ['t1', 't2'],
  )
  // Today only has featured primary job, so default date picks nearest upcoming non-primary day
  assert.equal(getDefaultSelectedDateKey({ jobs, primaryJob: primary, now }), '2026-12-22')

  // When today has another upcoming visit, default date selects today
  const withTodayOther = [...jobs, { id: 't0', status: 'accepted', scheduledDate: '21 Dec 2026', scheduledSlot: '12 pm – 2 pm' }]
  assert.equal(getDefaultSelectedDateKey({ jobs: withTodayOther, primaryJob: primary, now }), '2026-12-21')
})

test('selectOverviewSections and selectHistoryBookings exclude duplicates and filter instantly', () => {
  const now = new Date(2026, 11, 21, 10, 0).getTime()
  const jobs = [
    { id: 'j-ip', ref: 'IP1', status: 'in_progress', scheduledDate: '21 Dec 2026', createdAt: 6 },
    { id: 'j-fut', ref: 'F1', status: 'accepted', scheduledDate: '22 Dec 2026', createdAt: 3 },
    { id: 'h-1', ref: 'H1', status: 'completed', completedAt: 100 },
    { id: 'h-2', ref: 'H2', status: 'completed', completedAt: 500 },
    { id: 'h-3', ref: 'H3', status: 'cancelled', updatedAt: 400 },
    { id: 'h-4', ref: 'H4', status: 'completed', completedAt: 300 },
    { id: 'h-5', ref: 'H5', status: 'cancelled', updatedAt: 200 },
  ]
  const sections = selectOverviewSections({ jobs, now })
  assert.equal(sections.primary?.id, 'j-ip')
  assert.deepEqual(
    selectHistoryBookings({ jobs, excludeIds: sections.excludedIds, filter: 'all', limit: 4 }).map((j) => j.id),
    ['h-2', 'h-3', 'h-4', 'h-5'],
  )
  assert.deepEqual(
    selectHistoryBookings({ jobs, excludeIds: sections.excludedIds, filter: 'completed', limit: 4 }).map((j) => j.id),
    ['h-2', 'h-4', 'h-1'],
  )
  assert.deepEqual(
    selectHistoryBookings({ jobs, excludeIds: sections.excludedIds, filter: 'cancelled', limit: 4 }).map((j) => j.id),
    ['h-3', 'h-5'],
  )
})

test('selectOverviewSections integrates cleanly with seeded cust-101 demo dataset', () => {
  const state = buildInitialPlatformState()
  const custJobs = selectJobsForSession(state, { role: 'customer', userId: 'cust-101' })
  const now = new Date('2026-12-21T12:00:00+05:30').getTime()
  const sections = selectOverviewSections({ jobs: custJobs, now })

  assert.equal(sections.primary?.status, 'in_progress')
  assert.equal(sections.activeCount, 2)
  assert.equal(sections.upcomingCount, 1)
  assert.equal(sections.recentHistory.length, 4)

  const seenIds = new Set([
    sections.primary.id,
    ...sections.upcoming.map((j) => j.id),
    ...sections.recentHistory.map((j) => j.id),
  ])
  assert.equal(seenIds.size, 6)
  assert.ok(selectPendingReviewsForCustomer(state, 'cust-101').length >= 1)
})

test('buildAttentionItems orders complaints, follow-up window with expiry, and inline review items', () => {
  assert.deepEqual(buildAttentionItems({}), [])
  assert.deepEqual(INLINE_RATING_LABELS, {
    1: 'Poor',
    2: 'Fair',
    3: 'Good',
    4: 'Very good',
    5: 'Excellent',
  })

  const DAY_MS = 86400000
  const now = new Date(2026, 11, 21, 12, 0).getTime()
  const items = buildAttentionItems({
    openComplaints: [
      { id: 'c1', jobId: 'j1', jobRef: 'PL-101', category: 'Plumbing complaint', description: 'Pipe dripping again', status: 'open' },
    ],
    pendingReviewJobs: [{ id: 'j2', ref: 'AC-204', serviceId: 'ac-services' }],
    repeatEligibleJob: { id: 'j3', ref: 'RO-208', serviceId: 'ro-services', taskLabel: 'Filter check', completedAt: now - 9 * DAY_MS },
    getServiceName: (id) => (id === 'ac-services' ? 'AC Services' : id === 'ro-services' ? 'RO Services' : id),
    warrantyDays: 30,
    now,
  })

  assert.deepEqual(
    items.map((i) => i.kind),
    ['complaint', 'followup', 'review'],
  )
  assert.equal(items[0].meta, 'Open')
  assert.equal(items[0].refLabel, '#PL-101')
  assert.equal(items[1].meta, '21 days remaining')
  assert.equal(items[1].actionLabel, 'Report repeat issue')
  assert.ok(items[1].expiryFormatted)
  assert.equal(items[2].job?.id, 'j2')
  assert.equal(getShortProviderLabel({ specialty: 'AC specialist' }, 'AC Services'), 'AC specialist')
  assert.equal(getShortProviderLabel(null, 'Plumber'), '')
})
