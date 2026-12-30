import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addDaysToIsoDate,
  BOOKING_TIME_SLOTS,
  buildCalendarMonthGrid,
  diffIsoDays,
  doSlotWindowsOverlap,
  evaluateSlotsForDate,
  findNextAvailableDate,
  formatBookingDateLabel,
  getIstNowParts,
  parseBookingDateToIso,
  selectAutoAssignedProvider,
} from '../src/utils/scheduling.js'

test('IST date helpers handle month-end, leap-year, and year-end transitions accurately', () => {
  // 2026-12-28 23:45 UTC === 2026-12-29 05:15 IST
  const lateUtc = Date.parse('2026-12-28T23:45:00Z')
  const ist = getIstNowParts(lateUtc)
  assert.equal(ist.isoDate, '2026-12-29')
  assert.equal(ist.hour, 5)

  // Year-end boundary
  assert.equal(addDaysToIsoDate('2026-12-30', 2), '2027-01-01')
  assert.equal(addDaysToIsoDate('2026-12-31', 1), '2027-01-01')
  assert.equal(formatBookingDateLabel('2027-01-01'), '1 Jan 2027')
  assert.equal(parseBookingDateToIso('1 Jan 2027'), '2027-01-01')

  // Month-end & leap year boundaries
  assert.equal(addDaysToIsoDate('2026-01-31', 1), '2026-02-01')
  assert.equal(addDaysToIsoDate('2026-02-28', 1), '2026-03-01')
  assert.equal(addDaysToIsoDate('2024-02-28', 1), '2024-02-29')
  assert.equal(diffIsoDays('2026-12-28', '2027-01-27'), 30)

  const decGrid = buildCalendarMonthGrid(2026, 12)
  assert.equal(decGrid.filter(Boolean).length, 31)
})

test('evaluateSlotsForDate hides/disables elapsed slots on Today in IST and keeps future dates open', () => {
  // 13:15 IST on 2026-12-29
  const nowIst1315 = Date.parse('2026-12-29T13:15:00+05:30')
  const todaySlots = evaluateSlotsForDate({
    isoDate: '2026-12-29',
    service: { id: 'ac-services' },
    pincode: '201014',
    areaIndex: 0,
    providers: [],
    jobs: [],
    now: nowIst1315,
  })
  assert.equal(todaySlots.length, 9)
  assert.equal(todaySlots.find((s) => s.id === 'slot-09-11').status, 'elapsed')
  assert.equal(todaySlots.find((s) => s.id === 'slot-13-15').status, 'elapsed')
  assert.equal(todaySlots.find((s) => s.id === 'slot-14-16').available, true)
  assert.equal(todaySlots.find((s) => s.id === 'slot-17-19').available, true)

  const tomorrowSlots = evaluateSlotsForDate({
    isoDate: '2026-12-30',
    service: { id: 'ac-services' },
    pincode: '201014',
    areaIndex: 0,
    providers: [],
    jobs: [],
    now: nowIst1315,
  })
  assert.equal(tomorrowSlots.every((s) => s.available), true)
})

test('Overlapping appointments block double-booking same technician and mark fully booked slots', () => {
  assert.equal(doSlotWindowsOverlap(9, 11, 10, 12), true)
  assert.equal(doSlotWindowsOverlap(10, 12, 11, 13), true)
  assert.equal(doSlotWindowsOverlap(10, 12, 12, 14), false)

  const now = Date.parse('2026-12-28T09:00:00+05:30')
  const providers = [
    {
      id: 'p1',
      name: 'Tech One',
      skills: ['ac-services'],
      pincodes: ['201014'],
      availability: 'available',
      baseOpenJobs: 0,
      maxOpenJobs: 4,
    },
  ]
  const jobs = [
    {
      id: 'j1',
      assignedProviderId: 'p1',
      status: 'assigned',
      scheduledDate: '30 Dec 2026',
      scheduledSlot: '10 AM – 12 PM',
    },
  ]

  const slots = evaluateSlotsForDate({
    isoDate: '2026-12-30',
    service: { id: 'ac-services' },
    pincode: '201014',
    areaIndex: 0,
    providers,
    jobs,
    now,
  })
  // 9-11, 10-12, 11-1 all overlap 10-12 and must be marked booked
  assert.equal(slots.find((s) => s.id === 'slot-09-11').booked, true)
  assert.equal(slots.find((s) => s.id === 'slot-10-12').booked, true)
  assert.equal(slots.find((s) => s.id === 'slot-11-13').booked, true)
  // 12-2 does not overlap and remains available
  assert.equal(slots.find((s) => s.id === 'slot-12-14').available, true)
})

test('Service duration outside working hours is rejected and auto-assign skips busy technicians', () => {
  const now = Date.parse('2026-12-28T08:00:00+05:30')
  const slots3h = evaluateSlotsForDate({
    isoDate: '2026-12-29',
    service: { id: 'ac-services' },
    task: { id: 'ac-install', durationHours: 3 },
    pincode: '201014',
    areaIndex: 0,
    providers: [],
    jobs: [],
    now,
  })
  // 5 PM + 3h = 8 PM (> 7 PM working hours end)
  assert.equal(slots3h.find((s) => s.id === 'slot-17-19').available, false)
  assert.equal(slots3h.find((s) => s.id === 'slot-16-18').available, true)

  const providers = [
    { id: 'p1', name: 'Busy Tech', skills: ['ac-services'], pincodes: ['201014'], availability: 'available', baseOpenJobs: 0, maxOpenJobs: 4, distanceByArea: { 0: 1 } },
    { id: 'p2', name: 'Free Tech', skills: ['ac-services'], pincodes: ['201014'], availability: 'available', baseOpenJobs: 0, maxOpenJobs: 4, distanceByArea: { 0: 3 } },
  ]
  const jobs = [
    { id: 'j1', assignedProviderId: 'p1', status: 'accepted', scheduledDate: '2 Jan 2027', scheduledSlot: '10 AM – 12 PM' },
  ]
  const picked = selectAutoAssignedProvider({
    providers,
    jobDraft: { serviceId: 'ac-services', pincode: '201014', areaIndex: 0, rejectedByProviderIds: [] },
    jobs,
    scheduledDate: '2 Jan 2027',
    scheduledSlot: '11 AM – 1 PM',
    now,
  })
  assert.equal(picked?.provider.id, 'p2')
})

test('findNextAvailableDate skips elapsed/booked days within 30-day horizon', () => {
  // 18:00 IST on 2026-12-31 -> all today slots elapsed, next available is 2027-01-01
  const nyeEvening = Date.parse('2026-12-31T18:00:00+05:30')
  const nextIso = findNextAvailableDate({
    startIsoDate: '2026-12-31',
    service: { id: 'ac-services' },
    pincode: '201014',
    areaIndex: 0,
    providers: [],
    jobs: [],
    now: nyeEvening,
    maxAdvanceDays: 30,
  })
  assert.equal(nextIso, '2027-01-01')
  assert.equal(BOOKING_TIME_SLOTS.length, 9)
})
