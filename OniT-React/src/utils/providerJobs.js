// Pure helpers for the redesigned Partner Dashboard My Jobs page.
// Reuses existing catalog, status lifecycle, privacy rules, and earnings values.
// Never invents addresses, travel distances, GPS positions, or unauthorized actions.

import { areas, getServiceById } from '../data/catalog.js'
import { parseLocalCalendarDay } from './customerOverview.js'
import { resolveProviderJobEarnings } from './providerEarnings.js'

const DAY_MS = 86400000

export const JOB_STATUS_META = Object.freeze({
  assigned: { key: 'assigned', label: 'Assigned', tone: 'blue' },
  accepted: { key: 'accepted', label: 'Accepted', tone: 'mint' },
  in_progress: { key: 'in_progress', label: 'In progress', tone: 'cyan' },
  completed: { key: 'completed', label: 'Completed', tone: 'green' },
  cancelled: { key: 'cancelled', label: 'Cancelled', tone: 'red' },
})

export function getJobSourceLabel(source) {
  if (source === 'client') return 'Corporate'
  if (source === 'oem') return 'OEM'
  return 'Customer'
}

export function getJobStatusMeta(status) {
  return (
    JOB_STATUS_META[status] || {
      key: status || 'assigned',
      label: String(status || 'Assigned').replace(/_/g, ' '),
      tone: 'muted',
    }
  )
}

