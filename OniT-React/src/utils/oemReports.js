// Pure analytics & aggregation helpers for OEM & Manufacturer MIS Reports & Analytics.
// Reuses canonical warranty classification, TAT calculations, and Corporate Reports date/trend utilities.
// Every metric, chart series, comparison, and insight derives strictly from real OEM records.

import { getServiceById } from '../data/catalog.js'
import {
  computeGroupedTrendSeries,
  formatInr,
  formatResolutionDuration,
  resolveDateBounds,
  toLocalIsoDate,
} from './corporateReports.js'
import {
  classifyOemWarranty,
  computeOemKpis,
  computeOemTatPerformance,
  computeTicketTat,
  DEFAULT_TAT_TARGETS,
  VALID_OEM_SERVICE_TYPES,
  WARRANTY_LABELS,
} from './oemAnalytics.js'

export {
  computeGroupedTrendSeries,
  formatInr,
  formatResolutionDuration,
  resolveDateBounds,
  toLocalIsoDate,
  DEFAULT_TAT_TARGETS,
  VALID_OEM_SERVICE_TYPES,
  WARRANTY_LABELS,
}

export const SERVICE_TYPE_COLORS = Object.freeze({
  Repair: '#00766C',
  Installation: '#4387C7',
  Inspection: '#E6A23C',
  Maintenance: '#8B75CE',
})

const FALLBACK_SERVICE_TYPE_COLORS = ['#64748B', '#0EA5E9', '#D97706', '#475569']

export const WARRANTY_BUCKET_META = Object.freeze([
  { key: 'in_warranty', label: 'In warranty', color: '#00766C' },
  { key: 'out_of_warranty', label: 'Out of warranty', color: '#64748B' },
  { key: 'pending_verification', label: 'Unknown / pending check', color: '#D97706' },
  { key: 'not_applicable', label: 'Not applicable', color: '#94A3B8' },
])

export function formatMisInr(amount) {
  const num = Number(amount)
  if (!Number.isFinite(num)) return '—'
  return '₹' + Math.round(num).toLocaleString('en-IN')
}

export function formatMisTatHours(hours) {
  if (typeof hours !== 'number' || !Number.isFinite(hours) || hours < 0) return '—'
  if (hours >= 48) {
    return `${Number((hours / 24).toFixed(1))} days`
  }
  return `${Number(hours.toFixed(1))} hrs`
}

export function getServiceTypeColor(typeName, idx = 0) {
  return (
    SERVICE_TYPE_COLORS[typeName] ||
    FALLBACK_SERVICE_TYPE_COLORS[idx % FALLBACK_SERVICE_TYPE_COLORS.length]
  )
}

export function getActiveOemModels(products = [], selectedCategory = 'all') {
  const list = Array.isArray(products) ? products.filter((p) => p && !p.archived) : []
  if (!selectedCategory || selectedCategory === 'all') return list
  return list.filter((p) => p.serviceId === selectedCategory)
}

export function filterOemMisJobs({
  jobs = [],
  startMs = null,
  endMs = null,
  selectedCategory = 'all',
  modelFilter = 'all',
  typeFilter = 'all',
  warrantyFilter = 'all',
} = {}) {
  return (Array.isArray(jobs) ? jobs : []).filter((job) => {
    if (!job) return false
    if (selectedCategory && selectedCategory !== 'all' && job.serviceId !== selectedCategory) {
      return false
    }
    if (modelFilter && modelFilter !== 'all' && job.productId !== modelFilter) {
      return false
    }
    const st = job.serviceType || 'Repair'
    if (typeFilter && typeFilter !== 'all' && st !== typeFilter) {
      return false
    }
    if (
      warrantyFilter &&
      warrantyFilter !== 'all' &&
      classifyOemWarranty(job) !== warrantyFilter
    ) {
      return false
    }
    if (startMs !== null && endMs !== null) {
      if (typeof job.createdAt !== 'number' || !Number.isFinite(job.createdAt)) return false
      if (job.createdAt < startMs || job.createdAt > endMs) return false
    }
    return true
  })
}

