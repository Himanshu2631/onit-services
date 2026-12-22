// Pure helpers for the redesigned OEM & Manufacturer Invoices & Payments page.
// Reuses Corporate Invoices formatting/date helpers and OEM's canonical parts reconciliation.

import { getServiceById } from '../data/catalog.js'
import { getInvoiceDisplayStatus } from './clientAnalytics.js'
import {
  formatInrExact,
  formatInvoiceRef,
  formatShortDate,
  getDueDeltaLabel,
  parseDateRangeBounds,
} from './corporateInvoices.js'
import {
  classifyOemWarranty,
  computeOemInvoiceBreakdown,
  WARRANTY_LABELS,
} from './oemAnalytics.js'

export {
  formatInrExact,
  formatInvoiceRef,
  formatShortDate,
  getDueDeltaLabel,
  parseDateRangeBounds,
}

export const COST_BREAKDOWN_COLORS = Object.freeze({
  service: '#00766C',
  parts: '#4387C7',
  other: '#E6A23C',
})

export function getOemInvoiceModels(products = [], selectedCategory = 'all') {
  const list = Array.isArray(products) ? products.filter((p) => p && !p.archived) : []
  if (!selectedCategory || selectedCategory === 'all') return list
  return list.filter((p) => p.serviceId === selectedCategory)
}

