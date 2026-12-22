// Pure data selectors and formatting helpers for the redesigned OEM & Manufacturer Overview.
// Reuses canonical calculations from oemAnalytics.js, oemTat.js, oemTickets.js, and customerOverview.js.
// Zero duplicated business rules, zero hardcoded counts/names/dates.

import { getTimeBasedGreeting } from './customerOverview.js'
import {
  classifyOemWarranty,
  computeOemKpis,
  computeOemTatPerformance,
  computeOemTrendSeries,
  computeOemWarrantyDistribution,
  computeTicketTat,
  DEFAULT_AT_RISK_RATIO,
  DEFAULT_TAT_TARGETS,
  formatDurationHm,
  tatUrgencyRank,
  WARRANTY_LABELS,
} from './oemAnalytics.js'
import { computeTatSummary, enrichTatRows } from './oemTat.js'
import { enrichOemTickets } from './oemTickets.js'

export {
  getTimeBasedGreeting,
  classifyOemWarranty,
  computeOemKpis,
  computeOemTatPerformance,
  computeOemTrendSeries,
  computeOemWarrantyDistribution,
  computeTicketTat,
  formatDurationHm,
  WARRANTY_LABELS,
  DEFAULT_TAT_TARGETS,
  DEFAULT_AT_RISK_RATIO,
}

export const OVERVIEW_WARRANTY_COLORS = Object.freeze({
  in_warranty: '#00766C',
  out_of_warranty: '#94A3B8',
  pending_verification: '#E6A23C',
  not_applicable: '#CBD5E1',
})

export function buildOemOperationalSummary(kpis = {}) {
  const active = Number(kpis.active) || 0
  const overdue = Number(kpis.overdue) || 0
  const unassigned = Number(kpis.unassigned) || 0
  const atRisk = Number(kpis.atRisk) || 0

  if (active === 0) {
    return "You're all caught up. No active service tickets require attention."
  }
  if (overdue > 0) {
    return `You have ${active} active service ${active === 1 ? 'ticket' : 'tickets'}, including ${overdue} that ${overdue === 1 ? 'has' : 'have'} exceeded ${overdue === 1 ? 'its' : 'their'} turnaround target.`
  }
  if (unassigned > 0) {
    return `You have ${unassigned} service ${unassigned === 1 ? 'request' : 'requests'} awaiting technician assignment.`
  }
  if (atRisk > 0) {
    return `You have ${active} active service ${active === 1 ? 'ticket' : 'tickets'}, including ${atRisk} approaching ${atRisk === 1 ? 'its' : 'their'} deadline.`
  }
  return 'All active service requests are currently within target.'
}

export function buildAttentionRows({
  overdue = 0,
  atRisk = 0,
  unassigned = 0,
  pendingWarranty = 0,
} = {}) {
  const rows = [
    {
      key: 'overdue',
      count: overdue,
      tone: 'error',
      label: `${overdue} overdue ${overdue === 1 ? 'ticket' : 'tickets'}`,
      cta: 'Review delays',
      to: '/oem/tat?filter=overdue',
    },
    {
      key: 'at_risk',
      count: atRisk,
      tone: 'amber',
      label: `${atRisk} ${atRisk === 1 ? 'ticket' : 'tickets'} approaching ${atRisk === 1 ? 'its' : 'their'} deadline`,
      cta: 'View tickets',
      to: '/oem/tat?filter=at_risk',
    },
    {
      key: 'unassigned',
      count: unassigned,
      tone: 'blue',
      label: `${unassigned} ${unassigned === 1 ? 'ticket' : 'tickets'} awaiting assignment`,
      cta: 'Allocate technicians',
      to: '/oem/allocation',
    },
    {
      key: 'pending_warranty',
      count: pendingWarranty,
      tone: 'amber',
      label: `${pendingWarranty} pending warranty ${pendingWarranty === 1 ? 'check' : 'checks'}`,
      cta: 'Review warranty',
      to: '/oem/warranty?status=pending_verification',
    },
  ]
  return rows.filter((r) => r.count > 0)
}