export function computeOemMisKpis({
  jobs = [],
  now = Date.now(),
  targets = DEFAULT_TAT_TARGETS,
} = {}) {
  const list = Array.isArray(jobs) ? jobs.filter(Boolean) : []
  const total = list.length
  const completed = list.filter((j) => j.status === 'completed').length
  const installations = list.filter((j) => j.serviceType === 'Installation').length
  const repairs = list.filter((j) => (j.serviceType || 'Repair') === 'Repair').length
  const warrantyCalls = list.filter((j) => classifyOemWarranty(j) === 'in_warranty').length
  const warrantyPct = total > 0 ? Math.round((warrantyCalls / total) * 100) : null
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : null
  const tatPerf = computeOemTatPerformance(list, now, targets)
  const kpis = computeOemKpis(list, now, targets)

  return {
    total,
    completed,
    installations,
    repairs,
    warrantyCalls,
    warrantyPct,
    completionRate,
    avgTatHours: kpis.avgTatHours,
    withinTargetPct: tatPerf.withinPct,
    tatSampleCount: tatPerf.resolvedTotal,
  }
}

export function computeOemPreviousComparisons({
  allJobs = [],
  bounds,
  selectedCategory = 'all',
  modelFilter = 'all',
  typeFilter = 'all',
  warrantyFilter = 'all',
  currentKpis,
  targets = DEFAULT_TAT_TARGETS,
} = {}) {
  if (!bounds?.valid || bounds.startMs === null || bounds.endMs === null || !currentKpis) {
    return { total: null, completionRate: null, avgTatHours: null, warrantyCalls: null }
  }

  const prevEnd = bounds.startMs - 1
  const prevStart = prevEnd - bounds.spanMs + 1
  const prevJobs = filterOemMisJobs({
    jobs: allJobs,
    startMs: prevStart,
    endMs: prevEnd,
    selectedCategory,
    modelFilter,
    typeFilter,
    warrantyFilter,
  })

  if (prevJobs.length === 0) {
    return { total: null, completionRate: null, avgTatHours: null, warrantyCalls: null }
  }

  const prevKpis = computeOemMisKpis({ jobs: prevJobs, now: prevEnd, targets })
  const spanLabel = `prior ${bounds.spanDays}d`

  const buildCountDelta = (cur, prev) => {
    if (!Number.isFinite(prev) || prev <= 0) return null
    const diff = cur - prev
    if (diff === 0) return { diff: 0, pct: 0, direction: 'flat', label: `No change vs ${spanLabel}` }
    const pct = Math.round((diff / prev) * 100)
    return {
      diff,
      pct,
      direction: diff > 0 ? 'up' : 'down',
      label: `${diff > 0 ? '+' : ''}${pct}% vs ${spanLabel}`,
    }
  }

  const buildPctPtDelta = (cur, prev) => {
    if (cur === null || prev === null) return null
    const diff = cur - prev
    if (diff === 0) return { diff: 0, direction: 'flat', label: `No change vs ${spanLabel}` }
    return {
      diff,
      direction: diff > 0 ? 'up' : 'down',
      label: `${diff > 0 ? '+' : ''}${diff} pts vs ${spanLabel}`,
    }
  }

  const buildTatDelta = (cur, prev) => {
    if (cur === null || prev === null || prev <= 0) return null
    const diff = Number((cur - prev).toFixed(1))
    if (diff === 0) return { diff: 0, direction: 'flat', label: `No change vs ${spanLabel}` }
    const pct = Math.round((diff / prev) * 100)
    return {
      diff,
      pct,
      direction: diff > 0 ? 'up' : 'down',
      label: `${diff > 0 ? '+' : ''}${pct}% vs ${spanLabel}`,
    }
  }

  return {
    total: buildCountDelta(currentKpis.total, prevKpis.total),
    completionRate: buildPctPtDelta(currentKpis.completionRate, prevKpis.completionRate),
    avgTatHours: buildTatDelta(currentKpis.avgTatHours, prevKpis.avgTatHours),
    warrantyCalls: buildCountDelta(currentKpis.warrantyCalls, prevKpis.warrantyCalls),
  }
}

