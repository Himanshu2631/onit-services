// Pure helpers for the redesigned OEM & Manufacturer Service Tickets workspace.
// Fixes BOTH verified bugs:
//   Issue A: Human-readable TAT durations via formatDurationHm (zero "-36.4h" decimals).
//   Issue B: Canonical classifyOemWarranty() so legacy #OEM-401 matches Warranty Management & MIS Reports.

import { getServiceById } from '../data/catalog.js'
import { getPersonInitials } from './clientProfile.js'
import { getInvoiceDisplayStatus } from './clientAnalytics.js'
import { formatInrExact, formatShortDate, parseDateRangeBounds } from './corporateInvoices.js'
import {
  classifyOemWarranty,
  computeOemInvoiceBreakdown,
  computeTicketTat,
  DEFAULT_AT_RISK_RATIO,
  DEFAULT_TAT_TARGETS,
  formatDurationHm,
  tatUrgencyRank,
  WARRANTY_LABELS,
} from './oemAnalytics.js'
import { enrichWarrantyRecords } from './oemWarranty.js'

export {
  formatDurationHm,
  formatInrExact,
  formatShortDate,
  classifyOemWarranty,
  WARRANTY_LABELS,
  DEFAULT_TAT_TARGETS,
}

export const TICKET_STATUS_META = Object.freeze([
  { key: 'requested', label: 'Requested', tone: 'amber' },
  { key: 'under_review', label: 'Under review', tone: 'purple' },
  { key: 'assigned', label: 'Assigned', tone: 'blue' },
  { key: 'accepted', label: 'Accepted', tone: 'cyan' },
  { key: 'in_progress', label: 'In progress', tone: 'teal' },
  { key: 'completed', label: 'Completed', tone: 'green' },
  { key: 'cancelled', label: 'Cancelled', tone: 'muted' },
])

export function getStatusLabel(status) {
  return TICKET_STATUS_META.find((m) => m.key === status)?.label || status
}

export function getStatusTone(status) {
  return TICKET_STATUS_META.find((m) => m.key === status)?.tone || 'muted'
}

export function formatTicketTatBadge(tat) {
  if (!tat || tat.state === 'excluded') return { text: '—', tone: 'muted' }
  if (tat.state === 'unknown') return { text: 'Missing data', tone: 'muted' }
  if (tat.state === 'overdue') {
    return {
      text: tat.overdueHours > 0 ? `${formatDurationHm(tat.overdueHours)} overdue` : 'Overdue',
      tone: 'overdue',
    }
  }
  if (tat.state === 'at_risk') {
    return {
      text: tat.remainingHours > 0 ? `${formatDurationHm(tat.remainingHours)} left` : 'Due soon',
      tone: 'at_risk',
    }
  }
  if (tat.state === 'on_track') {
    return {
      text: tat.remainingHours > 0 ? `${formatDurationHm(tat.remainingHours)} left` : 'On track',
      tone: 'on_track',
    }
  }
  if (tat.state === 'resolved_within_target') {
    return { text: 'Resolved on time', tone: 'completed' }
  }
  if (tat.state === 'resolved_late') {
    return {
      text: tat.overdueHours > 0 ? `Resolved ${formatDurationHm(tat.overdueHours)} late` : 'Resolved late',
      tone: 'amber',
    }
  }
  return { text: '—', tone: 'muted' }
}

export function formatTicketTatShort(tat) {
  if (!tat || tat.state === 'excluded') return { text: '', tone: 'muted' }
  if (tat.state === 'unknown') return { text: 'No TAT data', tone: 'muted' }
  if (tat.state === 'overdue') {
    return {
      text: tat.overdueHours > 0 ? `${formatDurationHm(tat.overdueHours)} overdue` : 'Overdue',
      tone: 'overdue',
    }
  }
  if (tat.state === 'at_risk' || tat.state === 'on_track') {
    return {
      text: tat.remainingHours > 0 ? `${formatDurationHm(tat.remainingHours)} remaining` : tat.state === 'at_risk' ? 'Due soon' : 'On track',
      tone: tat.state,
    }
  }
  if (tat.state === 'resolved_within_target') {
    return { text: 'Within target', tone: 'completed' }
  }
  if (tat.state === 'resolved_late') {
    return {
      text: tat.overdueHours > 0 ? `${formatDurationHm(tat.overdueHours)} late` : 'Resolved late',
      tone: 'amber',
    }
  }
  return { text: '', tone: 'muted' }
}

