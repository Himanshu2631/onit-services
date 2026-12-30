// Pure IST (Asia/Kolkata) scheduling, 30-day calendar horizon, working-hour slot groups,
// and technician overlap-prevention helpers for the customer booking workflow.

import { checkProviderEligibility, rankEligibleProviders } from './dispatch.js'

export const IST_TIME_ZONE = 'Asia/Kolkata'
export const DEFAULT_BOOKING_HORIZON_DAYS = 30
export const WORKING_HOURS_START = 9
export const WORKING_HOURS_END = 19

export const BOOKING_TIME_SLOTS = Object.freeze([
  { id: 'slot-09-11', group: 'morning', label: '9 AM – 11 AM', startHour: 9, endHour: 11 },
  { id: 'slot-10-12', group: 'morning', label: '10 AM – 12 PM', startHour: 10, endHour: 12 },
  { id: 'slot-11-13', group: 'morning', label: '11 AM – 1 PM', startHour: 11, endHour: 13 },
  { id: 'slot-12-14', group: 'afternoon', label: '12 PM – 2 PM', startHour: 12, endHour: 14 },
  { id: 'slot-13-15', group: 'afternoon', label: '1 PM – 3 PM', startHour: 13, endHour: 15 },
  { id: 'slot-14-16', group: 'afternoon', label: '2 PM – 4 PM', startHour: 14, endHour: 16 },
  { id: 'slot-15-17', group: 'evening', label: '3 PM – 5 PM', startHour: 15, endHour: 17 },
  { id: 'slot-16-18', group: 'evening', label: '4 PM – 6 PM', startHour: 16, endHour: 18 },
  { id: 'slot-17-19', group: 'evening', label: '5 PM – 7 PM', startHour: 17, endHour: 19 },
])

export const TIME_SLOT_GROUPS = Object.freeze([
  { id: 'morning', label: 'MORNING', icon: 'Sunrise' },
  { id: 'afternoon', label: 'AFTERNOON', icon: 'Sun' },
  { id: 'evening', label: 'EVENING', icon: 'Sunset' },
])

const ACTIVE_APPOINTMENT_STATUSES = new Set(['assigned', 'accepted', 'in_progress'])

const MONTH_SHORT_TO_NUM = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
}

const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTH_NAMES_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function pad2(n) {
  return String(n).padStart(2, '0')
}