export function computeServiceTypeDistribution(jobs = []) {
  const counts = new Map()
  for (const job of Array.isArray(jobs) ? jobs : []) {
    if (!job) continue
    const st = job.serviceType || 'Repair'
    counts.set(st, (counts.get(st) || 0) + 1)
  }

  const total = [...counts.values()].reduce((s, n) => s + n, 0)
  const orderedKeys = [
    ...VALID_OEM_SERVICE_TYPES.filter((k) => counts.has(k)),
    ...[...counts.keys()].filter((k) => !VALID_OEM_SERVICE_TYPES.includes(k)).sort(),
  ]

  // Show canonical 4 types sorted by count descending for readability; include any extra types
  const rows = orderedKeys
    .map((name, idx) => {
      const value = counts.get(name) || 0
      return {
        key: name,
        name,
        value,
        pct: total > 0 ? Number(((value / total) * 100).toFixed(1)) : 0,
        color: getServiceTypeColor(name, idx),
      }
    })
    .sort((a, b) => b.value - a.value)

  return { total, rows }
}

export function computeDetailedTatBreakdown({
  jobs = [],
  now = Date.now(),
  targets = DEFAULT_TAT_TARGETS,
} = {}) {
  let resolvedWithin = 0
  let resolvedLate = 0
  let activeOnTrack = 0
  let activeAtRisk = 0
  let activeOverdue = 0
  let missingData = 0
  let excluded = 0
  const elapsedSamples = []

  for (const job of Array.isArray(jobs) ? jobs : []) {
    if (!job) continue
    const tat = computeTicketTat(job, now, targets)
    if (tat.state === 'resolved_within_target') {
      resolvedWithin += 1
      if (Number.isFinite(tat.elapsedHours)) elapsedSamples.push(tat.elapsedHours)
    } else if (tat.state === 'resolved_late') {
      resolvedLate += 1
      if (Number.isFinite(tat.elapsedHours)) elapsedSamples.push(tat.elapsedHours)
    } else if (tat.state === 'on_track') {
      activeOnTrack += 1
    } else if (tat.state === 'at_risk') {
      activeAtRisk += 1
    } else if (tat.state === 'overdue') {
      activeOverdue += 1
    } else if (tat.state === 'excluded') {
      excluded += 1
    } else {
      missingData += 1
    }
  }

  const resolvedTotal = resolvedWithin + resolvedLate
  const activeTotal = activeOnTrack + activeAtRisk + activeOverdue
  const withinTargetPct =
    resolvedTotal > 0 ? Math.round((resolvedWithin / resolvedTotal) * 100) : null
  const avgTatHours =
    elapsedSamples.length > 0
      ? Number((elapsedSamples.reduce((s, v) => s + v, 0) / elapsedSamples.length).toFixed(1))
      : null

  return {
    resolvedWithin,
    resolvedLate,
    resolvedTotal,
    activeOnTrack,
    activeAtRisk,
    activeOverdue,
    activeTotal,
    missingData,
    excluded,
    applicableTotal: resolvedTotal + activeTotal + missingData,
    withinTargetPct,
    avgTatHours,
  }
}

export function computeDetailedWarrantyAnalysis(jobs = []) {
  const counts = {
    in_warranty: 0,
    out_of_warranty: 0,
    pending_verification: 0,
    not_applicable: 0,
  }
  const byCatMap = new Map()

  for (const job of Array.isArray(jobs) ? jobs : []) {
    if (!job) continue
    const bucket = classifyOemWarranty(job)
    counts[bucket] += 1

    const catId = job.serviceId || 'other'
    const entry = byCatMap.get(catId) || {
      serviceId: catId,
      name: getServiceById(catId)?.name || catId,
      inWarranty: 0,
      outOfWarranty: 0,
      pending: 0,
      total: 0,
    }
    entry.total += 1
    if (bucket === 'in_warranty') entry.inWarranty += 1
    else if (bucket === 'out_of_warranty') entry.outOfWarranty += 1
    else if (bucket === 'pending_verification') entry.pending += 1
    byCatMap.set(catId, entry)
  }

  const total = Object.values(counts).reduce((s, n) => s + n, 0)
  const buckets = WARRANTY_BUCKET_META.map((meta) => ({
    ...meta,
    value: counts[meta.key],
    pct: total > 0 ? Number(((counts[meta.key] / total) * 100).toFixed(1)) : 0,
  })).filter((b) => b.value > 0 || b.key !== 'not_applicable')

  const byCategory = [...byCatMap.values()].sort(
    (a, b) => b.inWarranty - a.inWarranty || b.total - a.total,
  )

  return { total, buckets, byCategory }
}

