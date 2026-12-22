// Pure helpers for the redesigned Corporate Invoices & Payments page.
// Reuses existing getInvoiceDisplayStatus and derives all financial figures strictly from real records.

import { getServiceById } from '../data/catalog.js'
import { getInvoiceDisplayStatus } from './clientAnalytics.js'

const DAY_MS = 86400000

export function formatInrExact(amount) {
  const num = Number(amount)
  if (!Number.isFinite(num)) return '—'
  const hasDecimals = Math.abs(num % 1) > 0.001
  return (
    '₹' +
    num.toLocaleString('en-IN', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: hasDecimals ? 2 : 0,
    })
  )
}

export function formatInvoiceRef(id) {
  if (!id) return ''
  return String(id).toUpperCase()
}

export function formatShortDate(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return '—'
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function getDueDeltaLabel(dueDate, displayStatus, now = Date.now()) {
  if (displayStatus === 'paid' || displayStatus === 'void') return ''
  if (typeof dueDate !== 'number' || !Number.isFinite(dueDate)) return ''
  const cur = new Date(now)
  const todayMs = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()).getTime()
  const due = new Date(dueDate)
  const dueDayMs = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime()
  const diffDays = Math.round((dueDayMs - todayMs) / DAY_MS)

  if (displayStatus === 'overdue' || diffDays < 0) {
    const overdueDays = Math.abs(diffDays)
    if (overdueDays === 0) return 'Due today'
    return `${overdueDays} ${overdueDays === 1 ? 'day' : 'days'} overdue`
  }
  if (diffDays === 0) return 'Due today'
  if (diffDays === 1) return 'Due tomorrow'
  return `Due in ${diffDays} days`
}

export function enrichCorporateInvoices({
  invoices = [],
  jobs = [],
  selectedSiteId = 'all',
  now = Date.now(),
} = {}) {
  const jobMap = new Map((Array.isArray(jobs) ? jobs : []).map((j) => [j.id, j]))

  return (Array.isArray(invoices) ? invoices : [])
    .filter((inv) => inv && inv.status !== 'void')
    .map((inv) => {
      const job = jobMap.get(inv.jobId) || null
      const displayStatus = getInvoiceDisplayStatus(inv, now)
      const balance = Math.max(0, Number(inv.balanceDue ?? inv.total ?? 0) || 0)
      const total = Math.max(0, Number(inv.total ?? 0) || 0)
      const paidAmount = Math.max(0, Number(inv.advancePaid ?? (displayStatus === 'paid' ? total : 0)) || 0)
      const svc = job?.serviceId ? getServiceById(job.serviceId) : null
      return {
        ...inv,
        refLabel: formatInvoiceRef(inv.id),
        job,
        jobRef: job?.ref || '',
        serviceId: job?.serviceId || '',
        serviceName: svc?.name || job?.serviceId || '',
        taskLabel: job?.taskLabel || '',
        siteId: job?.siteId || '',
        siteLabel: job?.siteLabel || '',
        pincode: job?.pincode || '',
        customerName: job?.customerName || '',
        displayStatus,
        totalAmount: total,
        balanceAmount: displayStatus === 'paid' ? 0 : balance,
        paidAmount: displayStatus === 'paid' ? total : paidAmount,
        dueDeltaLabel: getDueDeltaLabel(inv.dueDate, displayStatus, now),
      }
    })
    .filter((inv) => {
      if (!selectedSiteId || selectedSiteId === 'all') return true
      return inv.siteId === selectedSiteId
    })
}

export function parseDateRangeBounds({
  dateRange = 'all',
  customStart = '',
  customEnd = '',
  now = Date.now(),
} = {}) {
  if (dateRange === 'all') return { valid: true, startMs: null, endMs: null, error: '' }
  const cur = new Date(now)
  const endOfToday = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate(), 23, 59, 59, 999).getTime()
  if (dateRange === 'custom') {
    const sm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(customStart || '').trim())
    const em = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(customEnd || '').trim())
    if (!sm || !em) {
      return { valid: false, startMs: null, endMs: null, error: 'Select both start and end dates.' }
    }
    const startMs = new Date(Number(sm[1]), Number(sm[2]) - 1, Number(sm[3]), 0, 0, 0, 0).getTime()
    const endMs = new Date(Number(em[1]), Number(em[2]) - 1, Number(em[3]), 23, 59, 59, 999).getTime()
    if (startMs > endMs) {
      return { valid: false, startMs: null, endMs: null, error: 'Start date must be before end date.' }
    }
    return { valid: true, startMs, endMs, error: '' }
  }
  const days = dateRange === '30d' ? 30 : 90
  const startMs = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() - (days - 1), 0, 0, 0, 0).getTime()
  return { valid: true, startMs, endMs: endOfToday, error: '' }
}

