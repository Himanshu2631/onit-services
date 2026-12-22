// Pure helpers for the redesigned Customer Dashboard Overview (Pass 2).
// Reuses existing workflow prioritization and booking eligibility helpers —
// never duplicates business logic or hardcodes customer records.

import { warrantyDays as DEFAULT_WARRANTY_DAYS } from '../data/catalog.js'
import { selectPrimaryAndUpcomingJobs } from './workflow.js'

const DAY_MS = 86400000

export const OVERVIEW_PROGRESS_STEPS = Object.freeze([
  { key: 'requested', label: 'Requested' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
])

export const INLINE_RATING_LABELS = Object.freeze({
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very good',
  5: 'Excellent',
})

const STATUS_BANNER_LABELS = Object.freeze({
  requested: 'REQUEST RECEIVED',
  under_review: 'UNDER REVIEW',
  assigned: 'PROFESSIONAL ASSIGNED',
  accepted: 'APPOINTMENT CONFIRMED',
  in_progress: 'SERVICE IN PROGRESS',
  completed: 'SERVICE COMPLETED',
  cancelled: 'BOOKING CANCELLED',
})

export function getStatusBannerLabel(status) {
  return STATUS_BANNER_LABELS[status] || String(status || 'ACTIVE SERVICE').toUpperCase()
}

export function getTimeBasedGreeting(date = new Date()) {
  const hour = date instanceof Date ? date.getHours() : new Date(date).getHours()
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function getFirstName(fullName) {
  const clean = String(fullName || '').trim()
  if (!clean) return 'there'
  return clean.split(/\s+/)[0]
}

export function parseLocalCalendarDay(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null
  const trimmed = dateStr.trim()
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]))
  }
  const parsed = Date.parse(trimmed)
  if (!Number.isFinite(parsed)) return null
  const d = new Date(parsed)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function toLocalDateKey(date) {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addLocalDays(date, days) {
  const d = date instanceof Date ? date : new Date(date)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
}

export function startOfWeekMonday(date) {
  const d = date instanceof Date ? date : new Date(date)
  const local = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dow = local.getDay() // 0 = Sun, 1 = Mon ...
  const diff = dow === 0 ? -6 : 1 - dow
  return addLocalDays(local, diff)
}

export function getWeekDays(weekStart, now = Date.now()) {
  const start = startOfWeekMonday(weekStart)
  const todayKey = toLocalDateKey(now)
  return Array.from({ length: 7 }, (_, idx) => {
    const date = addLocalDays(start, idx)
    const key = toLocalDateKey(date)
    return {
      key,
      date,
      weekday: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      dayNum: date.getDate(),
      isToday: key === todayKey,
    }
  })
}

export function formatWeekMonthLabel(weekStart) {
  const start = startOfWeekMonday(weekStart)
  const end = addLocalDays(start, 6)
  const startMonth = start.toLocaleDateString('en-IN', { month: 'long' })
  const endMonth = end.toLocaleDateString('en-IN', { month: 'long' })
  const startYear = start.getFullYear()
  const endYear = end.getFullYear()
  if (startYear !== endYear) {
    const sShort = start.toLocaleDateString('en-IN', { month: 'short' })
    const eShort = end.toLocaleDateString('en-IN', { month: 'short' })
    return `${sShort} ${startYear} – ${eShort} ${endYear}`
  }
  if (startMonth !== endMonth) {
    const sShort = start.toLocaleDateString('en-IN', { month: 'short' })
    const eShort = end.toLocaleDateString('en-IN', { month: 'short' })
    return `${sShort} – ${eShort} ${startYear}`
  }
  return `${startMonth} ${startYear}`
}

export function formatSelectedDayHeading(dateOrKey) {
  const date = typeof dateOrKey === 'string' ? parseLocalCalendarDay(dateOrKey) : dateOrKey
  if (!date) return ''
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function parseTimeTokenToMinutes(token) {
  if (!token) return null
  const m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(token.trim())
  if (!m) return null
  let hour = Number(m[1])
  const min = Number(m[2] || 0)
  const period = m[3].toLowerCase()
  if (hour < 1 || hour > 12 || min < 0 || min > 59) return null
  if (period === 'am') {
    if (hour === 12) hour = 0
  } else if (hour !== 12) {
    hour += 12
  }
  return hour * 60 + min
}

export function parseSlotStartMinutes(slotStr) {
  if (!slotStr || typeof slotStr !== 'string') return null
  const parts = slotStr.split(/[–-]|(?:\bto\b)/i)
  return parseTimeTokenToMinutes(parts[0])
}

export function parseSlotEndMinutes(slotStr) {
  if (!slotStr || typeof slotStr !== 'string') return null
  const parts = slotStr.split(/[–-]|(?:\bto\b)/i)
  const target = parts.length > 1 ? parts[parts.length - 1] : parts[0]
  return parseTimeTokenToMinutes(target)
}

export function formatSlotDisplay(slotStr) {
  if (!slotStr || typeof slotStr !== 'string') return ''
  const parts = slotStr.split(/\s*[–-]\s*/)
  const fmtPart = (raw) => {
    const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i.exec(raw.trim())
    if (!m) return raw.trim()
    const hour = m[1]
    const min = m[2] || '00'
    return `${hour}:${min} ${m[3].toUpperCase()}`
  }
  if (parts.length === 2) {
    return `${fmtPart(parts[0])} – ${fmtPart(parts[1])}`
  }
  return fmtPart(slotStr)
}

export function isBookingOverdue(job, now = Date.now()) {
  if (!job || job.cancel || job.status === 'completed' || job.status === 'cancelled') {
    return false
  }
  const scheduledDay = parseLocalCalendarDay(job.scheduledDate)
  if (!scheduledDay) return false

  const cur = new Date(now)
  const today = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate())
  if (scheduledDay.getTime() < today.getTime()) return true
  if (scheduledDay.getTime() > today.getTime()) return false

  const endMin = parseSlotEndMinutes(job.scheduledSlot)
  if (endMin === null) return false
  const nowMin = cur.getHours() * 60 + cur.getMinutes()
  return nowMin > endMin
}

function getRelativeDayPhrase(dateStr, now = Date.now()) {
  const target = parseLocalCalendarDay(dateStr)
  if (!target) return ''
  const cur = new Date(now)
  const today = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate())
  const diffDays = Math.round((target.getTime() - today.getTime()) / DAY_MS)
  if (diffDays === 0) return 'today'
  if (diffDays === 1) return 'tomorrow'
  return `on ${target.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}`
}