export function computeOperationalCosts({
  filteredJobs = [],
  partsUsage = [],
  invoices = [],
} = {}) {
  const jobIds = new Set((Array.isArray(filteredJobs) ? filteredJobs : []).map((j) => j?.id).filter(Boolean))

  const matchedParts = (Array.isArray(partsUsage) ? partsUsage : []).filter(
    (u) => u && jobIds.has(u.jobId),
  )
  const partsCost = matchedParts.reduce(
    (sum, u) => sum + Math.max(0, Number(u.totalCost) || 0),
    0,
  )

  const matchedInvoices = (Array.isArray(invoices) ? invoices : []).filter(
    (inv) => inv && jobIds.has(inv.jobId) && inv.status !== 'void',
  )

  const outstandingItems = matchedInvoices.filter((inv) => inv.status !== 'paid')
  const outstandingInvoices = outstandingItems.reduce(
    (sum, inv) => sum + Math.max(0, Number(inv.balanceDue ?? inv.total ?? 0) || 0),
    0,
  )

  const paidItems = matchedInvoices.filter((inv) => inv.status === 'paid')
  const paidInvoicesTotal = paidItems.reduce(
    (sum, inv) => sum + Math.max(0, Number(inv.total ?? 0) || 0),
    0,
  )

  return {
    partsCost,
    partsUsageCount: matchedParts.length,
    outstandingInvoices,
    outstandingInvoiceCount: outstandingItems.length,
    paidInvoicesTotal,
    paidInvoiceCount: paidItems.length,
    hasAnyFinancialRecords: matchedParts.length > 0 || matchedInvoices.length > 0,
  }
}

function summarizePerformanceGroup(groupJobs, now, targets) {
  const total = groupJobs.length
  const completed = groupJobs.filter((j) => j.status === 'completed').length
  const warrantyCount = groupJobs.filter((j) => classifyOemWarranty(j) === 'in_warranty').length
  const tatList = groupJobs.map((j) => computeTicketTat(j, now, targets))
  const completedSamples = tatList
    .filter((t) => t.state === 'resolved_within_target' || t.state === 'resolved_late')
    .map((t) => t.elapsedHours)
  const avgTatHours =
    completedSamples.length > 0
      ? Number((completedSamples.reduce((s, v) => s + v, 0) / completedSamples.length).toFixed(1))
      : null
  const completionRate = total > 0 ? Number(((completed / total) * 100).toFixed(1)) : null

  return {
    total,
    completed,
    warrantyCount,
    avgTatHours,
    tatSampleCount: completedSamples.length,
    completionRate,
    jobs: groupJobs,
  }
}

export function buildOemPerformanceBreakdown({
  jobs = [],
  products = [],
  mode = 'product',
  now = Date.now(),
  targets = DEFAULT_TAT_TARGETS,
} = {}) {
  const list = Array.isArray(jobs) ? jobs.filter(Boolean) : []
  const prodList = Array.isArray(products) ? products.filter(Boolean) : []
  const prodMap = new Map(prodList.map((p) => [p.id, p]))

  if (mode === 'category') {
    const groups = new Map()
    for (const job of list) {
      const id = job.serviceId || 'other'
      if (!groups.has(id)) groups.set(id, [])
      groups.get(id).push(job)
    }
    return [...groups.entries()].map(([serviceId, groupJobs]) => ({
      id: serviceId,
      name: getServiceById(serviceId)?.name || serviceId,
      subtitle: 'Product category',
      serviceId,
      ...summarizePerformanceGroup(groupJobs, now, targets),
    }))
  }

  if (mode === 'service_type') {
    const groups = new Map()
    for (const job of list) {
      const st = job.serviceType || 'Repair'
      if (!groups.has(st)) groups.set(st, [])
      groups.get(st).push(job)
    }
    return [...groups.entries()].map(([typeName, groupJobs]) => ({
      id: typeName,
      name: typeName,
      subtitle: 'Service type',
      serviceType: typeName,
      ...summarizePerformanceGroup(groupJobs, now, targets),
    }))
  }

  // Default: 'product' — include registered non-archived products with matching jobs,
  // plus any historical productId referenced by jobs (honest attribution).
  const groups = new Map()
  for (const job of list) {
    const key = job.productId || '__unassigned__'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(job)
  }

  return [...groups.entries()].map(([productId, groupJobs]) => {
    const prod = prodMap.get(productId)
    const serviceId = prod?.serviceId || groupJobs[0]?.serviceId || ''
    const catName = getServiceById(serviceId)?.name || serviceId || 'Unassigned'
    return {
      id: productId,
      productId,
      name: prod?.name || (productId === '__unassigned__' ? 'Unassigned product' : productId),
      sku: prod?.sku || '',
      subtitle: prod?.sku ? `${prod.sku} · ${catName}` : catName,
      serviceId,
      ...summarizePerformanceGroup(groupJobs, now, targets),
    }
  })
}

