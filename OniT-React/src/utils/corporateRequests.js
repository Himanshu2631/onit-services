// Pure helpers for the redesigned Corporate Service Requests workspace.
// Keeps filtering, sorting, board grouping, pagination, and metrics strictly derived from live records.

import { getServiceById } from '../data/catalog.js'

const DAY_MS = 86400000

export const ACTIVE_STATUSES = new Set([
  'requested',
  'under_review',
  'assigned',
  'accepted',
  'in_progress',
])

export const REQUEST_FLOW_STEPS = Object.freeze([
  { key: 'requested', label: 'Requested', tsKey: 'createdAt' },
  { key: 'assigned', label: 'Assigned', tsKey: null },
  { key: 'accepted', label: 'Accepted', tsKey: 'acceptedAt' },
  { key: 'in_progress', label: 'In progress', tsKey: 'startedAt' },
  { key: 'completed', label: 'Completed', tsKey: 'completedAt' },
])

export const BOARD_ACTIVE_COLUMNS = Object.freeze([
  { key: 'requested', label: 'Requested', dotColor: '#d97706' },
  { key: 'assigned', label: 'Assigned', dotColor: '#2563a6' },
  { key: 'accepted', label: 'Accepted', dotColor: '#0891b2' },
  { key: 'in_progress', label: 'In progress', dotColor: '#00766c' },
])

export const BOARD_HISTORY_COLUMNS = Object.freeze([
  { key: 'under_review', label: 'Under review', dotColor: '#7651b5' },
  { key: 'completed', label: 'Completed', dotColor: '#15803d' },
  { key: 'cancelled', label: 'Cancelled', dotColor: '#c2410c' },
])

const PRIORITY_RANK = { Urgent: 0, High: 1, Medium: 2, Low: 3 }

export function isAwaitingAssignment(job) {
  return Boolean(job && ACTIVE_STATUSES.has(job.status) && !job.assignedProviderId)
}

export function isUrgentUnassigned(job) {
  return Boolean(isAwaitingAssignment(job) && (job.priority || 'Medium') === 'Urgent')
}

export function computeRequestSummary(jobs = [], selectedSiteId = 'all') {
  const scoped = (Array.isArray(jobs) ? jobs : []).filter(
    (j) => j && (selectedSiteId === 'all' || j.siteId === selectedSiteId),
  )
  return {
    total: scoped.length,
    awaitingAssignment: scoped.filter(isAwaitingAssignment).length,
    inProgress: scoped.filter((j) => j.status === 'in_progress').length,
    completed: scoped.filter((j) => j.status === 'completed').length,
    urgentUnassigned: scoped.filter(isUrgentUnassigned).length,
  }
}

export function getStatusMeta(status) {
  switch (status) {
    case 'requested':
      return { key: 'requested', label: 'Requested', tone: 'requested' }
    case 'under_review':
      return { key: 'under_review', label: 'Under review', tone: 'review' }
    case 'assigned':
      return { key: 'assigned', label: 'Assigned', tone: 'assigned' }
    case 'accepted':
      return { key: 'accepted', label: 'Accepted', tone: 'accepted' }
    case 'in_progress':
      return { key: 'in_progress', label: 'In progress', tone: 'progress' }
    case 'completed':
      return { key: 'completed', label: 'Completed', tone: 'completed' }
    case 'cancelled':
      return { key: 'cancelled', label: 'Cancelled', tone: 'cancelled' }
    default:
      return {
        key: String(status || 'unknown'),
        label: String(status || 'Unknown').replace(/_/g, ' '),
        tone: 'neutral',
      }
  }
}

export function getPriorityMeta(priority) {
  const clean = priority || 'Medium'
  switch (clean) {
    case 'Urgent':
      return { label: 'Urgent', tone: 'urgent' }
    case 'High':
      return { label: 'High', tone: 'high' }
    case 'Low':
      return { label: 'Low', tone: 'low' }
    default:
      return { label: 'Medium', tone: 'medium' }
  }
}

export function getRequestProgressIndex(status) {
  if (status === 'under_review') return 0
  return REQUEST_FLOW_STEPS.findIndex((s) => s.key === status)
}

function parseDateValue(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null
  const ms = Date.parse(dateStr)
  return Number.isFinite(ms) ? ms : null
}

