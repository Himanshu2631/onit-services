// Pure analytics & aggregation helpers for Corporate Client Reports & Analytics.
// Every metric, chart bucket, comparison, and insight derives strictly from real records.

import { getServiceById } from '../data/catalog.js'

const DAY_MS = 86400000

const IN_FLIGHT_STATUSES = new Set(['assigned', 'accepted', 'in_progress'])
const PENDING_STATUSES = new Set(['requested', 'under_review'])
const OPEN_STATUSES = new Set([...IN_FLIGHT_STATUSES, ...PENDING_STATUSES])

export const STATUS_GROUPS = Object.freeze([
  { key: 'completed', label: 'Completed', color: '#00766C' },
  { key: 'active', label: 'Active', color: '#4387C7' },
  { key: 'pending', label: 'Pending', color: '#E8A634' },
  { key: 'cancelled', label: 'Cancelled', color: '#E47777' },
  { key: 'other', label: 'Other', color: '#94A3B8' },
])

export const SERVICE_PERFORMANCE_GROUPS = Object.freeze([
  {
    id: 'appliances',
    label: 'Appliance services',
    chipLabel: 'Appliances',
    accent: '#00766C',
    bg: '#EFFAF7',
    serviceIds: ['ac-services', 'ro-services', 'kitchen-appliances'],
  },
  {
    id: 'maintenance',
    label: 'Repairs & maintenance',
    chipLabel: 'Maintenance',
    accent: '#2563EB',
    bg: '#EFF6FF',
    serviceIds: ['electrician', 'plumber', 'carpenter'],
  },
  {
    id: 'security',
    label: 'Security & access',
    chipLabel: 'Security',
    accent: '#7C3AED',
    bg: '#F5F3FF',
    serviceIds: ['cctv', 'digital-lock'],
  },
  {
    id: 'logistics',
    label: 'Logistics',
    chipLabel: 'Logistics',
    accent: '#B45309',
    bg: '#FFFBEB',
    serviceIds: ['pick-and-drop'],
  },
])

const SERVICE_GROUP_BY_ID = new Map()
for (const group of SERVICE_PERFORMANCE_GROUPS) {
  for (const sid of group.serviceIds) {
    SERVICE_GROUP_BY_ID.set(sid, group)
  }
}

export function getServiceGroupMeta(serviceId) {
  return (
    SERVICE_GROUP_BY_ID.get(serviceId) || {
      id: 'other',
      label: 'Other services',
      chipLabel: 'Other',
      accent: '#00766C',
      bg: '#F5F9F8',
      serviceIds: [],
    }
  )
}