function priorityRank(priority) {
  if (priority === 'Urgent') return 0
  if (priority === 'High') return 1
  if (priority === 'Medium') return 2
  return 3
}

function formatOverviewTurnaroundLabel(tat) {
  if (!tat || tat.state === 'excluded') return { text: '—', tone: 'muted' }
  if (tat.state === 'unknown') return { text: 'Missing timestamp', tone: 'muted' }
  if (tat.state === 'overdue') {
    return {
      text: tat.overdueHours > 0 ? `${formatDurationHm(tat.overdueHours)} overdue` : 'Overdue',
      tone: 'overdue',
    }
  }
  if (tat.state === 'at_risk') {
    return {
      text: tat.remainingHours > 0 ? `${formatDurationHm(tat.remainingHours)} remaining` : 'Approaching deadline',
      tone: 'at_risk',
    }
  }
  if (tat.state === 'on_track') {
    return {
      text: tat.remainingHours > 0 ? `${formatDurationHm(tat.remainingHours)} remaining` : 'On track',
      tone: 'on_track',
    }
  }
  return { text: tat.label || '—', tone: 'muted' }
}

// Strict deterministic queue for immediate operational action:
// 1. Urgent overdue tickets
// 2. Other overdue active tickets
// 3. Urgent unassigned tickets
// 4. Tickets approaching their deadlines (at_risk)
// 5. Other active tickets requiring attention
export function selectPriorityTickets(enrichedRows = [], limit = 5) {
  const seen = new Set()
  const active = []
  for (const row of Array.isArray(enrichedRows) ? enrichedRows : []) {
    if (!row || !row.isActive || seen.has(row.id)) continue
    seen.add(row.id)
    active.push(row)
  }

  const tier = (row) => {
    if (row.priority === 'Urgent' && row.tat?.state === 'overdue') return 0
    if (row.tat?.state === 'overdue') return 1
    if (row.priority === 'Urgent' && row.isUnassigned) return 2
    if (row.tat?.state === 'at_risk') return 3
    if (row.isUnassigned || row.warrantyKey === 'pending_verification') return 4
    return 5
  }

  return [...active]
    .sort((a, b) => {
      const tDiff = tier(a) - tier(b)
      if (tDiff !== 0) return tDiff
      const rDiff = tatUrgencyRank(a.job, a.tat) - tatUrgencyRank(b.job, b.tat)
      if (rDiff !== 0) return rDiff
      const pDiff = priorityRank(a.priority) - priorityRank(b.priority)
      if (pDiff !== 0) return pDiff
      const ovDiff = (b.tat?.overdueHours || 0) - (a.tat?.overdueHours || 0)
      if (ovDiff !== 0) return ovDiff
      const da = a.tat?.deadlineAt ?? Number.MAX_SAFE_INTEGER
      const db = b.tat?.deadlineAt ?? Number.MAX_SAFE_INTEGER
      if (da !== db) return da - db
      return String(a.job?.ref || a.id).localeCompare(String(b.job?.ref || b.id))
    })
    .slice(0, Math.max(0, limit))
    .map((row) => {
      const action = row.isUnassigned
        ? { label: 'Allocate', to: '/oem/allocation', kind: 'allocate' }
        : row.warrantyKey === 'pending_verification'
          ? { label: 'Review', to: '/oem/warranty?status=pending_verification', kind: 'review' }
          : { label: 'Track', to: '/oem/tat', kind: 'track' }
      return {
        ...row,
        turnaround: formatOverviewTurnaroundLabel(row.tat),
        quickAction: action,
      }
    })
}

