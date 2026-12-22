// Pure helpers for the redesigned Partner Dashboard Job Requests page.
// Reuses providerJobs, catalog, and DECLINE_REASONS — zero invented scores or fake data.
// Strictly protects customer PII prior to job acceptance.

import { areas, getServiceById } from '../data/catalog.js'
import { DECLINE_REASONS } from './providerAnalytics.js'
import { resolveProviderJobEarnings } from './providerEarnings.js'
import {
  getJobSourceLabel,
  getScheduledEndTimestamp,
  getScheduledTimestamp,
  parseSlotStartMinutes,
  toLocalDateKey,
} from './providerJobs.js'
import { parseLocalCalendarDay } from './customerOverview.js'

export { DECLINE_REASONS, getJobSourceLabel }

export function formatRelativeDayBadge(dateKey, todayKey = toLocalDateKey(new Date())) {
  if (!dateKey || !todayKey) return ''
  if (dateKey === todayKey) return 'Today'
  const [ty, tm, td] = todayKey.split('-').map(Number)
  const tomorrowKey = toLocalDateKey(new Date(ty, tm - 1, td + 1))
  if (dateKey === tomorrowKey) return 'Tomorrow'
  return ''
}

// Strict half-open interval overlap check: adjacent slots (end === start) do NOT overlap.
export function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
  if (
    !Number.isFinite(aStart) ||
    !Number.isFinite(aEnd) ||
    !Number.isFinite(bStart) ||
    !Number.isFinite(bEnd)
  ) {
    return false
  }
  return aStart < bEnd && bStart < aEnd
}

export function findScheduleConflicts(candidateJob, confirmedJobs = []) {
  const cStart = getScheduledTimestamp(candidateJob)
  const cEnd = getScheduledEndTimestamp(candidateJob)
  if (!Number.isFinite(cStart) || !Number.isFinite(cEnd)) {
    return { known: false, conflicts: [] }
  }

  const conflicts = []
  for (const job of Array.isArray(confirmedJobs) ? confirmedJobs : []) {
    if (!job || job.id === candidateJob?.id) continue
    if (!['accepted', 'in_progress'].includes(job.status)) continue
    const eStart = getScheduledTimestamp(job)
    const eEnd = getScheduledEndTimestamp(job)
    if (!Number.isFinite(eStart) || !Number.isFinite(eEnd)) continue
    if (intervalsOverlap(cStart, cEnd, eStart, eEnd)) {
      conflicts.push(job)
    }
  }
  return { known: true, conflicts }
}