export function sortOemPerformanceRows(rows = [], sortKey = 'total', sortDir = 'desc') {
  const factor = sortDir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    if (sortKey === 'name') {
      return a.name.localeCompare(b.name) * factor
    }
    const av = a[sortKey]
    const bv = b[sortKey]
    // Always keep unavailable values (null) at the bottom regardless of direction
    if (av === null && bv === null) return b.total - a.total
    if (av === null) return 1
    if (bv === null) return -1
    if (av === bv) return b.total - a.total
    return (av - bv) * factor
  })
}

export function computeOemPerformanceTotals(rows = [], now = Date.now(), targets = DEFAULT_TAT_TARGETS) {
  // Always calculate overall completion and avg TAT from underlying applicable tickets,
  // never by averaging row percentages.
  const allJobs = rows.flatMap((r) => (Array.isArray(r.jobs) ? r.jobs : []))
  const summary = summarizePerformanceGroup(allJobs, now, targets)
  return {
    total: summary.total,
    completed: summary.completed,
    warrantyCount: summary.warrantyCount,
    avgTatHours: summary.avgTatHours,
    completionRate: summary.completionRate,
  }
}

export function computeOemMisInsights({
  serviceDistRows = [],
  productRows = [],
  warrantyByCategory = [],
  categoryRows = [],
} = {}) {
  const pickTopLabel = (items, valueKey, minSample = 1) => {
    const valid = items.filter((item) => Number(item?.[valueKey]) >= minSample)
    if (valid.length === 0) return null
    const maxVal = Math.max(...valid.map((item) => Number(item[valueKey])))
    const winners = valid.filter((item) => Number(item[valueKey]) === maxVal)
    return {
      names: winners.map((w) => w.name),
      value: maxVal,
      tied: winners.length > 1,
    }
  }

  const topServiceType = pickTopLabel(serviceDistRows, 'value', 1)
  const topProductVolume = pickTopLabel(productRows, 'total', 1)
  const topWarrantyCat = pickTopLabel(warrantyByCategory, 'inWarranty', 1)

  const tatEligibleCats = categoryRows.filter(
    (c) => c.avgTatHours !== null && (c.tatSampleCount || 0) >= 1,
  )
  let longestTatCategory = null
  if (tatEligibleCats.length >= 1) {
    const maxTat = Math.max(...tatEligibleCats.map((c) => c.avgTatHours))
    const winners = tatEligibleCats.filter((c) => c.avgTatHours === maxTat)
    longestTatCategory = {
      names: winners.map((w) => w.name),
      value: maxTat,
      sampleCount: winners.reduce((s, w) => s + (w.tatSampleCount || 0), 0),
      tied: winners.length > 1,
    }
  }

  return {
    topServiceType: topServiceType
      ? `${topServiceType.tied ? 'Most requested (tied)' : 'Most requested'}: ${topServiceType.names.join(', ')} (${topServiceType.value} ${topServiceType.value === 1 ? 'ticket' : 'tickets'})`
      : null,
    topProductVolume: topProductVolume
      ? `${topProductVolume.tied ? 'Highest volume (tied)' : 'Highest volume'}: ${topProductVolume.names.join(', ')} (${topProductVolume.value} ${topProductVolume.value === 1 ? 'ticket' : 'tickets'})`
      : null,
    topWarrantyCat: topWarrantyCat
      ? `${topWarrantyCat.tied ? 'Most in-warranty calls (tied)' : 'Most in-warranty calls'}: ${topWarrantyCat.names.join(', ')} (${topWarrantyCat.value})`
      : null,
    longestTatCategory: longestTatCategory
      ? `${longestTatCategory.tied ? 'Longest avg TAT (tied)' : 'Longest avg TAT'}: ${longestTatCategory.names.join(', ')} (${formatMisTatHours(longestTatCategory.value)}, n=${longestTatCategory.sampleCount})`
      : null,
  }
}