export function formatPercentLabel(rate) {
  const num = Number(rate)
  if (!Number.isFinite(num)) return '0%'
  const rounded = Number(num.toFixed(1))
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`
}

export function groupServicePerformanceRows(rows = []) {
  const byGroup = new Map()
  for (const group of SERVICE_PERFORMANCE_GROUPS) {
    byGroup.set(group.id, { ...group, items: [] })
  }
  const extraGroup = {
    id: 'other',
    label: 'Other services',
    chipLabel: 'Other',
    accent: '#00766C',
    bg: '#F5F9F8',
    items: [],
  }

  for (const row of Array.isArray(rows) ? rows : []) {
    const meta = getServiceGroupMeta(row?.serviceId)
    if (byGroup.has(meta.id)) {
      byGroup.get(meta.id).items.push(row)
    } else {
      extraGroup.items.push(row)
    }
  }

  const ordered = [...byGroup.values()]
  if (extraGroup.items.length > 0) ordered.push(extraGroup)

  return ordered
    .filter((group) => group.items.length > 0)
    .map((group) => ({
      ...group,
      summary: computePerformanceTotals(group.items),
    }))
}

export function buildServiceGroupFilterCounts(rows = []) {
  const safeRows = Array.isArray(rows) ? rows : []
  const counts = { all: safeRows.length }
  for (const group of SERVICE_PERFORMANCE_GROUPS) {
    counts[group.id] = 0
  }
  for (const row of safeRows) {
    const meta = getServiceGroupMeta(row?.serviceId)
    if (meta.id in counts) counts[meta.id] += 1
  }
  return counts
}

export function formatInr(amount) {
  const num = Number(amount)
  if (!Number.isFinite(num)) return '—'
  return '₹' + Math.round(num).toLocaleString('en-IN')
}

export function formatResolutionDuration(hours) {
  if (typeof hours !== 'number' || !Number.isFinite(hours) || hours < 0) return '—'
  if (hours >= 48) {
    const days = Number((hours / 24).toFixed(1))
    return `${days} days`
  }
  return `${Number(hours.toFixed(1))} hrs`
}

export function toLocalIsoDate(date) {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseLocalIsoStart(isoStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim())
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0).getTime()
}

export function parseLocalIsoEnd(isoStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim())
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999).getTime()
}

export function resolveDateBounds({
  rangeMode = '90d',
  customStart = '',
  customEnd = '',
  now = Date.now(),
} = {}) {
  const cur = new Date(now)
  const endOfToday = new Date(
    cur.getFullYear(),
    cur.getMonth(),
    cur.getDate(),
    23,
    59,
    59,
    999,
  ).getTime()

  if (rangeMode === 'custom') {
    const startMs = parseLocalIsoStart(customStart)
    const endMs = parseLocalIsoEnd(customEnd)
    if (startMs === null || endMs === null) {
      return { valid: false, error: 'Select both start and end dates.', startMs: null, endMs: null, slug: 'custom' }
    }
    if (startMs > endMs) {
      return { valid: false, error: 'Start date must be on or before end date.', startMs: null, endMs: null, slug: 'custom' }
    }
    const spanDays = Math.max(1, Math.round((endMs - startMs) / DAY_MS))
    return {
      valid: true,
      error: '',
      startMs,
      endMs,
      spanMs: endMs - startMs + 1,
      spanDays,
      slug: `${customStart}-to-${customEnd}`,
    }
  }

  const days = rangeMode === '7d' ? 7 : rangeMode === '30d' ? 30 : 90
  const startDate = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() - (days - 1), 0, 0, 0, 0)
  const startMs = startDate.getTime()
  return {
    valid: true,
    error: '',
    startMs,
    endMs: endOfToday,
    spanMs: endOfToday - startMs + 1,
    spanDays: days,
    slug: `${days}d`,
  }
}

export function filterReportJobs({
  jobs = [],
  startMs = null,
  endMs = null,
  siteId = 'all',
  serviceId = 'all',
} = {}) {
  return (Array.isArray(jobs) ? jobs : []).filter((job) => {
    if (!job) return false
    if (siteId && siteId !== 'all' && job.siteId !== siteId) return false
    if (serviceId && serviceId !== 'all' && job.serviceId !== serviceId) return false
    if (startMs !== null && endMs !== null) {
      if (typeof job.createdAt !== 'number' || !Number.isFinite(job.createdAt)) return false
      if (job.createdAt < startMs || job.createdAt > endMs) return false
    }
    return true
  })
}

export function getStatusGroup(status) {
  if (status === 'completed') return 'completed'
  if (IN_FLIGHT_STATUSES.has(status)) return 'active'
  if (PENDING_STATUSES.has(status)) return 'pending'
  if (status === 'cancelled') return 'cancelled'
  return 'other'
}

export function computeDistributionGroups(jobs = []) {
  const counts = { completed: 0, active: 0, pending: 0, cancelled: 0, other: 0 }
  for (const job of Array.isArray(jobs) ? jobs : []) {
    const g = getStatusGroup(job?.status)
    counts[g] += 1
  }
  const total = Object.values(counts).reduce((s, n) => s + n, 0)
  return STATUS_GROUPS.map((meta) => ({
    ...meta,
    value: counts[meta.key],
    pct: total > 0 ? Number(((counts[meta.key] / total) * 100).toFixed(1)) : 0,
  })).filter((g) => g.value > 0 || g.key !== 'other')
}

export function computeAvgResolution(jobs = []) {
  const samples = (Array.isArray(jobs) ? jobs : [])
    .filter(
      (j) =>
        j &&
        j.status === 'completed' &&
        typeof j.createdAt === 'number' &&
        Number.isFinite(j.createdAt) &&
        typeof j.completedAt === 'number' &&
        Number.isFinite(j.completedAt) &&
        j.completedAt >= j.createdAt,
    )
    .map((j) => (j.completedAt - j.createdAt) / 3600000)

  if (samples.length === 0) return { avgHours: null, sampleCount: 0 }
  const sum = samples.reduce((acc, v) => acc + v, 0)
  return {
    avgHours: Number((sum / samples.length).toFixed(1)),
    sampleCount: samples.length,
  }
}

export function computePreviousPeriodComparison({
  allJobs = [],
  bounds,
  siteId = 'all',
  serviceId = 'all',
  currentCount = 0,
} = {}) {
  if (!bounds?.valid || bounds.startMs === null || bounds.endMs === null) return null
  const prevEnd = bounds.startMs - 1
  const prevStart = prevEnd - bounds.spanMs + 1
  const prevJobs = filterReportJobs({
    jobs: allJobs,
    startMs: prevStart,
    endMs: prevEnd,
    siteId,
    serviceId,
  })
  const prevCount = prevJobs.length
  // Omit comparison when no valid historical baseline exists
  if (prevCount === 0) return null
  const diff = currentCount - prevCount
  const pct = Math.round((diff / prevCount) * 100)
  return {
    prevCount,
    diff,
    pct,
    direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat',
    label:
      diff === 0
        ? 'No change vs prior period'
        : `${diff > 0 ? '+' : ''}${pct}% vs prior ${bounds.spanDays}d`,
  }
}

export function computeReportMetrics({ filteredJobs = [], invoices = [] } = {}) {
  const jobs = Array.isArray(filteredJobs) ? filteredJobs : []
  const total = jobs.length
  const completed = jobs.filter((j) => j.status === 'completed').length
  const active = jobs.filter((j) => OPEN_STATUSES.has(j.status)).length
  const cancelled = jobs.filter((j) => j.status === 'cancelled').length
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : null
  const { avgHours, sampleCount } = computeAvgResolution(jobs)

  const jobIds = new Set(jobs.map((j) => j.id))
  const unpaidInvoices = (Array.isArray(invoices) ? invoices : []).filter(
    (inv) => inv && jobIds.has(inv.jobId) && inv.status !== 'void' && inv.status !== 'paid',
  )
  const outstandingAmount = unpaidInvoices.reduce(
    (sum, inv) => sum + Math.max(0, Number(inv.balanceDue ?? inv.total ?? 0) || 0),
    0,
  )

  return {
    total,
    completed,
    active,
    cancelled,
    completionRate,
    avgResolutionHours: avgHours,
    resolutionSampleCount: sampleCount,
    outstandingAmount,
    outstandingInvoiceCount: unpaidInvoices.length,
  }
}

function startOfWeekMon(ts) {
  const d = new Date(ts)
  const local = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
  const dow = local.getDay()
  const diff = dow === 0 ? -6 : 1 - dow
  local.setDate(local.getDate() + diff)
  return local.getTime()
}

export function computeGroupedTrendSeries({
  jobs = [],
  bounds,
  granularity = 'weekly',
} = {}) {
  if (!bounds?.valid || bounds.startMs === null || bounds.endMs === null) return []
  const { startMs, endMs } = bounds
  const buckets = []

  if (granularity === 'daily') {
    const cur = new Date(startMs)
    const cursor = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate(), 0, 0, 0, 0)
    // Cap daily range to keep readable charts; aggregate up to 120 days max
    let guard = 0
    while (cursor.getTime() <= endMs && guard < 120) {
      const bStart = cursor.getTime()
      const bEnd = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate(),
        23,
        59,
        59,
        999,
      ).getTime()
      buckets.push({
        key: toLocalIsoDate(cursor),
        label: cursor.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        start: bStart,
        end: bEnd,
        created: 0,
        completed: 0,
      })
      cursor.setDate(cursor.getDate() + 1)
      guard += 1
    }
  } else if (granularity === 'monthly') {
    const s = new Date(startMs)
    const cursor = new Date(s.getFullYear(), s.getMonth(), 1, 0, 0, 0, 0)
    let guard = 0
    while (cursor.getTime() <= endMs && guard < 36) {
      const bStart = Math.max(startMs, cursor.getTime())
      const nextMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1, 0, 0, 0, 0)
      const bEnd = Math.min(endMs, nextMonth.getTime() - 1)
      buckets.push({
        key: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`,
        label: cursor.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        start: bStart,
        end: bEnd,
        created: 0,
        completed: 0,
      })
      cursor.setMonth(cursor.getMonth() + 1)
      guard += 1
    }
  } else {
    // Weekly (Monday-based local buckets)
    let cursor = startOfWeekMon(startMs)
    let guard = 0
    while (cursor <= endMs && guard < 54) {
      const bStart = Math.max(startMs, cursor)
      const nextWeek = new Date(cursor)
      nextWeek.setDate(nextWeek.getDate() + 7)
      const bEnd = Math.min(endMs, nextWeek.getTime() - 1)
      const labelDate = new Date(bStart)
      buckets.push({
        key: toLocalIsoDate(labelDate),
        label: labelDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        start: bStart,
        end: bEnd,
        created: 0,
        completed: 0,
      })
      cursor = nextWeek.getTime()
      guard += 1
    }
  }

  for (const job of Array.isArray(jobs) ? jobs : []) {
    if (typeof job.createdAt === 'number' && Number.isFinite(job.createdAt)) {
      if (job.createdAt >= startMs && job.createdAt <= endMs) {
        const b = buckets.find((x) => job.createdAt >= x.start && job.createdAt <= x.end)
        if (b) b.created += 1
      }
    }
    if (
      job.status === 'completed' &&
      typeof job.completedAt === 'number' &&
      Number.isFinite(job.completedAt) &&
      job.completedAt >= startMs &&
      job.completedAt <= endMs
    ) {
      const b = buckets.find((x) => job.completedAt >= x.start && job.completedAt <= x.end)
      if (b) b.completed += 1
    }
  }

  return buckets.map(({ key, label, created, completed }) => ({ key, label, created, completed }))
}

