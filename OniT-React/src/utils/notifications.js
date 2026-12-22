// Pure helpers for Customer Notification Inbox: categorization, contextual actions,
// relative timestamp formatting, day/month grouping, and filtering.
// Never invents fake timestamps or record IDs.

import {
  buildMonthOptions,
  filterItemsByMonth,
  groupItemsByMonth,
} from './customerBookings.js'

const MIN_MS = 60000
const HOUR_MS = 3600000
const DAY_MS = 86400000

export const NOTIFICATION_PAGE_SIZE = 5

const getNotificationTimestamp = (n) =>
  typeof n?.createdAt === 'number' && Number.isFinite(n.createdAt) ? n.createdAt : null

export const NOTIFICATION_CATEGORIES = Object.freeze([
  { value: 'all', label: 'All updates' },
  { value: 'bookings', label: 'Bookings' },
  { value: 'reviews', label: 'Reviews' },
  { value: 'support', label: 'Support' },
])

export function getNotificationMeta(notification) {
  const title = String(notification?.title || '').toLowerCase()
  const message = String(notification?.message || '').toLowerCase()
  const combined = `${title} ${message}`
  const jobId = notification?.jobId || ''
  const trackRoute = jobId ? `/customer/track/${jobId}` : '/customer/bookings'

  if (/complaint|support|ticket open|escalation|follow-up check/.test(combined)) {
    return {
      kind: 'complaint',
      category: 'support',
      tone: 'purple',
      actionLabel: 'View complaint',
      actionTo: '/customer/support',
    }
  }
  if (/review|rating|feedback/.test(combined) && !/review window/.test(combined)) {
    return {
      kind: 'review',
      category: 'reviews',
      tone: 'amber',
      actionLabel: 'View review',
      actionTo: '/customer/reviews',
    }
  }
  if (/cancel|withdrawn/.test(combined)) {
    return {
      kind: 'cancelled',
      category: 'bookings',
      tone: 'red',
      actionLabel: 'View booking details',
      actionTo: trackRoute,
    }
  }
  if (/in progress|work started|started /.test(combined)) {
    return {
      kind: 'in_progress',
      category: 'bookings',
      tone: 'teal',
      actionLabel: 'Track service',
      actionTo: trackRoute,
    }
  }
  if (/completed|complete/.test(combined)) {
    return {
      kind: 'completed',
      category: 'bookings',
      tone: 'green',
      actionLabel: 'View details',
      actionTo: trackRoute,
    }
  }
  if (/accepted/.test(combined)) {
    return {
      kind: 'accepted',
      category: 'bookings',
      tone: 'blue',
      actionLabel: 'View booking',
      actionTo: trackRoute,
    }
  }
  return {
    kind: 'booking_default',
    category: 'bookings',
    tone: 'blue',
    actionLabel: 'View booking',
    actionTo: trackRoute,
  }
}

export function formatRelativeTimestamp(ts, now = Date.now()) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return ''
  const diffMs = now - ts
  if (diffMs < 0) {
    return new Date(ts).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }
  if (diffMs < MIN_MS) return 'Just now'
  if (diffMs < HOUR_MS) {
    const mins = Math.floor(diffMs / MIN_MS)
    return `${mins} min ago`
  }

  const d = new Date(ts)
  const cur = new Date(now)
  const startToday = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()).getTime()
  const startYesterday = startToday - 86400000

  if (ts >= startToday) {
    const hrs = Math.floor(diffMs / HOUR_MS)
    return hrs === 1 ? '1 hour ago' : `${hrs} hours ago`
  }
  if (ts >= startYesterday) return 'Yesterday'
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function getNotificationGroup(ts, now = Date.now()) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return 'Earlier'
  const cur = new Date(now)
  const startToday = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()).getTime()
  const startYesterday = startToday - 86400000
  if (ts >= startToday) return 'Today'
  if (ts >= startYesterday) return 'Yesterday'
  return 'Earlier'
}

export function filterNotifications(items = [], { tab = 'all', category = 'all' } = {}) {
  return items.filter((n) => {
    if (tab === 'unread' && n.read) return false
    if (category && category !== 'all') {
      const meta = getNotificationMeta(n)
      if (meta.category !== category) return false
    }
    return true
  })
}

export function groupNotifications(items = [], now = Date.now()) {
  const sorted = [...items].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  const buckets = { Today: [], Yesterday: [], Earlier: [] }
  for (const item of sorted) {
    const group = getNotificationGroup(item.createdAt, now)
    buckets[group].push(item)
  }
  return ['Today', 'Yesterday', 'Earlier']
    .filter((label) => buckets[label].length > 0)
    .map((label) => ({ label, items: buckets[label] }))
}

export function buildNotificationMonthOptions(items = []) {
  return buildMonthOptions(items, {
    getTimestamp: getNotificationTimestamp,
    fallbackLabel: 'Undated',
  })
}

export function filterNotificationsByMonth(items = [], monthKey = 'all') {
  return filterItemsByMonth(items, monthKey, {
    getTimestamp: getNotificationTimestamp,
    fallbackLabel: 'Undated',
  })
}

export function groupNotificationsByMonth(items = []) {
  const sorted = [...items].sort(
    (a, b) => (getNotificationTimestamp(b) ?? -Infinity) - (getNotificationTimestamp(a) ?? -Infinity),
  )
  return groupItemsByMonth(sorted, {
    getTimestamp: getNotificationTimestamp,
    fallbackLabel: 'Undated',
  })
}

export function groupNotificationsWithinMonth(items = [], now = Date.now()) {
  const sorted = [...items].sort(
    (a, b) => (getNotificationTimestamp(b) ?? -Infinity) - (getNotificationTimestamp(a) ?? -Infinity),
  )
  const cur = new Date(now)
  const startToday = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()).getTime()
  const startYesterday = startToday - DAY_MS
  const startThisWeek = startToday - 6 * DAY_MS

  const groups = []
  const map = new Map()

  for (const item of sorted) {
    const ts = getNotificationTimestamp(item)
    let key = 'undated'
    let label = 'Undated'
    if (ts !== null) {
      if (ts >= startToday) {
        key = 'today'
        label = 'Today'
      } else if (ts >= startYesterday) {
        key = 'yesterday'
        label = 'Yesterday'
      } else if (ts >= startThisWeek) {
        key = 'earlier-this-week'
        label = 'Earlier this week'
      } else {
        const d = new Date(ts)
        key = `date-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        label = d.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      }
    }
    if (!map.has(key)) {
      const entry = { key, label, items: [] }
      map.set(key, entry)
      groups.push(entry)
    }
    map.get(key).items.push(item)
  }

  return groups
}