export function toIsoDate(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`
}

export function parseIsoDate(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim())
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return { year, month, day }
}

export function addDaysToIsoDate(isoDate, offsetDays) {
  const parts = parseIsoDate(isoDate)
  if (!parts) return ''
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + offsetDays))
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
}

export function diffIsoDays(fromIso, toIso) {
  const a = parseIsoDate(fromIso)
  const b = parseIsoDate(toIso)
  if (!a || !b) return 0
  const msA = Date.UTC(a.year, a.month - 1, a.day)
  const msB = Date.UTC(b.year, b.month - 1, b.day)
  return Math.round((msB - msA) / 86400000)
}

/**
 * Returns current calendar date and 24-hour clock in Indian Standard Time (Asia/Kolkata).
 */
export function getIstNowParts(now = Date.now()) {
  const dateObj = now instanceof Date ? now : new Date(now)
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const map = {}
  for (const part of formatter.formatToParts(dateObj)) {
    if (part.type !== 'literal') map[part.type] = part.value
  }
  const year = Number(map.year)
  const month = Number(map.month)
  const day = Number(map.day)
  const rawHour = Number(map.hour)
  const hour = rawHour === 24 ? 0 : rawHour
  const minute = Number(map.minute)
  return {
    year,
    month,
    day,
    hour,
    minute,
    isoDate: toIsoDate(year, month, day),
  }
}

/**
 * Formats YYYY-MM-DD as "28 Dec 2026" matching existing OniT booking records.
 */
export function formatBookingDateLabel(isoDate) {
  const parts = parseIsoDate(isoDate)
  if (!parts) return ''
  return `${parts.day} ${MONTH_NAMES_SHORT[parts.month - 1]} ${parts.year}`
}

/**
 * Formats YYYY-MM-DD as compact "28 Dec" for tight card subtitles.
 */
export function formatCompactDateLabel(isoDate) {
  const parts = parseIsoDate(isoDate)
  if (!parts) return ''
  return `${parts.day} ${MONTH_NAMES_SHORT[parts.month - 1]}`
}

export function formatMonthYearHeading(year, month) {
  return `${MONTH_NAMES_LONG[month - 1]} ${year}`
}

export function parseBookingDateToIso(dateStr, now = Date.now()) {
  const raw = String(dateStr || '').trim()
  if (!raw) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  const lower = raw.toLowerCase()
  const istToday = getIstNowParts(now).isoDate
  if (lower === 'today') return istToday
  if (lower === 'tomorrow') return addDaysToIsoDate(istToday, 1)
  if (lower === 'day after tomorrow') return addDaysToIsoDate(istToday, 2)

  const m = /^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/.exec(raw)
  if (m) {
    const day = Number(m[1])
    const monthNum = MONTH_SHORT_TO_NUM[m[2].slice(0, 3).toLowerCase()]
    const year = Number(m[3])
    if (monthNum && day >= 1 && day <= 31) {
      return toIsoDate(year, monthNum, day)
    }
  }
  return ''
}

function to24Hour(hourNum, ampm) {
  const h = Number(hourNum)
  const suffix = String(ampm || '').toLowerCase()
  if (suffix === 'pm' && h < 12) return h + 12
  if (suffix === 'am' && h === 12) return 0
  return h
}

export function parseSlotWindow(slotLabel) {
  const raw = String(slotLabel || '').trim()
  const matchedPreset = BOOKING_TIME_SLOTS.find(
    (s) => s.label.toLowerCase() === raw.toLowerCase(),
  )
  if (matchedPreset) {
    return { startHour: matchedPreset.startHour, endHour: matchedPreset.endHour }
  }
  const m = /(\d{1,2})\s*(am|pm)\s*[–-]\s*(\d{1,2})\s*(am|pm)/i.exec(raw)
  if (!m) return null
  return {
    startHour: to24Hour(m[1], m[2]),
    endHour: to24Hour(m[3], m[4]),
  }
}

export function doSlotWindowsOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd
}

export function isProviderBusyInSlot(providerId, targetIsoDate, targetWindow, jobs = [], now = Date.now()) {
  if (!providerId || !targetIsoDate || !targetWindow) return false
  return jobs.some((job) => {
    if (job.assignedProviderId !== providerId) return false
    if (!ACTIVE_APPOINTMENT_STATUSES.has(job.status)) return false
    const jobIso = parseBookingDateToIso(job.scheduledDate, now)
    if (!jobIso || jobIso !== targetIsoDate) return false
    const jobWin = parseSlotWindow(job.scheduledSlot)
    if (!jobWin) return false
    return doSlotWindowsOverlap(targetWindow.startHour, targetWindow.endHour, jobWin.startHour, jobWin.endHour)
  })
}

export function getServiceDurationHours(service, task) {
  const rawMinutes = Number(task?.durationMinutes)
  if (Number.isFinite(rawMinutes) && rawMinutes > 0) return rawMinutes / 60
  const raw = Number(task?.durationHours ?? service?.durationHours)
  if (Number.isFinite(raw) && raw > 0) return raw
  return 2
}

/**
 * Evaluates all configured time slots for a target IST date, service, location, and live jobs.
 * Distinguishes: 'available', 'booked' (eligible pros exist but all busy in slot), and 'elapsed'.
 */
export function evaluateSlotsForDate({
  isoDate,
  service,
  task,
  pincode,
  areaIndex,
  providers = [],
  jobs = [],
  now = Date.now(),
  slotsConfig = BOOKING_TIME_SLOTS,
  maxAdvanceDays = DEFAULT_BOOKING_HORIZON_DAYS,
}) {
  const istNow = getIstNowParts(now)
  const dayDiff = diffIsoDays(istNow.isoDate, isoDate)
  const outOfRange = !parseIsoDate(isoDate) || dayDiff < 0 || dayDiff > maxAdvanceDays
  const isToday = isoDate === istNow.isoDate
  const durationHours = getServiceDurationHours(service, task)

  const draftJob = {
    serviceId: service?.id || '',
    pincode: pincode || '',
    areaIndex,
    rejectedByProviderIds: [],
  }

  const baseEligiblePros = service?.id
    ? providers.filter((p) => checkProviderEligibility(p, draftJob, jobs).eligible)
    : []

  return slotsConfig.map((slot) => {
    const effectiveEnd = Math.max(slot.endHour, slot.startHour + durationHours)
    const outsideWorkingHours =
      slot.startHour < WORKING_HOURS_START || effectiveEnd > WORKING_HOURS_END
    const elapsed = outOfRange || outsideWorkingHours || (isToday && istNow.hour >= slot.startHour)

    if (elapsed) {
      return {
        ...slot,
        status: 'elapsed',
        available: false,
        booked: false,
        eligibleCount: 0,
        reason: outOfRange ? 'Date outside booking window' : 'Time window passed',
      }
    }

    const window = { startHour: slot.startHour, endHour: effectiveEnd }
    const freeEligiblePros = baseEligiblePros.filter(
      (p) => !isProviderBusyInSlot(p.id, isoDate, window, jobs, now),
    )

    // If base eligible technicians exist for this area/service but ALL are busy in this slot, mark Booked.
    // If zero base eligible technicians exist at all, preserve unassigned request workflow.
    const allBusy = baseEligiblePros.length > 0 && freeEligiblePros.length === 0

    return {
      ...slot,
      status: allBusy ? 'booked' : 'available',
      available: !allBusy,
      booked: allBusy,
      eligibleCount: freeEligiblePros.length,
      reason: allBusy ? 'Fully booked' : '',
    }
  })
}

export function isDateBookable(params) {
  return evaluateSlotsForDate(params).some((s) => s.available)
}

export function findNextAvailableDate({
  startIsoDate,
  service,
  task,
  pincode,
  areaIndex,
  providers = [],
  jobs = [],
  now = Date.now(),
  maxAdvanceDays = DEFAULT_BOOKING_HORIZON_DAYS,
}) {
  const istToday = getIstNowParts(now).isoDate
  const startOffset = Math.max(0, diffIsoDays(istToday, startIsoDate || istToday))
  for (let offset = startOffset; offset <= maxAdvanceDays; offset++) {
    const candidate = addDaysToIsoDate(istToday, offset)
    if (
      isDateBookable({
        isoDate: candidate,
        service,
        task,
        pincode,
        areaIndex,
        providers,
        jobs,
        now,
        maxAdvanceDays,
      })
    ) {
      return candidate
    }
  }
  return ''
}

export function selectAutoAssignedProvider({
  providers = [],
  jobDraft,
  jobs = [],
  scheduledDate,
  scheduledSlot,
  now = Date.now(),
}) {
  const ranked = rankEligibleProviders(providers, jobDraft, jobs)
  const targetIso = parseBookingDateToIso(scheduledDate, now)
  const targetWindow = parseSlotWindow(scheduledSlot)
  if (!targetIso || !targetWindow) return ranked[0] || null
  return (
    ranked.find(
      ({ provider }) => !isProviderBusyInSlot(provider.id, targetIso, targetWindow, jobs, now),
    ) || null
  )
}

/**
 * Builds 7-column calendar cells (Sun..Sat) for the given year & month (1..12).
 */
export function buildCalendarMonthGrid(year, month) {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells = []
  for (let i = 0; i < firstWeekday; i++) {
    cells.push(null)
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      day,
      isoDate: toIsoDate(year, month, day),
    })
  }
  return cells
}