export function buildCategoryPerformance(jobs = []) {
  const map = new Map()
  for (const job of Array.isArray(jobs) ? jobs : []) {
    if (!job) continue
    const id = job.serviceId || 'other'
    const entry = map.get(id) || {
      id,
      serviceId: id,
      name: getServiceById(id)?.name || id,
      total: 0,
      completed: 0,
      active: 0,
      inFlight: 0,
      pending: 0,
      cancelled: 0,
      other: 0,
      jobs: [],
    }
    entry.total += 1
    entry.jobs.push(job)
    const g = getStatusGroup(job.status)
    if (g === 'completed') entry.completed += 1
    else if (g === 'active') {
      entry.active += 1
      entry.inFlight += 1
    } else if (g === 'pending') {
      entry.active += 1
      entry.pending += 1
    } else if (g === 'cancelled') entry.cancelled += 1
    else entry.other += 1
    map.set(id, entry)
  }

  return [...map.values()].map((row) => {
    const { avgHours, sampleCount } = computeAvgResolution(row.jobs)
    const completionRate = row.total > 0 ? Number(((row.completed / row.total) * 100).toFixed(1)) : 0
    return {
      id: row.id,
      serviceId: row.serviceId,
      name: row.name,
      total: row.total,
      completed: row.completed,
      active: row.active,
      inFlight: row.inFlight,
      pending: row.pending,
      cancelled: row.cancelled,
      other: row.other,
      completionRate,
      avgResolutionHours: avgHours,
      resolutionSampleCount: sampleCount,
    }
  })
}