export function formatShortDate(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return ''
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatCompactDate(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return ''
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

export function getPersonInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return 'PR'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function getTabCounts(jobs = [], selectedSiteId = 'all') {
  const scoped = (Array.isArray(jobs) ? jobs : []).filter(
    (j) => j && (selectedSiteId === 'all' || j.siteId === selectedSiteId),
  )
  return {
    all: scoped.length,
    active: scoped.filter((j) => ACTIVE_STATUSES.has(j.status)).length,
    unassigned: scoped.filter(isAwaitingAssignment).length,
    completed: scoped.filter((j) => j.status === 'completed').length,
    cancelled: scoped.filter((j) => j.status === 'cancelled').length,
  }
}

export function formatCompactSlot(slot) {
  if (!slot || typeof slot !== 'string') return ''
  return slot
    .replace(/\s*[–-]\s*/g, '–')
    .replace(/\s*am/gi, ' AM')
    .replace(/\s*pm/gi, ' PM')
    .replace(/(\d+)\s+AM–(\d+)\s+AM/g, '$1–$2 AM')
    .replace(/(\d+)\s+PM–(\d+)\s+PM/g, '$1–$2 PM')
    .trim()
}

export function formatCompactSchedule(scheduledDate, scheduledSlot = '', now = Date.now()) {
  if (!scheduledDate || typeof scheduledDate !== 'string') return 'Not scheduled'
  const cleanDate = scheduledDate.trim()
  let dateLabel = cleanDate

  const lower = cleanDate.toLowerCase()
  if (lower === 'today') {
    dateLabel = 'Today'
  } else if (lower === 'tomorrow') {
    dateLabel = 'Tomorrow'
  } else {
    const parsed = Date.parse(cleanDate)
    if (Number.isFinite(parsed)) {
      const target = new Date(parsed)
      const cur = new Date(now)
      const startTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime()
      const startToday = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()).getTime()
      const diffDays = Math.round((startTarget - startToday) / DAY_MS)
      if (diffDays === 0) dateLabel = 'Today'
      else if (diffDays === 1) dateLabel = 'Tomorrow'
      else {
        dateLabel = target.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          ...(target.getFullYear() !== cur.getFullYear() ? { year: 'numeric' } : {}),
        })
      }
    }
  }

  const slotLabel = formatCompactSlot(scheduledSlot)
  return slotLabel ? `${dateLabel} · ${slotLabel}` : dateLabel
}

export function groupRequestRows(rows = [], groupBy = 'none', allFilteredRows = null) {
  if (!groupBy || groupBy === 'none') return []
  const labelFor = (job) => {
    if (groupBy === 'site') return job.siteLabel || 'Unspecified site'
    if (groupBy === 'service') return getServiceById(job.serviceId)?.name || job.serviceId || 'Other'
    if (groupBy === 'status') return getStatusMeta(job.status).label
    return 'All'
  }
  const keyFor = (job) => {
    if (groupBy === 'site') return job.siteId || job.siteLabel || 'none'
    if (groupBy === 'service') return job.serviceId || 'other'
    if (groupBy === 'status') return job.status || 'unknown'
    return 'all'
  }

  const totalCounts = new Map()
  for (const row of Array.isArray(allFilteredRows) ? allFilteredRows : rows) {
    if (!row) continue
    const k = keyFor(row)
    totalCounts.set(k, (totalCounts.get(k) || 0) + 1)
  }

  const groups = []
  const map = new Map()
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row) continue
    const key = keyFor(row)
    if (!map.has(key)) {
      const entry = {
        key,
        label: labelFor(row),
        totalCount: totalCounts.get(key) || 0,
        items: [],
      }
      map.set(key, entry)
      groups.push(entry)
    }
    map.get(key).items.push(row)
  }
  return groups
}

