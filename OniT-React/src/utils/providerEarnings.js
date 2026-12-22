// Pure helpers for the redesigned Partner Dashboard Earnings & Payments page.
// Reuses Indian currency formatting (en-IN) and existing earning record schemas.
// Never invents commission percentages, taxes, GST, bonuses, or bank details.

import { getServiceById } from '../data/catalog.js'

const DAY_MS = 86400000

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function formatInr(amount, hidden = false) {
  if (hidden) return '₹••••'
  const num = Number(amount)
  if (!Number.isFinite(num)) return '—'
  return INR_FORMATTER.format(Math.round(num))
}

export function formatEarningsDate(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) return null
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function buildCsvFilename(now = Date.now()) {
  const d = new Date(now)
  const mon = d.toLocaleString('en-IN', { month: 'short' })
  return `OniT-Earnings-${mon}-${d.getFullYear()}.csv`
}

export function enrichProviderEarnings({ earnings = [], jobs = [], providerId } = {}) {
  if (!providerId) return []
  const jobMap = new Map(
    (Array.isArray(jobs) ? jobs : [])
      .filter((j) => j && j.assignedProviderId === providerId)
      .map((j) => [j.id, j]),
  )

  return (Array.isArray(earnings) ? earnings : [])
    .filter((e) => e && e.providerId === providerId)
    .map((e) => {
      const job = e.jobId ? jobMap.get(e.jobId) || null : null
      const serviceId = job?.serviceId || 'ac-services'
      const serviceName = getServiceById(serviceId)?.name || job?.taskLabel || 'Service'
      const grossAmount = Math.max(0, Math.round(Number(e.grossAmount) || 0))
      const payoutAmount = Math.max(0, Math.round(Number(e.payoutAmount) || 0))
      const calcDiff = Math.max(0, grossAmount - payoutAmount)
      const status = e.status === 'settled' ? 'settled' : 'pending'
      const statusLabel = status === 'settled' ? 'Received' : 'Pending'
      const dateText = formatEarningsDate(e.recordedAt)
      const settledDateText = status === 'settled' ? formatEarningsDate(e.updatedAt) : null

      return {
        ...e,
        job,
        jobRef: job?.ref || e.jobId || '',
        serviceId,
        serviceName,
        grossAmount,
        payoutAmount,
        calcDiff,
        status,
        statusLabel,
        dateText,
        settledDateText,
        searchHaystack: [e.id, job?.ref, e.jobId, serviceName, job?.taskLabel]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })
    .sort((a, b) => (b.recordedAt || 0) - (a.recordedAt || 0))
}

export function filterByRollingRange(enriched = [], rangeDays = 30, now = Date.now()) {
  const cutoff = now - rangeDays * DAY_MS
  return (Array.isArray(enriched) ? enriched : []).filter(
    (e) =>
      typeof e.recordedAt === 'number' &&
      Number.isFinite(e.recordedAt) &&
      e.recordedAt >= cutoff &&
      e.recordedAt <= now + DAY_MS, // include same-day entries across timezone offsets
  )
}

export function computeRangeTotals(items = []) {
  const list = Array.isArray(items) ? items : []
  const settledItems = list.filter((e) => e.status === 'settled')
  const pendingItems = list.filter((e) => e.status === 'pending')
  const settledAmount = settledItems.reduce((s, e) => s + e.payoutAmount, 0)
  const pendingAmount = pendingItems.reduce((s, e) => s + e.payoutAmount, 0)
  const totalAmount = settledAmount + pendingAmount
  const settledPct = totalAmount > 0 ? Number(((settledAmount / totalAmount) * 100).toFixed(1)) : 0
  const pendingPct = totalAmount > 0 ? Number((100 - settledPct).toFixed(1)) : 0

  return {
    totalAmount,
    settledAmount,
    pendingAmount,
    settledCount: settledItems.length,
    pendingCount: pendingItems.length,
    recordCount: list.length,
    settledPct,
    pendingPct,
    pendingItems,
  }
}

// Fixed calendar periods — strictly independent of the rolling 7D/30D/90D selector.
export function computeCalendarSnapshot(allEnriched = [], now = Date.now()) {
  const list = Array.isArray(allEnriched) ? allEnriched : []
  const cur = new Date(now)
  const startToday = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()).getTime()
  const dayOfWeek = (cur.getDay() + 6) % 7 // Monday = 0
  const startWeek = startToday - dayOfWeek * DAY_MS
  const startMonth = new Date(cur.getFullYear(), cur.getMonth(), 1).getTime()

  const sumFrom = (start) =>
    list
      .filter((e) => typeof e.recordedAt === 'number' && e.recordedAt >= start && e.recordedAt <= now + DAY_MS)
      .reduce((s, e) => s + e.payoutAmount, 0)

  const totalAll = list.reduce((s, e) => s + e.payoutAmount, 0)
  const avgPerJob = list.length > 0 ? Math.round(totalAll / list.length) : null

  return {
    today: sumFrom(startToday),
    thisWeek: sumFrom(startWeek),
    thisMonth: sumFrom(startMonth),
    avgPerJob,
    totalRecords: list.length,
  }
}

// Exact reconciled series: Daily for 7d, 5-day intervals for 30d, Weekly for 90d.
export function computeEarningsChartSeries(items = [], rangeDays = 30, now = Date.now()) {
  const list = Array.isArray(items) ? items : []
  const cur = new Date(now)
  const endDay = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1).getTime()
  const startMs = now - rangeDays * DAY_MS

  let stepDays = 1
  if (rangeDays === 30) stepDays = 5
  else if (rangeDays >= 90) stepDays = 7

  const bucketCount = Math.ceil(rangeDays / stepDays)
  const buckets = Array.from({ length: bucketCount }, (_, i) => {
    const bStart = startMs + i * stepDays * DAY_MS
    const bEnd = i === bucketCount - 1 ? endDay + DAY_MS : startMs + (i + 1) * stepDays * DAY_MS
    return {
      label: new Date(bStart).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      start: bStart,
      end: bEnd,
      payout: 0,
      gross: 0,
      count: 0,
      singleJob: null,
    }
  })

  for (const item of list) {
    if (typeof item.recordedAt !== 'number') continue
    const target = buckets.find((b) => item.recordedAt >= b.start && item.recordedAt < b.end)
    if (!target) continue
    target.payout += item.payoutAmount
    target.gross += item.grossAmount
    target.count += 1
    target.singleJob = target.count === 1 ? item : null
  }

  return buckets.map(({ label, payout, gross, count, singleJob }) => ({
    label,
    payout,
    gross,
    count,
    singleJob,
  }))
}

export function filterAndSortHistory(
  rangeItems = [],
  { statusFilter = 'all', search = '', sortBy = 'newest' } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  const filtered = (Array.isArray(rangeItems) ? rangeItems : []).filter((e) => {
    if (statusFilter === 'settled' && e.status !== 'settled') return false
    if (statusFilter === 'pending' && e.status !== 'pending') return false
    if (q && !e.searchHaystack.includes(q)) return false
    return true
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'oldest') return (a.recordedAt || 0) - (b.recordedAt || 0)
    if (sortBy === 'highest') return b.payoutAmount - a.payoutAmount
    if (sortBy === 'lowest') return a.payoutAmount - b.payoutAmount
    return (b.recordedAt || 0) - (a.recordedAt || 0)
  })
}