export function computeInvoiceSummary(enriched = []) {
  const list = Array.isArray(enriched) ? enriched : []
  const paid = list.filter((i) => i.displayStatus === 'paid')
  const unpaid = list.filter((i) => i.displayStatus === 'unpaid')
  const overdue = list.filter((i) => i.displayStatus === 'overdue')

  const overdueAmount = overdue.reduce((s, i) => s + i.balanceAmount, 0)
  const unpaidAmount = unpaid.reduce((s, i) => s + i.balanceAmount, 0)
  const totalOutstanding = overdueAmount + unpaidAmount
  const outstandingCount = unpaid.length + overdue.length
  const paidPct = list.length > 0 ? Number(((paid.length / list.length) * 100).toFixed(1)) : 0

  return {
    totalCount: list.length,
    paidCount: paid.length,
    unpaidCount: unpaid.length,
    overdueCount: overdue.length,
    outstandingCount,
    overdueAmount,
    unpaidAmount,
    totalOutstanding,
    paidPct,
  }
}

export function filterAndSortInvoices(
  enriched = [],
  {
    statusTab = 'all',
    search = '',
    dateRange = 'all',
    customStart = '',
    customEnd = '',
    amountRange = 'all',
    sortBy = 'overdue_first',
    now = Date.now(),
  } = {},
) {
  const bounds = parseDateRangeBounds({ dateRange, customStart, customEnd, now })
  if (!bounds.valid) return { items: [], dateError: bounds.error }

  const q = String(search || '').trim().toLowerCase()
  const filtered = (Array.isArray(enriched) ? enriched : []).filter((inv) => {
    if (statusTab === 'outstanding') {
      if (inv.displayStatus !== 'unpaid' && inv.displayStatus !== 'overdue') return false
    } else if (statusTab !== 'all' && inv.displayStatus !== statusTab) {
      return false
    }

    if (bounds.startMs !== null && bounds.endMs !== null) {
      if (typeof inv.issuedAt !== 'number' || !Number.isFinite(inv.issuedAt)) return false
      if (inv.issuedAt < bounds.startMs || inv.issuedAt > bounds.endMs) return false
    }

    if (amountRange === 'under_300' && inv.totalAmount >= 300) return false
    if (amountRange === '300_to_600' && (inv.totalAmount < 300 || inv.totalAmount > 600)) return false
    if (amountRange === 'over_600' && inv.totalAmount <= 600) return false

    if (!q) return true
    const hay = [inv.id, inv.refLabel, inv.jobRef, inv.serviceName, inv.taskLabel, inv.siteLabel, inv.customerName]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return hay.includes(q)
  })

  const statusRank = (st) => {
    if (st === 'overdue') return 0
    if (st === 'unpaid') return 1
    if (st === 'paid') return 2
    return 3
  }

  const sorted = [...filtered].sort((a, b) => {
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
    return (b.issuedAt || 0) - (a.issuedAt || 0)
  })

  return { items: sorted, dateError: '' }
}

export function buildPaymentDistribution(summary) {
  const total = summary.totalCount || 0
  return [
    {
      key: 'paid',
      label: 'Paid',
      value: summary.paidCount || 0,
      color: '#00766C',
      pct: total > 0 ? Number(((summary.paidCount / total) * 100).toFixed(1)) : 0,
    },
    {
      key: 'unpaid',
      label: 'Unpaid',
      value: summary.unpaidCount || 0,
      color: '#E6A23C',
      pct: total > 0 ? Number(((summary.unpaidCount / total) * 100).toFixed(1)) : 0,
    },
    {
      key: 'overdue',
      label: 'Overdue',
      value: summary.overdueCount || 0,
      color: '#DC6262',
      pct: total > 0 ? Number(((summary.overdueCount / total) * 100).toFixed(1)) : 0,
    },
  ]
}
