// Pure helpers for the redesigned Partner Dashboard Notifications centre.
// Reuses existing notification records and never fabricates timestamps, amounts, or IDs.

const MIN_MS = 60000
const HOUR_MS = 3600000
const DAY_MS = 86400000

export const PROVIDER_NOTIF_CATEGORY_LABELS = Object.freeze({
  jobs: 'Jobs',
  payments: 'Payments',
  account: 'Account',
  support: 'Support',
})

export const PROVIDER_NOTIF_GROUP_ORDER = Object.freeze([
  'Today',
  'Yesterday',
  'Earlier this week',
  'Older',
  'Undated',
])

export function isValidTimestamp(ts) {
  return typeof ts === 'number' && Number.isFinite(ts) && ts > 0
}

export function getProviderNotificationMeta(notification, relatedJob = null) {
  const title = String(notification?.title || '').toLowerCase()
  const message = String(notification?.message || '').toLowerCase()
  const combined = `${title} ${message}`
  const hasJob = Boolean(relatedJob || notification?.jobId)

  if (/support|sup-|ticket logged/.test(combined)) {
    return {
      kind: 'support',
      category: 'support',
      tone: 'blue',
      actionLabel: 'View support',
      actionType: 'route',
      actionTo: '/provider/support',
    }
  }
  if (/kyc|verification|document|onboarding/.test(combined)) {
    return {
      kind: 'kyc',
      category: 'account',
      tone: 'mint',
      actionLabel: 'View documents',
      actionType: 'route',
      actionTo: '/provider/kyc',
    }
  }
  if (/review|rating|feedback/.test(combined)) {
    return {
      kind: 'review',
      category: 'account',
      tone: 'amber',
      actionLabel: 'View reviews',
      actionType: 'route',
      actionTo: '/provider/reviews',
    }
  }
  if (/payout|settlement|earning|payment|₹/.test(combined)) {
    const settled = /settled|paid|received|credited/.test(combined) && !/pending|awaiting/.test(combined)
    return {
      kind: settled ? 'payment_received' : 'payment_pending',
      category: 'payments',
      tone: settled ? 'green' : 'amber',
      actionLabel: 'View earnings',
      actionType: 'route',
      actionTo: '/provider/earnings',
    }
  }
  if (/cancel|withdrawn|declined/.test(combined)) {
    return {
      kind: 'cancelled',
      category: 'jobs',
      tone: 'red',
      actionLabel: hasJob ? 'View job' : 'Open my jobs',
      actionType: hasJob && relatedJob ? 'job_drawer' : 'route',
      actionTo: '/provider/jobs',
    }
  }
  if (/new job|new request|assigned in|assigned to you/.test(combined)) {
    return {
      kind: 'new_job',
      category: 'jobs',
      tone: 'mint',
      actionLabel: 'Review request',
      actionType: hasJob && relatedJob ? 'job_drawer' : 'route',
      actionTo: '/provider/requests',
    }
  }
  if (/upcoming|accepted|scheduled|reminder/.test(combined)) {
    return {
      kind: 'upcoming',
      category: 'jobs',
      tone: 'blue',
      actionLabel: hasJob ? 'View job' : 'Open my jobs',
      actionType: hasJob && relatedJob ? 'job_drawer' : 'route',
      actionTo: '/provider/jobs',
    }
  }
  return {
    kind: 'default',
    category: 'account',
    tone: 'neutral',
    actionLabel: hasJob && relatedJob ? 'View job' : 'Open overview',
    actionType: hasJob && relatedJob ? 'job_drawer' : 'route',
    actionTo: '/provider',
  }
}