export function enrichOemInvoices({
  invoices = [],
  jobs = [],
  products = [],
  partsUsage = [],
  selectedCategory = 'all',
  modelFilter = 'all',
  dateRange = 'all',
  customStart = '',
  customEnd = '',
  now = Date.now(),
} = {}) {
  const jobMap = new Map((Array.isArray(jobs) ? jobs : []).map((j) => [j.id, j]))
  const prodMap = new Map((Array.isArray(products) ? products : []).map((p) => [p.id, p]))
  const usageByJob = new Map()
  for (const entry of Array.isArray(partsUsage) ? partsUsage : []) {
    if (!entry?.jobId) continue
    if (!usageByJob.has(entry.jobId)) usageByJob.set(entry.jobId, [])
    usageByJob.get(entry.jobId).push(entry)
  }

  const bounds = parseDateRangeBounds({ dateRange, customStart, customEnd, now })

  const enriched = (Array.isArray(invoices) ? invoices : [])
    .filter((inv) => inv && inv.status !== 'void')
    .map((inv) => {
      const job = jobMap.get(inv.jobId) || null
      const product = job?.productId ? prodMap.get(job.productId) || null : null
      const serviceId = job?.serviceId || product?.serviceId || ''
      const svc = serviceId ? getServiceById(serviceId) : null
      const displayStatus = getInvoiceDisplayStatus(inv, now)

      // Canonical single-source reconciliation: partsCost is included once in total.
      const rawParts = Number.isFinite(inv.partsCost) ? Math.max(0, inv.partsCost) : 0
      const rawService = Number.isFinite(inv.serviceCharge)
        ? Math.max(0, inv.serviceCharge)
        : Math.max(0, (Number(inv.total) || 0) - rawParts)
      const breakdown = computeOemInvoiceBreakdown(rawService, rawParts)
      const storedTotal = Number.isFinite(inv.total) ? Math.max(0, Number(inv.total)) : breakdown.total
      // Preserve any real positive/negative adjustment difference without fabricating charges
      const adjustmentAmount = Number((storedTotal - breakdown.total).toFixed(2))
      const reconciledTotal = storedTotal > 0 || adjustmentAmount !== 0 ? storedTotal : breakdown.total

      const rawBalance = Math.max(0, Number(inv.balanceDue ?? reconciledTotal) || 0)
      const balanceAmount = displayStatus === 'paid' ? 0 : rawBalance
      const paidAmount =
        displayStatus === 'paid'
          ? reconciledTotal
          : Math.max(0, Number(inv.advancePaid ?? reconciledTotal - balanceAmount) || 0)

      const jobParts = usageByJob.get(inv.jobId) || []
      const warrantyKey = job ? classifyOemWarranty(job) : ''

      return {
        ...inv,
        refLabel: formatInvoiceRef(inv.id),
        job,
        jobRef: job?.ref || '',
        productId: job?.productId || product?.id || '',
        productName: product?.name || '',
        productSku: product?.sku || '',
        serialNumber: job?.serialNumber || '',
        serviceId,
        serviceName: svc?.name || serviceId || '',
        serviceType: job?.serviceType || '',
        taskLabel: job?.taskLabel || '',
        serviceDate: job?.completedAt || job?.scheduledDate || '',
        warrantyKey,
        warrantyLabel: warrantyKey ? WARRANTY_LABELS[warrantyKey] : '',
        warrantyReason: job?.warrantyReason || '',
        partsItems: jobParts,
        serviceCharge: breakdown.serviceCharge,
        partsCost: breakdown.partsCost,
        adjustmentAmount,
        totalAmount: reconciledTotal,
        balanceAmount,
        paidAmount,
        displayStatus,
        dueDeltaLabel: getDueDeltaLabel(inv.dueDate, displayStatus, now),
        searchHaystack: [
          inv.id,
          formatInvoiceRef(inv.id),
          job?.ref,
          product?.sku,
          product?.name,
          svc?.name,
          job?.serialNumber,
          job?.taskLabel,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })

  // Apply broader overview scope (navbar category, selected model, date range)
  const scoped = enriched.filter((inv) => {
    if (selectedCategory && selectedCategory !== 'all' && inv.serviceId !== selectedCategory) {
      return false
    }
    if (modelFilter && modelFilter !== 'all' && inv.productId !== modelFilter) {
      return false
    }
    if (bounds.valid && bounds.startMs !== null && bounds.endMs !== null) {
      if (typeof inv.issuedAt !== 'number' || !Number.isFinite(inv.issuedAt)) return false
      if (inv.issuedAt < bounds.startMs || inv.issuedAt > bounds.endMs) return false
    }
    return true
  })

  return {
    allItems: enriched,
    scopedItems: bounds.valid ? scoped : [],
    dateError: bounds.valid ? '' : bounds.error,
  }
}

export function computeOemInvoiceSummary(items = []) {
  const list = Array.isArray(items) ? items : []
  const paid = list.filter((i) => i.displayStatus === 'paid')
  const unpaid = list.filter((i) => i.displayStatus === 'unpaid')
  const overdue = list.filter((i) => i.displayStatus === 'overdue')

  const overdueAmount = overdue.reduce((s, i) => s + i.balanceAmount, 0)
  const unpaidAmount = unpaid.reduce((s, i) => s + i.balanceAmount, 0)
  const totalOutstanding = overdueAmount + unpaidAmount
  const outstandingCount = unpaid.length + overdue.length

  const totalServiceCharges = list.reduce((s, i) => s + i.serviceCharge, 0)
  const totalPartsCharges = list.reduce((s, i) => s + i.partsCost, 0)
  const totalAdjustments = list.reduce((s, i) => s + i.adjustmentAmount, 0)
  const totalInvoiced = list.reduce((s, i) => s + i.totalAmount, 0)
  const totalPaidAmount = paid.reduce((s, i) => s + i.totalAmount, 0)

  const positiveAdjustments = totalAdjustments > 0 ? totalAdjustments : 0
  const breakdownReconciled =
    Math.abs(totalServiceCharges + totalPartsCharges + totalAdjustments - totalInvoiced) < 0.01 &&
    totalAdjustments >= 0

  const segments = [
    {
      key: 'service',
      label: 'Service charges',
      value: totalServiceCharges,
      color: COST_BREAKDOWN_COLORS.service,
      pct:
        totalInvoiced > 0
          ? Number(((totalServiceCharges / totalInvoiced) * 100).toFixed(1))
          : 0,
    },
    {
      key: 'parts',
      label: 'Parts charges',
      value: totalPartsCharges,
      color: COST_BREAKDOWN_COLORS.parts,
      pct:
        totalInvoiced > 0
          ? Number(((totalPartsCharges / totalInvoiced) * 100).toFixed(1))
          : 0,
    },
    ...(positiveAdjustments > 0
      ? [
          {
            key: 'other',
            label: 'Other charges',
            value: positiveAdjustments,
            color: COST_BREAKDOWN_COLORS.other,
            pct:
              totalInvoiced > 0
                ? Number(((positiveAdjustments / totalInvoiced) * 100).toFixed(1))
                : 0,
          },
        ]
      : []),
  ]

  return {
    totalCount: list.length,
    paidCount: paid.length,
    unpaidCount: unpaid.length,
    overdueCount: overdue.length,
    outstandingCount,
    overdueAmount,
    unpaidAmount,
    totalOutstanding,
    totalServiceCharges,
    totalPartsCharges,
    totalAdjustments,
    totalInvoiced,
    totalPaidAmount,
    breakdownReconciled,
    segments,
  }
}

export function filterAndSortOemInvoices(
  scopedItems = [],
  {
    statusTab = 'all',
    search = '',
    amountRange = 'all',
    sortBy = 'overdue_first',
  } = {},
) {
  const q = String(search || '').trim().toLowerCase()

  const filtered = (Array.isArray(scopedItems) ? scopedItems : []).filter((inv) => {
    if (statusTab === 'outstanding') {
      if (inv.displayStatus !== 'unpaid' && inv.displayStatus !== 'overdue') return false
    } else if (statusTab !== 'all' && inv.displayStatus !== statusTab) {
      return false
    }

    if (amountRange === 'under_500' && inv.totalAmount >= 500) return false
    if (amountRange === '500_to_1000' && (inv.totalAmount < 500 || inv.totalAmount > 1000)) {
      return false
    }
    if (amountRange === 'over_1000' && inv.totalAmount <= 1000) return false

    if (q && !inv.searchHaystack.includes(q)) return false
    return true
  })

  const statusRank = (st) => {
    if (st === 'overdue') return 0
    if (st === 'unpaid') return 1
    if (st === 'paid') return 2
    return 3
  }

  return [...filtered].sort((a, b) => {
    if (sortBy === 'newest') return (b.issuedAt || 0) - (a.issuedAt || 0)
    if (sortBy === 'oldest') return (a.issuedAt || 0) - (b.issuedAt || 0)
    if (sortBy === 'highest') return b.totalAmount - a.totalAmount
    if (sortBy === 'lowest') return a.totalAmount - b.totalAmount
    if (sortBy === 'due_asc') {
      const da = typeof a.dueDate === 'number' ? a.dueDate : Number.MAX_SAFE_INTEGER
      const db = typeof b.dueDate === 'number' ? b.dueDate : Number.MAX_SAFE_INTEGER
      return da - db
    }
    const rankDiff = statusRank(a.displayStatus) - statusRank(b.displayStatus)
    if (rankDiff !== 0) return rankDiff
    const da = typeof a.dueDate === 'number' ? a.dueDate : Number.MAX_SAFE_INTEGER
    const db = typeof b.dueDate === 'number' ? b.dueDate : Number.MAX_SAFE_INTEGER
    return da - db
  })
}