// Preserves historical tickets linked to archived product models.
// Explicitly tracks raw service request volume (never product failure rate).
export function computeProductActivity(products = [], jobs = [], limit = 5) {
  const jobList = Array.isArray(jobs) ? jobs : []
  const totalTickets = jobList.length
  const prodMap = new Map((Array.isArray(products) ? products : []).map((p) => [p.id, p]))
  const countByProduct = new Map()

  for (const job of jobList) {
    if (!job?.productId) continue
    countByProduct.set(job.productId, (countByProduct.get(job.productId) || 0) + 1)
  }

  // Include active products even with 0 tickets, plus any archived products that have historical tickets
  const ids = new Set()
  for (const p of Array.isArray(products) ? products : []) {
    if (p && (!p.archived || (countByProduct.get(p.id) || 0) > 0)) {
      ids.add(p.id)
    }
  }
  for (const pid of countByProduct.keys()) {
    if (prodMap.has(pid)) ids.add(pid)
  }

  const rows = [...ids].map((pid) => {
    const product = prodMap.get(pid)
    const count = countByProduct.get(pid) || 0
    const sharePct = totalTickets > 0 ? Number(((count / totalTickets) * 100).toFixed(1)) : 0
    return {
      productId: pid,
      name: product?.name || pid,
      sku: product?.sku || '',
      serviceId: product?.serviceId || 'ac-services',
      archived: Boolean(product?.archived),
      count,
      sharePct,
    }
  })

  rows.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  return {
    totalTickets,
    rows: rows.slice(0, Math.max(0, limit)),
  }
}

export function buildWarrantyOverviewRows(jobs = []) {
  const total = Array.isArray(jobs) ? jobs.length : 0
  const dist = computeOemWarrantyDistribution(jobs)
  return {
    total,
    rows: dist.map((item) => ({
      ...item,
      color: OVERVIEW_WARRANTY_COLORS[item.key] || '#94A3B8',
      pct: total > 0 ? Number(((item.value / total) * 100).toFixed(1)) : 0,
      to: `/oem/warranty?status=${item.key}`,
    })),
  }
}

export function computeOemOverviewBundle({
  jobs = [],
  products = [],
  providers = [],
  partsUsage = [],
  invoices = [],
  selectedCategory = 'all',
  rangeDays = 30,
  now = Date.now(),
} = {}) {
  const scopedJobs = (Array.isArray(jobs) ? jobs : []).filter(
    (j) => j && (selectedCategory === 'all' || !selectedCategory || j.serviceId === selectedCategory),
  )

  const kpis = computeOemKpis(scopedJobs, now, DEFAULT_TAT_TARGETS)
  const tatRows = enrichTatRows({
    jobs: scopedJobs,
    products,
    providers,
    partsUsage,
    now,
    targets: DEFAULT_TAT_TARGETS,
    atRiskRatio: DEFAULT_AT_RISK_RATIO,
  })
  const tatSummary = computeTatSummary(tatRows, scopedJobs, now, DEFAULT_TAT_TARGETS)
  const tatPerf = computeOemTatPerformance(scopedJobs, now, DEFAULT_TAT_TARGETS)

  const ticketRows = enrichOemTickets({
    jobs: scopedJobs,
    products,
    providers,
    partsUsage,
    invoices,
    selectedCategory,
    now,
    targets: DEFAULT_TAT_TARGETS,
    atRiskRatio: DEFAULT_AT_RISK_RATIO,
  })

  const priorityTickets = selectPriorityTickets(ticketRows, 5)
  const attentionRows = buildAttentionRows({
    overdue: tatSummary.overdue,
    atRisk: tatSummary.atRisk,
    unassigned: kpis.unassigned,
    pendingWarranty: kpis.pendingWarranty,
  })
  const trendData = computeOemTrendSeries(scopedJobs, rangeDays, now)
  const warrantyOverview = buildWarrantyOverviewRows(scopedJobs)
  const productActivity = computeProductActivity(
    selectedCategory === 'all' || !selectedCategory
      ? products
      : (Array.isArray(products) ? products : []).filter((p) => p.serviceId === selectedCategory),
    scopedJobs,
    5,
  )

  return {
    scopedJobs,
    kpis,
    summarySentence: buildOemOperationalSummary({
      active: kpis.active,
      overdue: tatSummary.overdue,
      unassigned: kpis.unassigned,
      atRisk: tatSummary.atRisk,
    }),
    tatSummary,
    tatPerf,
    ticketRows,
    priorityTickets,
    attentionRows,
    trendData,
    warrantyOverview,
    productActivity,
  }
}
