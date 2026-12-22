// Pure helpers for the redesigned OEM & Manufacturer TAT Monitoring workspace.
// Reuses canonical TAT calculations from oemAnalytics.js — zero duplicate business rules.

import { getServiceById } from '../data/catalog.js'
import { getPersonInitials } from './clientProfile.js'
import {
  computeOemTatPerformance,
  computeTicketTat,
  DEFAULT_AT_RISK_RATIO,
  DEFAULT_TAT_TARGETS,
  formatDurationHm,
  tatUrgencyRank,
} from './oemAnalytics.js'

export {
  DEFAULT_AT_RISK_RATIO,
  DEFAULT_TAT_TARGETS,
  formatDurationHm,
  getPersonInitials,
  tatUrgencyRank,
}

export const AT_RISK_OPTIONS = Object.freeze([
  { value: 0.15, label: '15% remaining' },
  { value: 0.25, label: '25% remaining' },
  { value: 0.35, label: '35% remaining' },
])

export const PRIORITY_ORDER = Object.freeze(['Urgent', 'High', 'Medium', 'Low'])

export const PRIORITY_META = Object.freeze({
  Urgent: { label: 'Urgent', tone: 'urgent', color: '#C24141' },
  High: { label: 'High', tone: 'high', color: '#B45309' },
  Medium: { label: 'Medium', tone: 'medium', color: '#2563A6' },
  Low: { label: 'Low', tone: 'low', color: '#64748B' },
})

export function computeTargetConsumptionPct(tat) {
  if (
    !tat ||
    !Number.isFinite(tat.elapsedHours) ||
    !Number.isFinite(tat.targetHours) ||
    tat.targetHours <= 0
  ) {
    return null
  }
  return Number(((tat.elapsedHours / tat.targetHours) * 100).toFixed(1))
}

export function formatTatOutcomeLabel(tat) {
  if (!tat) return '—'
  if (tat.state === 'overdue') {
    return tat.overdueHours > 0 ? `${formatDurationHm(tat.overdueHours)} overdue` : 'Overdue'
  }
  if (tat.state === 'at_risk' || tat.state === 'on_track') {
    return tat.remainingHours > 0 ? `${formatDurationHm(tat.remainingHours)} left` : 'Due now'
  }
  if (tat.state === 'resolved_within_target') {
    return 'Resolved within target'
  }
  if (tat.state === 'resolved_late') {
    return tat.overdueHours > 0
      ? `Resolved ${formatDurationHm(tat.overdueHours)} late`
      : 'Resolved late'
  }
  if (tat.state === 'unknown') {
    return tat.label || 'Missing timestamp'
  }
  return 'Excluded'
}