export function getOemTabCounts(rows = []) {
  const list = Array.isArray(rows) ? rows : []
  return {
    all: list.length,
    active: list.filter((r) => r.isActive).length,
    unassigned: list.filter((r) => r.isUnassigned).length,
    completed: list.filter((r) => r.status === 'completed').length,
    cancelled: list.filter((r) => r.status === 'cancelled').length,
  }
}

export function formatFriendlyWarrantyLabel(status) {
  if (status === 'in_warranty') return 'In warranty'
  if (status === 'out_of_warranty') return 'Expired / Non-warranty'
  if (status === 'not_applicable') return 'Not applicable'
  return 'Pending verification'
}

export function enrichOemTickets({
  jobs = [],
  products = [],
  providers = [],
  partsUsage = [],
  invoices = [],
  selectedCategory = 'all',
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
  const invByJob = new Map()
  for (const inv of Array.isArray(invoices) ? invoices : []) {
    if (inv?.jobId && inv.status !== 'void') invByJob.set(inv.jobId, inv)
  }

  // Reuse Warranty Management enrichment for 100% parity
  const warrantyByJobId = new Map(
    enrichWarrantyRecords({ jobs, products, providers }).map((r) => [r.id, r]),
  )

  return (Array.isArray(jobs) ? jobs : [])
    .filter((j) => j && (selectedCategory === 'all' || !selectedCategory || j.serviceId === selectedCategory))
    .map((job) => {
      const product = job.productId ? prodMap.get(job.productId) || null : null
      const provider = job.assignedProviderId ? provMap.get(job.assignedProviderId) || null : null
      const categoryName = getServiceById(job.serviceId)?.name || job.serviceId || ''
      const warrantyKey = classifyOemWarranty(job)
      const warrantyRecord = warrantyByJobId.get(job.id) || null
      const tat = computeTicketTat(job, now, targets, atRiskRatio)
      const tatBadge = formatTicketTatBadge(tat)
      const tatShort = formatTicketTatShort(tat)
      const priority = ['Urgent', 'High', 'Medium', 'Low'].includes(job.priority)
        ? job.priority
        : 'Medium'
      const isActive = !['completed', 'cancelled'].includes(job.status)
      const isUnassigned = isActive && !job.assignedProviderId
      const isUrgentAttention =
        priority === 'Urgent' && isActive && (isUnassigned || tat.state === 'overdue')

      const usedParts = partsByJob.get(job.id) || []
      const rawInv = invByJob.get(job.id) || null
      let invoiceInfo = null
      if (rawInv) {
        const partsCost = Number.isFinite(rawInv.partsCost) ? rawInv.partsCost : 0
        const serviceCharge = Number.isFinite(rawInv.serviceCharge)
          ? rawInv.serviceCharge
          : Math.max(0, (rawInv.total || 0) - partsCost)
        const breakdown = computeOemInvoiceBreakdown(serviceCharge, partsCost)
        invoiceInfo = {
          ...rawInv,
          refLabel: String(rawInv.id).toUpperCase(),
          serviceCharge: breakdown.serviceCharge,
          partsCost: breakdown.partsCost,
          totalAmount: Number.isFinite(rawInv.total) ? rawInv.total : breakdown.total,
          displayStatus: getInvoiceDisplayStatus(rawInv, now),
        }
      }

      return {
        id: job.id,
        job,
        product,
        productSku: product?.sku || '',
        productName: product?.name || categoryName,
        categoryName,
        serviceType: job.serviceType || 'Repair',
        priority,
        status: job.status,
        statusLabel: getStatusLabel(job.status),
        statusTone: getStatusTone(job.status),
        isActive,
        isUnassigned,
        isUrgentAttention,
        providerName: provider?.name || '',
        providerInitials: provider?.name ? getPersonInitials(provider.name) : '',
        warrantyKey,
        warrantyLabel: formatFriendlyWarrantyLabel(warrantyKey),
        warrantyRecord,
        tat,
        tatBadge,
        tatShort,
        usedParts,
        invoiceInfo,
        searchHaystack: [
          job.ref,
          job.id,
          product?.name,
          product?.sku,
          job.serialNumber,
          job.serviceType,
          job.pincode,
          job.siteLabel,
          provider?.name,
          job.customerName,
          categoryName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })
}

export function computeTicketSummary(rows = []) {
  const list = Array.isArray(rows) ? rows : []
  return {
    total: list.length,
    awaitingAssignment: list.filter((r) => r.isUnassigned).length,
    inProgress: list.filter((r) => r.status === 'in_progress').length,
    overdue: list.filter((r) => r.tat.state === 'overdue').length,
    urgentAttention: list.filter((r) => r.isUrgentAttention).length,
  }
}

export function filterAndSortOemTickets(
  rows = [],
  {
    historyTab = 'all',
    quickFilter = 'all',
    search = '',
    statusFilter = 'all',
    warrantyFilter = 'all',
    priorityFilter = 'all',
    tatFilter = 'all',
    modelFilter = 'all',
    serviceTypeFilter = 'all',
    assignmentFilter = 'all',
    dateRange = 'all',
    sortBy = 'attention',
    now = Date.now(),
  } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  const bounds = parseDateRangeBounds({ dateRange, now })

  const filtered = (Array.isArray(rows) ? rows : []).filter((r) => {
    if (historyTab === 'active' && !r.isActive) return false
    if (historyTab === 'unassigned' && !r.isUnassigned) return false
    if (historyTab === 'completed' && r.status !== 'completed') return false
    if (historyTab === 'cancelled' && r.status !== 'cancelled') return false

    if (quickFilter === 'awaiting' && !r.isUnassigned) return false
    if (quickFilter === 'in_progress' && r.status !== 'in_progress') return false
    if (quickFilter === 'overdue' && r.tat.state !== 'overdue') return false
    if (quickFilter === 'urgent_attention' && !r.isUrgentAttention) return false

    if (statusFilter !== 'all' && r.status !== statusFilter) return false
    if (warrantyFilter !== 'all' && r.warrantyKey !== warrantyFilter) return false
    if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false
    if (tatFilter !== 'all' && r.tat.state !== tatFilter) return false
    if (modelFilter !== 'all' && r.job.productId !== modelFilter) return false
    if (serviceTypeFilter !== 'all' && r.serviceType !== serviceTypeFilter) return false
    if (assignmentFilter === 'assigned' && !r.job.assignedProviderId) return false
    if (assignmentFilter === 'unassigned' && !r.isUnassigned) return false

    if (bounds.valid && bounds.startMs !== null && bounds.endMs !== null) {
      if (typeof r.job.createdAt !== 'number' || r.job.createdAt < bounds.startMs || r.job.createdAt > bounds.endMs) {
        return false
      }
    }

    if (q && !r.searchHaystack.includes(q)) return false
    return true
  })

  const pRank = (p) => (p === 'Urgent' ? 0 : p === 'High' ? 1 : p === 'Medium' ? 2 : 3)

  return [...filtered].sort((a, b) => {
    if (sortBy === 'newest') return (b.job.createdAt || 0) - (a.job.createdAt || 0)
    if (sortBy === 'oldest') return (a.job.createdAt || 0) - (b.job.createdAt || 0)
    if (sortBy === 'priority') {
      const d = pRank(a.priority) - pRank(b.priority)
      if (d !== 0) return d
      return (b.job.createdAt || 0) - (a.job.createdAt || 0)
    }
    if (sortBy === 'most_overdue') {
      return (b.tat.overdueHours || 0) - (a.tat.overdueHours || 0)
    }
    if (sortBy === 'nearest_deadline') {
      return (a.tat.deadlineAt ?? Number.MAX_SAFE_INTEGER) - (b.tat.deadlineAt ?? Number.MAX_SAFE_INTEGER)
    }
    // Default: Requires attention
    if (a.isUrgentAttention !== b.isUrgentAttention) return a.isUrgentAttention ? -1 : 1
    const tatDiff = tatUrgencyRank(a.job, a.tat) - tatUrgencyRank(b.job, b.tat)
    if (tatDiff !== 0) return tatDiff
    const pDiff = pRank(a.priority) - pRank(b.priority)
    if (pDiff !== 0) return pDiff
    return (b.job.createdAt || 0) - (a.job.createdAt || 0)
  })
}