export function toLocalDateKey(date) {
  const d = date instanceof Date ? date : new Date(date)
  if (!Number.isFinite(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseSlotStartMinutes(slotStr) {
  if (!slotStr || typeof slotStr !== 'string') return 9 * 60
  const m = slotStr.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i)
  if (!m) return 9 * 60
  let hr = Number(m[1])
  const min = Number(m[2] || 0)
  const ampm = m[3].toLowerCase()
  if (ampm === 'pm' && hr < 12) hr += 12
  if (ampm === 'am' && hr === 12) hr = 0
  return hr * 60 + min
}

export function parseSlotEndMinutes(slotStr) {
  if (!slotStr || typeof slotStr !== 'string') return 11 * 60
  const parts = slotStr.split(/[-–]/)
  if (parts.length < 2) return parseSlotStartMinutes(slotStr) + 120
  return parseSlotStartMinutes(parts[1])
}

export function getScheduledTimestamp(job) {
  const calDay = parseLocalCalendarDay(job?.scheduledDate)
  if (!calDay) return null
  const startMin = parseSlotStartMinutes(job?.scheduledSlot)
  return new Date(
    calDay.getFullYear(),
    calDay.getMonth(),
    calDay.getDate(),
    Math.floor(startMin / 60),
    startMin % 60,
  ).getTime()
}

export function getScheduledEndTimestamp(job) {
  const calDay = parseLocalCalendarDay(job?.scheduledDate)
  if (!calDay) return null
  const endMin = parseSlotEndMinutes(job?.scheduledSlot)
  return new Date(
    calDay.getFullYear(),
    calDay.getMonth(),
    calDay.getDate(),
    Math.floor(endMin / 60),
    endMin % 60,
  ).getTime()
}

export function formatLongDateLabel(dateKey) {
  if (!dateKey) return ''
  const [y, m, d] = dateKey.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export function formatMonthYear(date) {
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

export function getWeekStartMonday(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = (d.getDay() + 6) % 7 // Monday = 0
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - offset)
}

export function getAuthorizedLocationText(job) {
  const acceptedOrLater = ['accepted', 'in_progress', 'completed'].includes(job?.status)
  const areaName = Number.isInteger(job?.areaIndex) ? areas[job.areaIndex] || 'Service area' : 'Service area'
  if (!acceptedOrLater) {
    return `${areaName} · ${job?.pincode || ''}`.trim()
  }
  return job?.siteLabel
    ? `${job.siteLabel}`
    : `${areaName} · ${job?.pincode || ''}`.trim()
}

export function enrichProviderJobs({ jobs = [], earnings = [], providerId, provider = null, now = Date.now() } = {}) {
  if (!providerId) return []
  const earnByJob = new Map()
  for (const e of Array.isArray(earnings) ? earnings : []) {
    if (e?.providerId === providerId && e.jobId) earnByJob.set(e.jobId, e)
  }

  return (Array.isArray(jobs) ? jobs : [])
    .filter((j) => j && j.assignedProviderId === providerId)
    .map((job) => {
      const svc = getServiceById(job.serviceId)
      const serviceName = svc?.name || job.serviceId || 'Service'
      const calDay = parseLocalCalendarDay(job.scheduledDate)
      const dateKey = calDay ? toLocalDateKey(calDay) : ''
      const scheduledStartMs = getScheduledTimestamp(job)
      const scheduledEndMs = getScheduledEndTimestamp(job)
      const isPastSlot =
        ['assigned', 'accepted'].includes(job.status) &&
        scheduledEndMs !== null &&
        scheduledEndMs < now
      const acceptedOrLater = ['accepted', 'in_progress', 'completed'].includes(job.status)
      const areaName = Number.isInteger(job.areaIndex) ? areas[job.areaIndex] || '' : ''
      const earning = earnByJob.get(job.id) || null
      const earningsInfo = resolveProviderJobEarnings(job, { earning, provider })
      const estimatedEarnings = earningsInfo.amount

      return {
        ...job,
        serviceName,
        sourceLabel: getJobSourceLabel(job.source),
        statusMeta: getJobStatusMeta(job.status),
        dateKey,
        scheduledStartMs,
        scheduledEndMs,
        isPastSlot,
        acceptedOrLater,
        areaName,
        locationText: getAuthorizedLocationText(job),
        earning,
        earningsInfo,
        estimatedEarnings,
        searchHaystack: [
          job.ref,
          job.id,
          serviceName,
          job.taskLabel,
          job.serviceType,
          areaName,
          job.pincode,
          acceptedOrLater ? job.siteLabel : '',
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })
}

export function buildWeekDays(weekStartDate, enrichedJobs = [], todayKey = toLocalDateKey(new Date())) {
  const start = new Date(
    weekStartDate.getFullYear(),
    weekStartDate.getMonth(),
    weekStartDate.getDate(),
  )
  const countsByDate = new Map()
  const assignedByDate = new Map()

  for (const job of Array.isArray(enrichedJobs) ? enrichedJobs : []) {
    if (!job?.dateKey || job.status === 'cancelled') continue
    if (job.status === 'assigned') {
      assignedByDate.set(job.dateKey, (assignedByDate.get(job.dateKey) || 0) + 1)
    } else {
      countsByDate.set(job.dateKey, (countsByDate.get(job.dateKey) || 0) + 1)
    }
  }

  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const key = toLocalDateKey(dt)
    const confirmedCount = countsByDate.get(key) || 0
    const assignedCount = assignedByDate.get(key) || 0
    return {
      key,
      date: dt,
      weekday: dt.toLocaleDateString('en-IN', { weekday: 'short' }),
      dayNum: dt.getDate(),
      isToday: key === todayKey,
      confirmedCount,
      assignedCount,
      totalCount: confirmedCount + assignedCount,
    }
  })
}

// Prioritises: 1. in_progress, 2. nearest accepted appointment.
// NEVER promotes unaccepted (assigned) requests as confirmed appointments.
export function selectFeaturedJob(enrichedJobs = [], { selectedDateKey = '' } = {}) {
  const eligible = (Array.isArray(enrichedJobs) ? enrichedJobs : []).filter((j) => {
    if (!j || !['in_progress', 'accepted'].includes(j.status)) return false
    if (selectedDateKey && j.dateKey !== selectedDateKey) return false
    return true
  })

  const inProgress = eligible
    .filter((j) => j.status === 'in_progress')
    .sort((a, b) => (a.scheduledStartMs ?? 0) - (b.scheduledStartMs ?? 0))
  if (inProgress.length > 0) return inProgress[0]

  const accepted = eligible
    .filter((j) => j.status === 'accepted')
    .sort(
      (a, b) =>
        (a.scheduledStartMs ?? Number.MAX_SAFE_INTEGER) -
        (b.scheduledStartMs ?? Number.MAX_SAFE_INTEGER),
    )
  return accepted[0] || null
}

export function computeJobStatusCounts(enrichedJobs = []) {
  const list = Array.isArray(enrichedJobs) ? enrichedJobs : []
  return {
    all: list.length,
    assigned: list.filter((j) => j.status === 'assigned').length,
    accepted: list.filter((j) => j.status === 'accepted').length,
    in_progress: list.filter((j) => j.status === 'in_progress').length,
    completed: list.filter((j) => j.status === 'completed').length,
    cancelled: list.filter((j) => j.status === 'cancelled').length,
  }
}

export function filterAndSortProviderJobs(
  enrichedJobs = [],
  {
    selectedDateKey = '',
    statusFilter = 'all',
    serviceFilter = 'all',
    sourceFilter = 'all',
    search = '',
    sortBy = 'scheduled',
  } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  const filtered = (Array.isArray(enrichedJobs) ? enrichedJobs : []).filter((j) => {
    if (selectedDateKey && j.dateKey !== selectedDateKey) return false
    if (statusFilter !== 'all' && j.status !== statusFilter) return false
    if (serviceFilter !== 'all' && j.serviceId !== serviceFilter) return false
    if (sourceFilter !== 'all' && j.source !== sourceFilter) return false
    if (q && !j.searchHaystack.includes(q)) return false
    return true
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'newest') return (b.createdAt || b.updatedAt || 0) - (a.createdAt || a.updatedAt || 0)
    if (sortBy === 'oldest') return (a.createdAt || a.updatedAt || 0) - (b.createdAt || b.updatedAt || 0)
    // Default: scheduled time (upcoming active first, then chronological)
    const sa = a.scheduledStartMs ?? 0
    const sb = b.scheduledStartMs ?? 0
    return sb - sa
  })
}

export function buildHeaderScheduleSummary(enrichedJobs = [], todayKey = toLocalDateKey(new Date())) {
  const todayConfirmed = (Array.isArray(enrichedJobs) ? enrichedJobs : []).filter(
    (j) => j.dateKey === todayKey && ['accepted', 'in_progress'].includes(j.status),
  ).length
  const todayAssigned = (Array.isArray(enrichedJobs) ? enrichedJobs : []).filter(
    (j) => j.dateKey === todayKey && j.status === 'assigned',
  ).length

  if (todayConfirmed === 0 && todayAssigned === 0) {
    return 'No confirmed jobs scheduled for today.'
  }
  const parts = []
  if (todayConfirmed > 0) {
    parts.push(`${todayConfirmed} confirmed ${todayConfirmed === 1 ? 'job' : 'jobs'} today`)
  }
  if (todayAssigned > 0) {
    parts.push(`${todayAssigned} awaiting acceptance`)
  }
  return `You have ${parts.join(' and ')}.`
}

export function findNextAppointmentDate(enrichedJobs = [], todayKey = toLocalDateKey(new Date())) {
  const future = (Array.isArray(enrichedJobs) ? enrichedJobs : [])
    .filter((j) => ['accepted', 'in_progress'].includes(j.status) && j.dateKey && j.dateKey >= todayKey)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
  return future[0]?.dateKey || ''
}

export function shiftWeek(weekStartDate, deltaWeeks) {
  return new Date(
    weekStartDate.getFullYear(),
    weekStartDate.getMonth(),
    weekStartDate.getDate() + deltaWeeks * 7,
  )
}

export { DAY_MS }