export function enrichTatRows({
  jobs = [],
  products = [],
  providers = [],
  partsUsage = [],
  now = Date.now(),
  targets = DEFAULT_TAT_TARGETS,
  atRiskRatio = DEFAULT_AT_RISK_RATIO,
} = {}) {
  const prodMap = new Map((Array.isArray(products) ? products : []).map((p) => [p.id, p]))
  const provMap = new Map((Array.isArray(providers) ? providers : []).map((p) => [p.id, p]))
  const partsByJob = new Map()
  for (const u of Array.isArray(partsUsage) ? partsUsage : []) {
    if (!u?.jobId) continue
    if (!partsByJob.has(u.jobId)) partsByJob.set(u.jobId, [])
    partsByJob.get(u.jobId).push(u)
  }

  return (Array.isArray(jobs) ? jobs : [])
    .filter((j) => j && j.status !== 'cancelled')
    .map((job) => {
      const tat = computeTicketTat(job, now, targets, atRiskRatio)
      const product = job.productId ? prodMap.get(job.productId) || null : null
      const provider = job.assignedProviderId ? provMap.get(job.assignedProviderId) || null : null
      const serviceName = getServiceById(job.serviceId)?.name || job.serviceId || ''
      const priority = PRIORITY_META[job.priority] ? job.priority : 'Medium'
      const consumptionPct = computeTargetConsumptionPct(tat)
      const barPct = Math.min(100, Math.max(0, Number(tat.progressPct) || 0))
      const isCompleted = job.status === 'completed'
      const linkedParts = partsByJob.get(job.id) || []

      return {
        id: job.id,
        job,
        tat,
        product,
        productSku: product?.sku || '',
        productName: product?.name || serviceName || 'Service request',
        serviceName,
        priority,
        provider,
        providerName: provider?.name || '',
        providerInitials: provider?.name ? getPersonInitials(provider.name) : '',
        consumptionPct,
        barPct,
        outcomeLabel: formatTatOutcomeLabel(tat),
        isCompleted,
        isActive: !isCompleted,
        linkedParts,
        searchHaystack: [
          job.ref,
          job.id,
          product?.sku,
          product?.name,
          provider?.name,
          serviceName,
          job.serialNumber,
          job.serviceType,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })
}

export function computeTatSummary(rows = [], rawJobs = [], now = Date.now(), targets = DEFAULT_TAT_TARGETS) {
  const list = Array.isArray(rows) ? rows : []
  const onTrack = list.filter((r) => r.tat.state === 'on_track').length
  const atRisk = list.filter((r) => r.tat.state === 'at_risk').length
  const overdue = list.filter((r) => r.tat.state === 'overdue').length
  const resolvedWithin = list.filter((r) => r.tat.state === 'resolved_within_target').length
  const resolvedLate = list.filter((r) => r.tat.state === 'resolved_late').length
  const unknown = list.filter((r) => r.tat.state === 'unknown').length

  const activeValidTotal = onTrack + atRisk + overdue
  const completedTotal = list.filter((r) => r.isCompleted).length
  const activeTotal = list.filter((r) => r.isActive).length
  const unknownActive = list.filter((r) => r.isActive && r.tat.state === 'unknown').length

  // Match MIS Reports canonical resolved-within-target calculation strictly
  const perf = computeOemTatPerformance(rawJobs, now, targets)

  const healthSegments = [
    {
      key: 'on_track',
      label: 'On track',
      value: onTrack,
      color: '#00766C',
      pct: activeValidTotal > 0 ? Math.round((onTrack / activeValidTotal) * 100) : 0,
    },
    {
      key: 'at_risk',
      label: 'At risk',
      value: atRisk,
      color: '#E6A23C',
      pct: activeValidTotal > 0 ? Math.round((atRisk / activeValidTotal) * 100) : 0,
    },
    {
      key: 'overdue',
      label: 'Overdue',
      value: overdue,
      color: '#DC6262',
      pct: activeValidTotal > 0 ? Math.round((overdue / activeValidTotal) * 100) : 0,
    },
  ]

  let healthInsight = null
  if (activeValidTotal === 0) {
    healthInsight = 'No active tickets with valid turnaround timestamps.'
  } else if (overdue > 0) {
    healthInsight = `${overdue} of ${activeValidTotal} active ${activeValidTotal === 1 ? 'ticket has' : 'tickets have'} exceeded ${overdue === 1 ? 'its' : 'their'} turnaround target.`
  } else if (atRisk > 0) {
    healthInsight = `${atRisk} of ${activeValidTotal} active ${activeValidTotal === 1 ? 'ticket is' : 'tickets are'} approaching ${atRisk === 1 ? 'its' : 'their'} deadline.`
  } else {
    healthInsight = `All ${activeValidTotal} active ${activeValidTotal === 1 ? 'ticket is' : 'tickets are'} currently within target.`
  }

  return {
    total: list.length,
    activeTotal,
    completedTotal,
    activeValidTotal,
    onTrack,
    atRisk,
    overdue,
    resolvedWithin,
    resolvedLate,
    resolvedTotal: perf.resolvedTotal,
    withinTargetPct: perf.withinPct,
    unknown,
    unknownActive,
    healthSegments,
    healthInsight,
  }
}

export function filterAndSortTatRows(
  rows = [],
  {
    scopeTab = 'active',
    stateFilter = 'all',
    priorityFilter = 'all',
    modelFilter = 'all',
    search = '',
    sortBy = 'urgency',
  } = {},
) {
  const q = String(search || '').trim().toLowerCase()

  const filtered = (Array.isArray(rows) ? rows : []).filter((row) => {
    if (scopeTab === 'active' && !row.isActive) return false
    if (scopeTab === 'completed' && !row.isCompleted) return false

    if (stateFilter === 'resolved_within_target' && row.tat.state !== 'resolved_within_target') {
      return false
    } else if (stateFilter !== 'all' && stateFilter !== 'resolved_within_target') {
      if (row.tat.state !== stateFilter) return false
    }

    if (priorityFilter !== 'all' && row.priority !== priorityFilter) return false
    if (modelFilter !== 'all' && row.job.productId !== modelFilter) return false
    if (q && !row.searchHaystack.includes(q)) return false
    return true
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'most_overdue') {
      const ovDiff = (b.tat.overdueHours || 0) - (a.tat.overdueHours || 0)
      if (ovDiff !== 0) return ovDiff
      return (b.tat.elapsedHours || 0) - (a.tat.elapsedHours || 0)
    }
    if (sortBy === 'nearest_deadline') {
      const da = a.tat.deadlineAt ?? Number.MAX_SAFE_INTEGER
      const db = b.tat.deadlineAt ?? Number.MAX_SAFE_INTEGER
      return da - db
    }
    if (sortBy === 'longest_elapsed') {
      return (b.tat.elapsedHours ?? -1) - (a.tat.elapsedHours ?? -1)
    }
    if (sortBy === 'newest') {
      return (b.job.createdAt || 0) - (a.job.createdAt || 0)
    }
    // Default: urgency first
    const rankDiff = tatUrgencyRank(a.job, a.tat) - tatUrgencyRank(b.job, b.tat)
    if (rankDiff !== 0) return rankDiff
    const da = a.tat.deadlineAt ?? Number.MAX_SAFE_INTEGER
    const db = b.tat.deadlineAt ?? Number.MAX_SAFE_INTEGER
    return da - db
  })
}