// Builds strictly privacy-safe incoming request records (zero customer name/phone/email/street address).
export function enrichIncomingRequests({
  jobs = [],
  provider,
  pincodeCoverage = [],
  todayKey = toLocalDateKey(new Date()),
} = {}) {
  if (!provider?.id) return []
  const covMap = new Map(
    (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).map((c) => [c.pincode, c]),
  )
  const providerSkills = new Set(Array.isArray(provider.skills) ? provider.skills : [])
  const providerPins = new Set(Array.isArray(provider.pincodes) ? provider.pincodes : [])

  const confirmedJobs = (Array.isArray(jobs) ? jobs : []).filter(
    (j) =>
      j &&
      j.assignedProviderId === provider.id &&
      ['accepted', 'in_progress'].includes(j.status),
  )

  return (Array.isArray(jobs) ? jobs : [])
    .filter((j) => j && j.assignedProviderId === provider.id && j.status === 'assigned')
    .map((job) => {
      const svc = getServiceById(job.serviceId)
      const serviceName = svc?.name || job.serviceId || 'Service'
      const cov = covMap.get(job.pincode) || null
      const locality =
        cov?.areaName ||
        (Number.isInteger(job.areaIndex) ? areas[job.areaIndex] || '' : '') ||
        'Service area'
      const city = cov?.city || ''
      const calDay = parseLocalCalendarDay(job.scheduledDate)
      const dateKey = calDay ? toLocalDateKey(calDay) : ''
      const relativeDay = formatRelativeDayBadge(dateKey, todayKey)
      const scheduledStartMs = getScheduledTimestamp(job)
      const scheduleCheck = findScheduleConflicts(job, confirmedJobs)

      const skillMatches = providerSkills.has(job.serviceId)
      const areaMatches = providerPins.has(job.pincode)

      const matchChecks = []
      if (skillMatches) {
        matchChecks.push({ key: 'skill', label: 'Matches your registered skills' })
      }
      if (areaMatches) {
        matchChecks.push({ key: 'area', label: 'Within your selected service area' })
      }
      if (scheduleCheck.known && scheduleCheck.conflicts.length === 0) {
        matchChecks.push({ key: 'schedule', label: 'No overlapping confirmed appointments' })
      }

      const earningsInfo = resolveProviderJobEarnings(job, { provider })

      // Explicitly strip restricted customer fields from pre-acceptance DTO
      return {
        id: job.id,
        ref: job.ref,
        serviceId: job.serviceId,
        serviceName,
        taskLabel: job.taskLabel || serviceName,
        source: job.source || 'customer',
        sourceLabel: getJobSourceLabel(job.source),
        priority: job.priority || 'Medium',
        locality,
        city,
        pincode: job.pincode || '',
        scheduledDate: job.scheduledDate || '',
        scheduledSlot: job.scheduledSlot || '',
        dateKey,
        relativeDay,
        scheduledStartMs,
        earningsInfo,
        estimatedEarnings: earningsInfo.amount,
        // Only expose task label/work description, never customer contact info
        publicWorkDesc: job.taskLabel || '',
        createdAt: job.createdAt || 0,
        scheduleCheck,
        skillMatches,
        areaMatches,
        matchChecks,
        checklist: (Array.isArray(svc?.tasks) ? svc.tasks : []).map((t) => t.name),
      }
    })
}

export function selectTodaysConfirmedSchedule({
  jobs = [],
  providerId,
  pincodeCoverage = [],
  todayKey = toLocalDateKey(new Date()),
} = {}) {
  if (!providerId) return []
  const covMap = new Map(
    (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).map((c) => [c.pincode, c]),
  )

  return (Array.isArray(jobs) ? jobs : [])
    .filter((j) => {
      if (!j || j.assignedProviderId !== providerId) return false
      if (!['accepted', 'in_progress'].includes(j.status)) return false
      const calDay = parseLocalCalendarDay(j.scheduledDate)
      return calDay ? toLocalDateKey(calDay) === todayKey : false
    })
    .map((j) => {
      const cov = covMap.get(j.pincode) || null
      return {
        id: j.id,
        ref: j.ref,
        serviceId: j.serviceId,
        serviceName: getServiceById(j.serviceId)?.name || j.serviceId,
        taskLabel: j.taskLabel,
        status: j.status,
        scheduledSlot: j.scheduledSlot || '',
        locality: cov?.areaName || (Number.isInteger(j.areaIndex) ? areas[j.areaIndex] || '' : '') || j.pincode,
        startMinutes: parseSlotStartMinutes(j.scheduledSlot),
      }
    })
    .sort((a, b) => a.startMinutes - b.startMinutes)
}

export function filterAndSortIncomingRequests(
  items = [],
  { serviceFilter = 'all', sourceFilter = 'all', priorityFilter = 'all', sortBy = 'earliest' } = {},
) {
  const filtered = (Array.isArray(items) ? items : []).filter((r) => {
    if (serviceFilter !== 'all' && r.serviceId !== serviceFilter) return false
    if (sourceFilter !== 'all' && r.source !== sourceFilter) return false
    if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false
    return true
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'earnings') return (b.estimatedEarnings ?? -1) - (a.estimatedEarnings ?? -1)
    if (sortBy === 'newest') return (b.createdAt || 0) - (a.createdAt || 0)
    return (a.scheduledStartMs ?? Number.MAX_SAFE_INTEGER) - (b.scheduledStartMs ?? Number.MAX_SAFE_INTEGER)
  })
}