export function buildContextualGreeting({
  jobs = [],
  pendingReviewCount = 0,
  now = Date.now(),
  getServiceName = (id) => id,
} = {}) {
  const allJobs = Array.isArray(jobs) ? jobs : []
  const activeJobs = allJobs.filter(
    (j) => j && !j.cancel && j.status !== 'completed' && j.status !== 'cancelled',
  )
  const overdueJobs = activeJobs.filter((j) => isBookingOverdue(j, now))

  // 1. Prioritise overdue bookings requiring a status check
  if (overdueJobs.length > 0) {
    if (overdueJobs.length === 1) {
      const svc = getServiceName(overdueJobs[0].serviceId)
      const label = svc ? svc.toLowerCase() : 'service'
      return `Your ${label} visit window has passed. Check the latest status.`
    }
    return `${overdueJobs.length} scheduled visit windows have passed. Check their latest status.`
  }

  const todayKey = toLocalDateKey(now)
  const { primary, upcoming } = selectPrimaryAndUpcomingJobs(allJobs)

  // 2. Active service in progress
  if (primary && primary.status === 'in_progress') {
    const svc = getServiceName(primary.serviceId)
    const label = svc ? svc.toLowerCase() : 'service'
    const otherTodayCount = upcoming.filter(
      (j) => toLocalDateKey(parseLocalCalendarDay(j.scheduledDate)) === todayKey,
    ).length
    if (otherTodayCount === 1) {
      return `Your ${label} service is in progress. You have 1 more visit scheduled today.`
    }
    if (otherTodayCount > 1) {
      return `Your ${label} service is in progress. You have ${otherTodayCount} more visits scheduled today.`
    }
    const nextUpcoming = upcoming
      .filter((j) => {
        const d = parseLocalCalendarDay(j.scheduledDate)
        return d && d.getTime() >= parseLocalCalendarDay(todayKey).getTime()
      })
      .sort((a, b) => {
        const da = parseLocalCalendarDay(a.scheduledDate)?.getTime() ?? 0
        const db = parseLocalCalendarDay(b.scheduledDate)?.getTime() ?? 0
        return da - db
      })[0]
    if (nextUpcoming) {
      const rel = getRelativeDayPhrase(nextUpcoming.scheduledDate, now)
      return `Your ${label} service is in progress. Next visit is scheduled ${rel}.`
    }
    return `Your ${label} service is in progress.`
  }

  // 3. Upcoming visit
  if (primary) {
    const svc = getServiceName(primary.serviceId)
    const label = svc ? svc.toLowerCase() : 'service'
    const rel = getRelativeDayPhrase(primary.scheduledDate, now)
    const slot = formatSlotDisplay(primary.scheduledSlot)
    if (rel && slot) {
      return `Your next ${label} visit is scheduled ${rel}, ${slot}.`
    }
    if (rel) {
      return `Your next ${label} visit is scheduled ${rel}.`
    }
    return `Your ${label} request is currently active.`
  }

  // 4. Pending feedback
  if (Number(pendingReviewCount) > 0) {
    return "Your recent service is complete. We'd love to hear about your experience."
  }

  // 5. All caught up
  return "You're all caught up. What can we help you with today?"
}

