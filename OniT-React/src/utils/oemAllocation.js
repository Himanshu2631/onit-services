// Pure helpers for the redesigned OEM & Manufacturer Technician Allocation workspace.
// Reuses dispatch.js eligibility/ranking and oemAnalytics.js TAT calculations with ZERO duplication.

import { getServiceById } from '../data/catalog.js'
import { getPersonInitials } from './clientProfile.js'
import {
  checkProviderEligibility,
  countOpenJobsForProvider,
  rankEligibleProviders,
} from './dispatch.js'
import {
  computeTicketTat,
  DEFAULT_AT_RISK_RATIO,
  DEFAULT_TAT_TARGETS,
  formatDurationHm,
  tatUrgencyRank,
} from './oemAnalytics.js'

export {
  checkProviderEligibility,
  countOpenJobsForProvider,
  rankEligibleProviders,
  getPersonInitials,
  formatDurationHm,
}

const ACTIVE_ASSIGNED_STATUSES = new Set(['assigned', 'accepted', 'in_progress'])
const PRIORITY_ORDER = ['Urgent', 'High', 'Medium', 'Low']
export { PRIORITY_ORDER }

export function getWorkloadTone(openJobs, maxOpenJobs) {
  if (!Number.isFinite(maxOpenJobs) || maxOpenJobs <= 0) return { pct: 0, tone: 'low' }
  const pct = Math.min(100, Math.round((Math.max(0, openJobs) / maxOpenJobs) * 100))
  if (pct >= 90) return { pct, tone: 'high' }
  if (pct >= 60) return { pct, tone: 'medium' }
  return { pct, tone: 'low' }
}

export function buildVerifiedMatchReasons(provider, job, openJobs) {
  const reasons = []
  if (!provider || !job) return reasons
  const catName = getServiceById(job.serviceId)?.name || job.serviceId

  if (provider.skills?.includes(job.serviceId)) {
    reasons.push(`Matches required ${catName} service skill`)
  }
  if (job.pincode && provider.pincodes?.includes(job.pincode)) {
    reasons.push(`Covers PIN code ${job.pincode}`)
  } else if (Number.isInteger(job.areaIndex) && provider.distanceByArea?.[job.areaIndex] !== undefined) {
    reasons.push('Covers selected service area')
  }
  if (provider.availability === 'available') {
    reasons.push('Marked available for assignment')
  }
  const maxJobs = provider.maxOpenJobs ?? 4
  if (Number.isFinite(openJobs) && openJobs < maxJobs) {
    const remaining = maxJobs - openJobs
    reasons.push(`Has ${remaining} remaining job ${remaining === 1 ? 'slot' : 'slots'} (${openJobs} of ${maxJobs} active)`)
  }
  if (!job.rejectedByProviderIds?.includes(provider.id)) {
    reasons.push('No prior rejection on this ticket')
  }
  return reasons
}