// Extracts compact metadata badges strictly from existing record fields / message text.
export function buildNotificationMetaChips(notification, relatedJob = null) {
  const chips = []
  const msg = String(notification?.message || '')

  const ref = relatedJob?.ref
    ? `#${relatedJob.ref}`
    : (msg.match(/#[A-Za-z0-9-]+/) || [])[0] || ''
  if (ref) chips.push(ref)

  if (relatedJob?.pincode) {
    chips.push(relatedJob.pincode)
  } else {
    const pin = (msg.match(/\b(20\d{4}|11\d{4}|12\d{4})\b/) || [])[0]
    if (pin) chips.push(pin)
  }

  if (relatedJob?.scheduledDate) {
    chips.push(
      relatedJob.scheduledSlot
        ? `${relatedJob.scheduledDate} · ${relatedJob.scheduledSlot}`
        : relatedJob.scheduledDate,
    )
  }

  return chips
}

export function formatNotifRelativeTime(ts, now = Date.now()) {
  if (!isValidTimestamp(ts)) return ''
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
    return `${mins} ${mins === 1 ? 'minute' : 'minutes'} ago`
  }

  const cur = new Date(now)
  const startToday = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()).getTime()
  const startYesterday = startToday - DAY_MS

  if (ts >= startToday) {
    const hrs = Math.floor(diffMs / HOUR_MS)
    return `${hrs} ${hrs === 1 ? 'hour' : 'hours'} ago`
  }
  if (ts >= startYesterday) return 'Yesterday'

  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function getNotifDateGroup(ts, now = Date.now()) {
  if (!isValidTimestamp(ts)) return 'Undated'
  const cur = new Date(now)
  const startToday = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()).getTime()
  const startYesterday = startToday - DAY_MS
  const startWeek = startToday - 6 * DAY_MS

  if (ts >= startToday) return 'Today'
  if (ts >= startYesterday) return 'Yesterday'
  if (ts >= startWeek) return 'Earlier this week'
  return 'Older'
}

export function enrichProviderNotifications({
  notifications = [],
  jobs = [],
  providerId,
  now = Date.now(),
} = {}) {
  const jobMap = new Map(
    (Array.isArray(jobs) ? jobs : [])
      .filter((j) => j && j.assignedProviderId === providerId)
      .map((j) => [j.id, j]),
  )

  return (Array.isArray(notifications) ? notifications : [])
    .filter((n) => n && n.targetRole === 'provider' && n.targetUserId === providerId)
    .map((n) => {
      const relatedJob = n.jobId ? jobMap.get(n.jobId) || null : null
      const meta = getProviderNotificationMeta(n, relatedJob)
      const chips = buildNotificationMetaChips(n, relatedJob)
      const hasTimestamp = isValidTimestamp(n.createdAt)
      return {
        ...n,
        relatedJob,
        meta,
        chips,
        hasTimestamp,
        relativeTime: hasTimestamp ? formatNotifRelativeTime(n.createdAt, now) : '',
        dateGroup: getNotifDateGroup(n.createdAt, now),
      }
    })
}

export function computeProviderNotifCounts(enriched = []) {
  const list = Array.isArray(enriched) ? enriched : []
  const byCategory = { jobs: 0, payments: 0, account: 0, support: 0 }
  let unread = 0
  let timestamped = 0

  for (const item of list) {
    if (!item.read) unread += 1
    if (item.hasTimestamp) timestamped += 1
    if (item.meta?.category in byCategory) {
      byCategory[item.meta.category] += 1
    }
  }

  // Only expose non-empty category tabs so there are no dead zero-count tabs
  const categoryTabs = Object.keys(PROVIDER_NOTIF_CATEGORY_LABELS)
    .filter((key) => byCategory[key] > 0)
    .map((key) => ({
      key,
      label: PROVIDER_NOTIF_CATEGORY_LABELS[key],
      count: byCategory[key],
    }))

  return {
    all: list.length,
    unread,
    byCategory,
    categoryTabs,
    canSortChronologically: timestamped >= 2,
  }
}

export function filterAndGroupProviderNotifications(
  enriched = [],
  { tab = 'all', sortOrder = 'newest' } = {},
) {
  const filtered = (Array.isArray(enriched) ? enriched : []).filter((item) => {
    if (tab === 'unread') return !item.read
    if (tab in PROVIDER_NOTIF_CATEGORY_LABELS) return item.meta?.category === tab
    return true
  })

  const sorted = [...filtered].sort((a, b) => {
    // Undated legacy records always sink below timestamped records
    if (a.hasTimestamp !== b.hasTimestamp) return a.hasTimestamp ? -1 : 1
    if (!a.hasTimestamp && !b.hasTimestamp) return 0
    return sortOrder === 'oldest'
      ? a.createdAt - b.createdAt
      : b.createdAt - a.createdAt
  })

  const buckets = new Map()
  for (const item of sorted) {
    const g = item.dateGroup || 'Undated'
    if (!buckets.has(g)) buckets.set(g, [])
    buckets.get(g).push(item)
  }

  const order =
    sortOrder === 'oldest'
      ? [...PROVIDER_NOTIF_GROUP_ORDER.slice(0, -1)].reverse().concat('Undated')
      : [...PROVIDER_NOTIF_GROUP_ORDER]

  return order
    .filter((label) => buckets.has(label))
    .map((label) => ({ label, items: buckets.get(label) }))
}