export function buildWelcomeSummary({ activeCount = 0, upcomingCount = 0 } = {}) {
  const active = Math.max(0, Number(activeCount) || 0)
  const upcoming = Math.max(0, Math.min(active, Number(upcomingCount) || 0))
  if (active === 0) {
    return "You're all caught up. What can we help you with today?"
  }
  const activeWord = active === 1 ? 'active booking' : 'active bookings'
  if (upcoming === 0) {
    return `You have ${active} ${activeWord}.`
  }
  const upcomingWord = upcoming === 1 ? 'upcoming visit' : 'upcoming visits'
  return `You have ${active} ${activeWord}, including ${upcoming} ${upcomingWord}.`
}

export function getProgressStepIndex(status) {
  if (status === 'under_review') return 0
  const idx = OVERVIEW_PROGRESS_STEPS.findIndex((s) => s.key === status)
  return idx >= 0 ? idx : -1
}

export function getProgressPercent(status) {
  const idx = getProgressStepIndex(status)
  if (idx <= 0) return 0
  const maxIdx = OVERVIEW_PROGRESS_STEPS.length - 1
  return (idx / maxIdx) * 100
}

export function selectOverviewSections({ jobs = [], now = Date.now() } = {}) {
  const allJobs = Array.isArray(jobs) ? jobs : []
  const nowDate = new Date(now)
  const todayMs = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate(),
  ).getTime()

  const { primary, upcoming: rawUpcoming } = selectPrimaryAndUpcomingJobs(allJobs)
  const activeCount = allJobs.filter(
    (j) =>
      j &&
      !j.cancel &&
      j.status !== 'completed' &&
      j.status !== 'cancelled',
  ).length

  const upcoming = rawUpcoming
    .filter((j) => {
      const d = parseLocalCalendarDay(j.scheduledDate)
      if (!d) return true
      return d.getTime() >= todayMs
    })
    .sort((a, b) => {
      const da = parseLocalCalendarDay(a.scheduledDate)?.getTime() ?? Number.MAX_SAFE_INTEGER
      const db = parseLocalCalendarDay(b.scheduledDate)?.getTime() ?? Number.MAX_SAFE_INTEGER
      if (da !== db) return da - db
      return (a.createdAt || 0) - (b.createdAt || 0)
    })

  const excludedIds = new Set([
    ...(primary ? [primary.id] : []),
    ...upcoming.map((j) => j.id),
  ])

  const recentHistory = allJobs
    .filter((j) => j && !excludedIds.has(j.id))
    .filter((j) => j.status === 'completed' || j.status === 'cancelled')
    .sort(
      (a, b) =>
        (b.completedAt || b.updatedAt || b.createdAt || 0) -
        (a.completedAt || a.updatedAt || a.createdAt || 0),
    )

  return {
    primary,
    upcoming: upcoming.slice(0, 3),
    allUpcoming: upcoming,
    recentHistory: recentHistory.slice(0, 4),
    allHistory: recentHistory,
    activeCount,
    upcomingCount: upcoming.length,
    excludedIds,
  }
}

export function selectHistoryBookings({
  jobs = [],
  excludeIds = new Set(),
  filter = 'all',
  limit = 4,
} = {}) {
  const allJobs = Array.isArray(jobs) ? jobs : []
  return allJobs
    .filter((j) => j && !excludeIds.has(j.id))
    .filter((j) => j.status === 'completed' || j.status === 'cancelled')
    .filter((j) => (filter === 'all' ? true : j.status === filter))
    .sort(
      (a, b) =>
        (b.completedAt || b.updatedAt || b.createdAt || 0) -
        (a.completedAt || a.updatedAt || a.createdAt || 0),
    )
    .slice(0, limit)
}

export function groupAppointmentsByDate(jobs = []) {
  const map = new Map()
  for (const job of Array.isArray(jobs) ? jobs : []) {
    if (!job || job.status === 'cancelled' || job.cancel) continue
    const day = parseLocalCalendarDay(job.scheduledDate)
    if (!day) continue
    const key = toLocalDateKey(day)
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(job)
  }
  for (const [, list] of map) {
    list.sort((a, b) => {
      const sa = parseSlotStartMinutes(a.scheduledSlot) ?? Number.MAX_SAFE_INTEGER
      const sb = parseSlotStartMinutes(b.scheduledSlot) ?? Number.MAX_SAFE_INTEGER
      if (sa !== sb) return sa - sb
      return (a.createdAt || 0) - (b.createdAt || 0)
    })
  }
  return map
}