export function getIneligibilitySummary(providers = [], job, allJobs = []) {
  const counts = new Map()
  for (const provider of Array.isArray(providers) ? providers : []) {
    const check = checkProviderEligibility(provider, job, allJobs)
    for (const reason of check.reasons) {
      counts.set(reason, (counts.get(reason) || 0) + 1)
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([reason, count]) => ({ reason, count }))
}

export function formatQueueTatText(tat) {
  if (!tat || tat.state === 'unknown' || tat.state === 'excluded') return ''
  if (tat.state === 'overdue') {
    return tat.overdueHours > 0 ? `${formatDurationHm(tat.overdueHours)} overdue` : 'Overdue'
  }
  if (tat.state === 'at_risk') {
    return tat.remainingHours > 0 ? `${formatDurationHm(tat.remainingHours)} left (at risk)` : 'Approaching deadline'
  }
  if (tat.remainingHours > 0) return `${formatDurationHm(tat.remainingHours)} remaining`
  return ''
}

function sanitizeProvider(provider) {
  if (!provider) return null
  return {
    id: provider.id,
    name: provider.name,
    initials: getPersonInitials(provider.name),
    skills: [...(provider.skills || [])],
    pincodes: [...(provider.pincodes || [])],
    availability: provider.availability || 'unavailable',
    maxOpenJobs: provider.maxOpenJobs ?? 4,
    sampleRating: provider.sampleRating ?? null,
    baseOpenJobs: provider.baseOpenJobs || 0,
    distanceByArea: provider.distanceByArea ? { ...provider.distanceByArea } : undefined,
  }
}

export function enrichUnassignedQueue({
  oemJobs = [],
  allJobs = [],
  products = [],
  providers = [],
  now = Date.now(),
  targets = DEFAULT_TAT_TARGETS,
  atRiskRatio = DEFAULT_AT_RISK_RATIO,
} = {}) {
  const prodMap = new Map((Array.isArray(products) ? products : []).map((p) => [p.id, p]))

  return (Array.isArray(oemJobs) ? oemJobs : [])
    .filter((j) => j && !['completed', 'cancelled'].includes(j.status) && !j.assignedProviderId)
    .map((job) => {
      const product = job.productId ? prodMap.get(job.productId) || null : null
      const categoryName = getServiceById(job.serviceId)?.name || job.serviceId || ''
      const tat = computeTicketTat(job, now, targets, atRiskRatio)
      const ranked = rankEligibleProviders(providers, job, allJobs).map((entry, idx) => {
        const safe = sanitizeProvider(entry.provider)
        const workload = getWorkloadTone(entry.openJobs, safe.maxOpenJobs)
        return {
          provider: safe,
          openJobs: entry.openJobs,
          maxOpenJobs: safe.maxOpenJobs,
          remainingSlots: Math.max(0, safe.maxOpenJobs - entry.openJobs),
          workloadPct: workload.pct,
          workloadTone: workload.tone,
          km: entry.km,
          score: entry.score,
          isTopRanked: idx === 0,
          reasons: buildVerifiedMatchReasons(entry.provider, job, entry.openJobs),
        }
      })

      return {
        id: job.id,
        job,
        product,
        productSku: product?.sku || '',
        productName: product?.name || categoryName,
        categoryName,
        priority: PRIORITY_ORDER.includes(job.priority) ? job.priority : 'Medium',
        tat,
        tatText: formatQueueTatText(tat),
        rankedCandidates: ranked,
        eligibleCount: ranked.length,
        hasEligible: ranked.length > 0,
        ineligibilityReasons:
          ranked.length === 0 ? getIneligibilitySummary(providers, job, allJobs) : [],
        searchHaystack: [
          job.ref,
          job.id,
          product?.name,
          product?.sku,
          job.serviceType,
          categoryName,
          job.pincode,
          job.siteLabel,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })
}

export function computeAllocationSummary(queue = []) {
  const list = Array.isArray(queue) ? queue : []
  const unassignedCount = list.length
  const urgentCount = list.filter((item) => item.priority === 'Urgent').length
  const atRiskOrOverdueCount = list.filter(
    (item) => item.tat.state === 'at_risk' || item.tat.state === 'overdue',
  ).length
  const uniqueTechIds = new Set()
  for (const item of list) {
    for (const c of item.rankedCandidates) uniqueTechIds.add(c.provider.id)
  }

  return {
    unassignedCount,
    urgentCount,
    eligibleTechniciansCount: uniqueTechIds.size,
    atRiskOrOverdueCount,
  }
}

export function filterAndSortAllocationQueue(
  queue = [],
  {
    search = '',
    priorityFilter = 'all',
    serviceTypeFilter = 'all',
    eligibilityFilter = 'all',
    tatFocus = 'all',
    sortBy = 'urgency',
  } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  const filtered = (Array.isArray(queue) ? queue : []).filter((item) => {
    if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false
    if (serviceTypeFilter !== 'all' && (item.job.serviceType || 'Repair') !== serviceTypeFilter) {
      return false
    }
    if (eligibilityFilter === 'available' && !item.hasEligible) return false
    if (eligibilityFilter === 'none' && item.hasEligible) return false
    if (tatFocus === 'at_risk_overdue') {
      if (item.tat.state !== 'at_risk' && item.tat.state !== 'overdue') return false
    }
    if (q && !item.searchHaystack.includes(q)) return false
    return true
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'nearest_deadline') {
      return (a.tat.deadlineAt ?? Number.MAX_SAFE_INTEGER) - (b.tat.deadlineAt ?? Number.MAX_SAFE_INTEGER)
    }
    if (sortBy === 'most_overdue') {
      const ov = (b.tat.overdueHours || 0) - (a.tat.overdueHours || 0)
      if (ov !== 0) return ov
      return (b.tat.elapsedHours || 0) - (a.tat.elapsedHours || 0)
    }
    if (sortBy === 'oldest') return (a.job.createdAt || 0) - (b.job.createdAt || 0)
    if (sortBy === 'newest') return (b.job.createdAt || 0) - (a.job.createdAt || 0)

    // Default: operational urgency (priority rank + TAT urgency + deadline)
    const pRank = (p) => {
      if (p === 'Urgent') return 0
      if (p === 'High') return 1
      if (p === 'Medium') return 2
      return 3
    }
    const tatDiff = tatUrgencyRank(a.job, a.tat) - tatUrgencyRank(b.job, b.tat)
    if (tatDiff !== 0) return tatDiff
    const pDiff = pRank(a.priority) - pRank(b.priority)
    if (pDiff !== 0) return pDiff
    return (a.tat.deadlineAt ?? Number.MAX_SAFE_INTEGER) - (b.tat.deadlineAt ?? Number.MAX_SAFE_INTEGER)
  })
}

export function buildTechnicianWorkloadRows({
  providers = [],
  allJobs = [],
  oemJobs = [],
  oemCategories = [],
} = {}) {
  const oemCatSet = new Set(Array.isArray(oemCategories) ? oemCategories : [])
  return (Array.isArray(providers) ? providers : []).map((provider) => {
    const safe = sanitizeProvider(provider)
    const activeJobs = countOpenJobsForProvider(provider, allJobs)
    const maxJobs = safe.maxOpenJobs
    const remainingSlots = Math.max(0, maxJobs - activeJobs)
    const workload = getWorkloadTone(activeJobs, maxJobs)
    const oemAssignedTickets = (Array.isArray(oemJobs) ? oemJobs : []).filter(
      (j) =>
        j &&
        j.assignedProviderId === provider.id &&
        ACTIVE_ASSIGNED_STATUSES.has(j.status),
    )
    const matchedCategories = safe.skills
      .filter((sid) => oemCatSet.size === 0 || oemCatSet.has(sid))
      .map((sid) => ({ serviceId: sid, name: getServiceById(sid)?.name || sid }))

    return {
      ...safe,
      activeJobs,
      maxJobs,
      remainingSlots,
      utilizationPct: workload.pct,
      workloadTone: workload.tone,
      matchedCategories,
      oemAssignedTickets,
    }
  })
}
