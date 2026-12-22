// Pure helpers for Customer My Bookings prioritization, relative calendar labels,
// monthly grouping, status-specific actions, and search/sort filtering.
// All values derive strictly from shared booking records — zero fabricated data.

import { warrantyDays as DEFAULT_WARRANTY_DAYS } from '../data/catalog.js'

const DAY_MS = 86400000
const UPCOMING_STATUSES = new Set(['accepted', 'assigned', 'requested'])
const ACTIVE_STATUSES = new Set(['in_progress', 'accepted', 'assigned', 'requested', 'under_review'])

function parseLocalCalendarDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null
  const parsed = Date.parse(dateStr)
  if (!Number.isFinite(parsed)) return null
  const d = new Date(parsed)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function getRelativeDateMeta(dateStr, now = Date.now()) {
  const target = parseLocalCalendarDate(dateStr)
  if (!target) {
    return { label: dateStr || 'Scheduled', month: '—', day: '—', isToday: false, isTomorrow: false }
  }
  const cur = new Date(now)
  const today = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate())
  const diffDays = Math.round((target.getTime() - today.getTime()) / DAY_MS)
  const month = target.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase()
  const day = String(target.getDate()).padStart(2, '0')
  let label = target.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: target.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  })
  if (diffDays === 0) label = 'Today'
  else if (diffDays === 1) label = 'Tomorrow'
  else if (diffDays === -1) label = 'Yesterday'

  return { label, month, day, isToday: diffDays === 0, isTomorrow: diffDays === 1 }
}

function upcomingRank(status) {
  if (status === 'accepted') return 0
  if (status === 'assigned') return 1
  if (status === 'requested') return 2
  return 9
}

export function partitionCustomerBookings(jobs = []) {
  const happeningNow = jobs
    .filter((j) => j.status === 'in_progress')
    .sort((a, b) => (b.startedAt || b.updatedAt || b.createdAt || 0) - (a.startedAt || a.updatedAt || a.createdAt || 0))

  const upcomingVisits = jobs
    .filter((j) => UPCOMING_STATUSES.has(j.status))
    .sort((a, b) => {
      const rankDiff = upcomingRank(a.status) - upcomingRank(b.status)
      if (rankDiff !== 0) return rankDiff
      const da = parseLocalCalendarDate(a.scheduledDate)?.getTime() ?? Number.MAX_SAFE_INTEGER
      const db = parseLocalCalendarDate(b.scheduledDate)?.getTime() ?? Number.MAX_SAFE_INTEGER
      if (da !== db) return da - db
      return (a.createdAt || 0) - (b.createdAt || 0)
    })

  const underReview = jobs
    .filter((j) => j.status === 'under_review')
    .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0))

  const pastBookings = jobs
    .filter((j) => j.status === 'completed' || j.status === 'cancelled')
    .sort((a, b) => {
      const ta = a.completedAt || a.updatedAt || a.createdAt || 0
      const tb = b.completedAt || b.updatedAt || b.createdAt || 0
      return tb - ta
    })

  const counts = {
    all: jobs.length,
    active: jobs.filter((j) => ACTIVE_STATUSES.has(j.status)).length,
    completed: jobs.filter((j) => j.status === 'completed').length,
    cancelled: jobs.filter((j) => j.status === 'cancelled').length,
    under_review: underReview.length,
  }

  return { happeningNow, upcomingVisits, underReview, pastBookings, counts }
}

export function getFriendlyStatusMessage(job, providerName, serviceName) {
  if (!job) return ''
  const pro = providerName && providerName !== 'Unassigned' ? providerName : ''
  const svc = serviceName || 'service'
  switch (job.status) {
    case 'in_progress':
      return pro ? `${pro} has started your ${svc.toLowerCase()} visit.` : `Your ${svc.toLowerCase()} visit is currently in progress.`
    case 'accepted':
      return pro ? `${pro} accepted your ${svc.toLowerCase()} appointment.` : `Your ${svc.toLowerCase()} appointment has been accepted.`
    case 'assigned':
      return pro ? `${pro} is assigned and will confirm your visit shortly.` : `A professional has been assigned to your request.`
    case 'requested':
      return `Your request is received and awaiting technician assignment.`
    case 'under_review':
      return `Our team is reviewing your follow-up request before assignment.`
    case 'completed':
      return pro ? `Completed by ${pro}.` : `This service visit has been completed.`
    case 'cancelled':
      return job.cancelReason ? `Cancelled: ${job.cancelReason}` : `This booking was cancelled.`
    default:
      return ''
  }
}

export function getBookingActions(job, { pendingReviewIds = new Set(), warrantyDays = DEFAULT_WARRANTY_DAYS, now = Date.now() } = {}) {
  if (!job) {
    return {
      canTrack: false,
      canReschedule: false,
      canCancel: false,
      canRebook: false,
      canReview: false,
      canRepeat: false,
      repeatDaysLeft: null,
    }
  }
  const isCompleted = job.status === 'completed'
  const isCancelled = job.status === 'cancelled'
  const isInProgress = job.status === 'in_progress'
  const isModifiableActive = ['requested', 'under_review', 'assigned', 'accepted'].includes(job.status)
  const repeatDaysLeft =
    isCompleted && typeof job.completedAt === 'number'
      ? Math.max(0, warrantyDays - Math.floor((now - job.completedAt) / DAY_MS))
      : null

  return {
    canTrack: isInProgress || isModifiableActive,
    canReschedule: isModifiableActive,
    canCancel: isModifiableActive,
    canRebook: isCompleted,
    canReview: isCompleted && pendingReviewIds.has(job.id),
    canRepeat: isCompleted && repeatDaysLeft !== null && repeatDaysLeft > 0,
    repeatDaysLeft,
    isCancelled,
  }
}