export function getDefaultSelectedDateKey({
  jobs = [],
  primaryJob = null,
  now = Date.now(),
} = {}) {
  const todayKey = toLocalDateKey(now)
  const todayDay = parseLocalCalendarDay(todayKey)
  const activeNonCancelled = (Array.isArray(jobs) ? jobs : []).filter(
    (j) => j && !j.cancel && j.status !== 'cancelled',
  )
  const map = groupAppointmentsByDate(activeNonCancelled)
  const hasTodayUpcoming = (map.get(todayKey) || []).some(
    (j) => j.status !== 'completed' && (!primaryJob || j.id !== primaryJob.id),
  )
  if (hasTodayUpcoming) return todayKey

  // Prioritise nearest upcoming appointment excluding primary featured booking
  const futureUpcomingKeys = [...map.keys()]
    .filter((key) => {
      const d = parseLocalCalendarDay(key)
      if (!d || d.getTime() < todayDay.getTime()) return false
      return (map.get(key) || []).some(
        (j) => j.status !== 'completed' && (!primaryJob || j.id !== primaryJob.id),
      )
    })
    .sort()
  if (futureUpcomingKeys.length > 0) return futureUpcomingKeys[0]

  // Fallback to today if primary or any non-cancelled exists today
  if (map.has(todayKey)) return todayKey

  // Otherwise nearest future non-cancelled date
  const futureAny = [...map.keys()]
    .filter((key) => {
      const d = parseLocalCalendarDay(key)
      return d && d.getTime() >= todayDay.getTime()
    })
    .sort()
  return futureAny[0] || todayKey
}

export function buildAttentionItems({
  openComplaints = [],
  pendingReviewJobs = [],
  repeatEligibleJob = null,
  getServiceName = (id) => id,
  warrantyDays = DEFAULT_WARRANTY_DAYS,
  now = Date.now(),
} = {}) {
  const items = []

  // 1. Open complaints (highest priority)
  for (const cmp of Array.isArray(openComplaints) ? openComplaints.slice(0, 2) : []) {
    const statusLabel = cmp.status === 'in_progress' || cmp.status === 'investigating'
      ? 'In review'
      : cmp.status === 'resolved'
        ? 'Resolved'
        : 'Open'
    items.push({
      id: `complaint-${cmp.id}`,
      kind: 'complaint',
      priority: 0,
      tone: 'amber',
      title: cmp.displayTitle || (cmp.category ? `${cmp.category}` : 'Open complaint'),
      meta: statusLabel,
      description: cmp.description || 'Your support request is under review.',
      refLabel: cmp.jobRef ? `#${cmp.jobRef}` : '',
      actionLabel: 'View status',
      to: '/customer/support' + (cmp.jobId ? `?jobId=${encodeURIComponent(cmp.jobId)}` : ''),
      status: statusLabel,
    })
  }

  // 2. Time-sensitive follow-up eligibility
  if (repeatEligibleJob && typeof repeatEligibleJob.completedAt === 'number') {
    const daysLeft = Math.max(
      0,
      warrantyDays - Math.floor((now - repeatEligibleJob.completedAt) / DAY_MS),
    )
    if (daysLeft > 0) {
      const svcName = getServiceName(repeatEligibleJob.serviceId)
      const expiryDate = new Date(repeatEligibleJob.completedAt + warrantyDays * DAY_MS)
      const expiryFormatted = expiryDate.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
      items.push({
        id: `followup-${repeatEligibleJob.id}`,
        kind: 'followup',
        priority: 1,
        tone: 'teal',
        title: `${svcName} follow-up`,
        meta: `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} remaining`,
        description: `Visit #${repeatEligibleJob.ref} (${repeatEligibleJob.taskLabel || svcName}) is inside the sample review window until ${expiryFormatted}.`,
        actionLabel: 'Report repeat issue',
        to: `/customer/track/${repeatEligibleJob.id}`,
        job: repeatEligibleJob,
        expiryFormatted,
        daysLeft,
      })
    }
  }

  // 3. Pending customer reviews (inline interactive stars)
  for (const job of Array.isArray(pendingReviewJobs) ? pendingReviewJobs.slice(0, 2) : []) {
    const svcName = getServiceName(job.serviceId)
    items.push({
      id: `review-${job.id}`,
      kind: 'review',
      priority: 2,
      tone: 'gold',
      title: `Rate your ${svcName.toLowerCase()}`,
      meta: 'How was your recent visit?',
      description: `Share feedback for visit #${job.ref}.`,
      actionLabel: 'Write review',
      to: `/customer/reviews?jobId=${encodeURIComponent(job.id)}`,
      job,
    })
  }

  return items.sort((a, b) => a.priority - b.priority)
}

export function getShortProviderLabel(provider, serviceName) {
  if (!provider) return ''
  if (provider.specialty) return provider.specialty
  if (serviceName) return `${serviceName} professional`
  return 'Service professional'
}