export function buildSitePerformanceRows(sites = [], jobs = []) {
  return (Array.isArray(sites) ? sites : [])
    .filter((s) => !s.archived)
    .map((site) => {
      const siteJobs = (Array.isArray(jobs) ? jobs : []).filter(
        (j) => j && (j.siteId === site.id || (!j.siteId && j.siteLabel === site.name)),
      )
      const completed = siteJobs.filter((j) => j.status === 'completed').length
      const active = siteJobs.filter((j) => OPEN_STATUSES.has(j.status)).length
      const cancelled = siteJobs.filter((j) => j.status === 'cancelled').length
      const other = Math.max(0, siteJobs.length - completed - active - cancelled)
      const { avgHours, sampleCount } = computeAvgResolution(siteJobs)
      return {
        id: site.id,
        siteId: site.id,
        name: site.name,
        subtitle: [site.city, site.pincode].filter(Boolean).join(' · '),
        total: siteJobs.length,
        completed,
        active,
        cancelled,
        other,
        completionRate: siteJobs.length > 0 ? Number(((completed / siteJobs.length) * 100).toFixed(1)) : 0,
        avgResolutionHours: avgHours,
        resolutionSampleCount: sampleCount,
      }
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total)
}

export function sortPerformanceRows(rows = [], sortKey = 'total', sortDir = 'desc') {
  const dir = sortDir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    if (sortKey === 'name') {
      return a.name.localeCompare(b.name) * dir
    }
    const av = Number(a[sortKey] ?? 0)
    const bv = Number(b[sortKey] ?? 0)
    if (av !== bv) return (av - bv) * dir
    return a.name.localeCompare(b.name)
  })
}