export function filterAndSortBookings(
  jobs = [],
  { tab = 'all', search = '', sortBy = 'priority', getServiceName = () => '', getProviderName = () => '' } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  const filtered = jobs.filter((j) => {
    if (tab === 'active' && !ACTIVE_STATUSES.has(j.status)) return false
    if (tab === 'completed' && j.status !== 'completed') return false
    if (tab === 'cancelled' && j.status !== 'cancelled') return false
    if (tab === 'under_review' && j.status !== 'under_review') return false
    if (!q) return true
    const svcName = getServiceName(j.serviceId).toLowerCase()
    const proName = getProviderName(j.assignedProviderId).toLowerCase()
    return (
      (j.ref || '').toLowerCase().includes(q) ||
      (j.taskLabel || '').toLowerCase().includes(q) ||
      (j.description || '').toLowerCase().includes(q) ||
      svcName.includes(q) ||
      proName.includes(q)
    )
  })

  const priorityRank = (status) => {
    if (status === 'in_progress') return 0
    if (status === 'accepted') return 1
    if (status === 'assigned') return 2
    if (status === 'requested') return 3
    if (status === 'under_review') return 4
    if (status === 'completed') return 5
    return 6
  }

  return [...filtered].sort((a, b) => {
    if (sortBy === 'newest') return (b.createdAt || 0) - (a.createdAt || 0)
    if (sortBy === 'oldest') return (a.createdAt || 0) - (b.createdAt || 0)
    if (sortBy === 'schedule') {
      const da = parseLocalCalendarDate(a.scheduledDate)?.getTime() ?? Number.MAX_SAFE_INTEGER
      const db = parseLocalCalendarDate(b.scheduledDate)?.getTime() ?? Number.MAX_SAFE_INTEGER
      return da - db
    }
    const diff = priorityRank(a.status) - priorityRank(b.status)
    if (diff !== 0) return diff
    return (b.completedAt || b.updatedAt || b.createdAt || 0) - (a.completedAt || a.updatedAt || a.createdAt || 0)
  })
}

export const PAST_BOOKINGS_PAGE_SIZE = 5

const getBookingTimestamp = (job) => job?.completedAt || job?.updatedAt || job?.createdAt

export function getItemMonthMeta(item, getTimestamp, fallbackLabel = 'Earlier') {
  const ts = typeof getTimestamp === 'function' ? getTimestamp(item) : null
  if (typeof ts === 'number' && Number.isFinite(ts)) {
    const d = new Date(ts)
    const year = d.getFullYear()
    const month = d.getMonth()
    const key = `${year}-${String(month + 1).padStart(2, '0')}`
    const sortValue = year * 100 + (month + 1)
    const label = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    return { key, label, sortValue }
  }
  return { key: fallbackLabel.toLowerCase(), label: fallbackLabel, sortValue: 0 }
}

export function buildMonthOptions(items = [], { getTimestamp, fallbackLabel = 'Earlier' } = {}) {
  const map = new Map()
  for (const item of items) {
    const meta = getItemMonthMeta(item, getTimestamp, fallbackLabel)
    if (!map.has(meta.key)) {
      map.set(meta.key, { key: meta.key, label: meta.label, sortValue: meta.sortValue, count: 0 })
    }
    map.get(meta.key).count += 1
  }
  return [...map.values()].sort((a, b) => b.sortValue - a.sortValue)
}

export function filterItemsByMonth(
  items = [],
  monthKey = 'all',
  { getTimestamp, fallbackLabel = 'Earlier' } = {},
) {
  if (!monthKey || monthKey === 'all') return items
  return items.filter((item) => getItemMonthMeta(item, getTimestamp, fallbackLabel).key === monthKey)
}

export function groupItemsByMonth(items = [], { getTimestamp, fallbackLabel = 'Earlier' } = {}) {
  const map = new Map()
  for (const item of items) {
    const meta = getItemMonthMeta(item, getTimestamp, fallbackLabel)
    if (!map.has(meta.key)) {
      map.set(meta.key, { key: meta.key, label: meta.label, sortValue: meta.sortValue, items: [] })
    }
    map.get(meta.key).items.push(item)
  }
  return [...map.values()].sort((a, b) => b.sortValue - a.sortValue)
}

export function getBookingMonthMeta(job) {
  return getItemMonthMeta(job, getBookingTimestamp, 'Earlier')
}

export function buildPastMonthOptions(jobs = []) {
  return buildMonthOptions(jobs, { getTimestamp: getBookingTimestamp, fallbackLabel: 'Earlier' })
}

export function filterPastBookingsByMonth(jobs = [], monthKey = 'all') {
  return filterItemsByMonth(jobs, monthKey, {
    getTimestamp: getBookingTimestamp,
    fallbackLabel: 'Earlier',
  })
}

export function groupPastBookingsByMonth(jobs = []) {
  return groupItemsByMonth(jobs, { getTimestamp: getBookingTimestamp, fallbackLabel: 'Earlier' })
}