export function filterAndSortRequests({
  jobs = [],
  sites = [],
  selectedSiteId = 'all',
  historyTab = 'all',
  statusFilter = 'all',
  serviceFilter = 'all',
  priorityFilter = 'all',
  assignmentFilter = 'all',
  dateRange = 'all',
  search = '',
  sortBy = 'newest',
  getProviderName = () => '',
  now = Date.now(),
} = {}) {
  const q = String(search || '').trim().toLowerCase()
  const siteMap = new Map((Array.isArray(sites) ? sites : []).map((s) => [s.id, s]))
  const cutoff =
    dateRange === '7d'
      ? now - 7 * DAY_MS
      : dateRange === '30d'
        ? now - 30 * DAY_MS
        : dateRange === '90d'
          ? now - 90 * DAY_MS
          : null

  return (Array.isArray(jobs) ? jobs : [])
    .filter((job) => {
      if (!job) return false
      if (selectedSiteId !== 'all' && job.siteId !== selectedSiteId) return false

      if (historyTab === 'active' && !ACTIVE_STATUSES.has(job.status)) return false
      if (historyTab === 'unassigned' && !isAwaitingAssignment(job)) return false
      if (historyTab === 'completed' && job.status !== 'completed') return false
      if (historyTab === 'cancelled' && job.status !== 'cancelled') return false

      if (assignmentFilter === 'assigned' && !job.assignedProviderId) return false
      if (assignmentFilter === 'unassigned' && job.assignedProviderId) return false

      if (statusFilter === 'awaiting_assignment') {
        if (!isAwaitingAssignment(job)) return false
      } else if (statusFilter === 'urgent_unassigned') {
        if (!isUrgentUnassigned(job)) return false
      } else if (statusFilter !== 'all' && job.status !== statusFilter) {
        return false
      }

      if (serviceFilter !== 'all' && job.serviceId !== serviceFilter) return false
      if (priorityFilter !== 'all' && (job.priority || 'Medium') !== priorityFilter) return false

      if (cutoff !== null) {
        if (typeof job.createdAt !== 'number' || !Number.isFinite(job.createdAt)) return false
        if (job.createdAt < cutoff) return false
      }

      if (!q) return true
      const svcName = getServiceById(job.serviceId)?.name || job.serviceId || ''
      const proName = job.assignedProviderId ? getProviderName(job.assignedProviderId) : ''
      const siteName = siteMap.get(job.siteId)?.name || ''
      const haystack = [
        job.id,
        job.ref,
        job.customerName,
        job.siteLabel,
        siteName,
        svcName,
        job.taskLabel,
        proName,
        job.pincode,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') {
        return (a.createdAt || 0) - (b.createdAt || 0)
      }
      if (sortBy === 'priority') {
        const diff =
          (PRIORITY_RANK[a.priority || 'Medium'] ?? 2) -
          (PRIORITY_RANK[b.priority || 'Medium'] ?? 2)
        if (diff !== 0) return diff
        return (b.createdAt || 0) - (a.createdAt || 0)
      }
      if (sortBy === 'schedule') {
        const da = parseDateValue(a.scheduledDate) ?? Number.MAX_SAFE_INTEGER
        const db = parseDateValue(b.scheduledDate) ?? Number.MAX_SAFE_INTEGER
        if (da !== db) return da - db
        return (b.createdAt || 0) - (a.createdAt || 0)
      }
      return (b.createdAt || 0) - (a.createdAt || 0)
    })
}

export function buildPaginationItems(currentPage, totalPages) {
  const total = Math.max(1, Number(totalPages) || 1)
  const cur = Math.max(1, Math.min(total, Number(currentPage) || 1))
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const items = [1]
  if (cur > 3) items.push('ellipsis-start')
  const start = Math.max(2, cur - 1)
  const end = Math.min(total - 1, cur + 1)
  for (let p = start; p <= end; p += 1) items.push(p)
  if (cur < total - 2) items.push('ellipsis-end')
  items.push(total)
  return items
}

export function buildActiveFilterChips({
  statusFilter = 'all',
  serviceFilter = 'all',
  priorityFilter = 'all',
  assignmentFilter = 'all',
  dateRange = 'all',
} = {}) {
  const chips = []
  if (statusFilter === 'awaiting_assignment') {
    chips.push({ key: 'status', label: 'Unassigned' })
  } else if (statusFilter === 'urgent_unassigned') {
    chips.push({ key: 'status', label: 'Urgent unassigned' })
  } else if (statusFilter !== 'all') {
    chips.push({ key: 'status', label: getStatusMeta(statusFilter).label })
  }
  if (serviceFilter !== 'all') {
    chips.push({ key: 'service', label: getServiceById(serviceFilter)?.name || serviceFilter })
  }
  if (priorityFilter !== 'all') {
    chips.push({ key: 'priority', label: `${priorityFilter} priority` })
  }
  if (assignmentFilter === 'assigned') {
    chips.push({ key: 'assignment', label: 'Assigned' })
  } else if (assignmentFilter === 'unassigned') {
    chips.push({ key: 'assignment', label: 'Unassigned' })
  }
  if (dateRange !== 'all') {
    const labelMap = { '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days' }
    chips.push({ key: 'dateRange', label: labelMap[dateRange] || dateRange })
  }
  return chips
}

export function getBoardColumns({ includeHistory = false, statusFilter = 'all', historyTab = 'all' } = {}) {
  const showHistory =
    includeHistory ||
    historyTab === 'completed' ||
    historyTab === 'cancelled' ||
    ['completed', 'cancelled', 'under_review'].includes(statusFilter)
  return showHistory ? [...BOARD_ACTIVE_COLUMNS, ...BOARD_HISTORY_COLUMNS] : [...BOARD_ACTIVE_COLUMNS]
}