export function computePerformanceTotals(rows = []) {
  const totals = rows.reduce(
    (acc, r) => ({
      total: acc.total + r.total,
      completed: acc.completed + r.completed,
      active: acc.active + r.active,
      cancelled: acc.cancelled + r.cancelled,
      other: acc.other + (r.other || 0),
    }),
    { total: 0, completed: 0, active: 0, cancelled: 0, other: 0 },
  )
  // Aggregate ratio, NEVER average of category percentages
  const completionRate =
    totals.total > 0 ? Number(((totals.completed / totals.total) * 100).toFixed(1)) : 0
  return { ...totals, completionRate }
}

function joinListNatural(names = []) {
  if (names.length <= 1) return names[0] || ''
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

export function buildReportInsights({
  byCategory = [],
  outstandingAmount = 0,
  outstandingInvoiceCount = 0,
} = {}) {
  const insights = []

  // 1. Highest Demand (tie-aware)
  if (byCategory.length > 0) {
    const maxTotal = Math.max(...byCategory.map((c) => c.total))
    if (maxTotal > 0) {
      const leaders = byCategory.filter((c) => c.total === maxTotal).map((c) => c.name)
      insights.push({
        id: 'demand',
        label: 'HIGHEST DEMAND',
        headline: joinListNatural(leaders.slice(0, 3)) + (leaders.length > 3 ? ` +${leaders.length - 3}` : ''),
        detail: `${maxTotal} ${maxTotal === 1 ? 'request' : 'requests'}${leaders.length > 1 ? ' each' : ''}`,
      })
    }
  }

  // 2. Highest Completion Rate (require >= 2 requests so 1/1 doesn't mislead)
  const eligible = byCategory.filter((c) => c.total >= 2 && c.completed > 0)
  if (eligible.length > 0) {
    const maxRate = Math.max(...eligible.map((c) => c.completionRate))
    const leaders = eligible.filter((c) => c.completionRate === maxRate)
    const names = joinListNatural(leaders.slice(0, 2).map((c) => c.name))
    const sample =
      leaders.length === 1
        ? `${leaders[0].completed} of ${leaders[0].total} requests`
        : `${leaders.length} categories tied (min. 2 requests each)`
    insights.push({
      id: 'completion',
      label: 'HIGHEST COMPLETION RATE',
      headline: names,
      detail: `${maxRate.toFixed(maxRate % 1 === 0 ? 0 : 1)}% · ${sample}`,
    })
  }

  // 3. Outstanding Payments (only when > 0)
  if (outstandingAmount > 0) {
    insights.push({
      id: 'payments',
      label: 'OUTSTANDING PAYMENTS',
      headline: `${formatInr(outstandingAmount)} pending`,
      detail:
        outstandingInvoiceCount > 0
          ? `${outstandingInvoiceCount} unpaid ${outstandingInvoiceCount === 1 ? 'invoice' : 'invoices'}`
          : '',
      actionLabel: 'View invoices',
      to: '/client/invoices',
    })
  }

  return insights
}
