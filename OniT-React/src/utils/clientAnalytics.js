// Pure derived analytics helpers for Corporate Client KPIs, charts, and reports.
// Every metric is calculated strictly from shared state records — zero hardcoded stats.

import { getServiceById } from '../data/catalog.js'

const DAY_MS = 86400000
const ACTIVE_STATUSES = new Set(['requested', 'under_review', 'assigned', 'accepted', 'in_progress'])

export function isInvoiceOverdue(invoice, now = Date.now()) {
  if (!invoice || invoice.status === 'paid' || invoice.status === 'void') return false
  if (typeof invoice.dueDate === 'number') return invoice.dueDate < now && invoice.balanceDue > 0
  return false
}

export function getInvoiceDisplayStatus(invoice, now = Date.now()) {
  if (!invoice) return 'pending'
  if (invoice.status === 'paid') return 'paid'
  if (invoice.status === 'void') return 'void'
  if (isInvoiceOverdue(invoice, now)) return 'overdue'
  return 'unpaid'
}

export function computeClientKpis(jobs = [], invoices = [], now = Date.now()) {
  const total = jobs.length
  const active = jobs.filter((j) => ACTIVE_STATUSES.has(j.status)).length
  const resolved = jobs.filter((j) => j.status === 'completed').length
  const cancelled = jobs.filter((j) => j.status === 'cancelled').length
  const jobIds = new Set(jobs.map((j) => j.id))
  const relevantInvoices = invoices.filter((inv) => jobIds.has(inv.jobId) && inv.status !== 'void')
  const unpaidInvoices = relevantInvoices.filter((inv) => inv.status !== 'paid')
  const overdueInvoices = relevantInvoices.filter((inv) => isInvoiceOverdue(inv, now))
  const outstandingAmount = unpaidInvoices.reduce(
    (sum, inv) => sum + Math.max(0, inv.balanceDue ?? inv.total ?? 0),
    0,
  )
  const overdueAmount = overdueInvoices.reduce(
    (sum, inv) => sum + Math.max(0, inv.balanceDue ?? inv.total ?? 0),
    0,
  )
  const overdueCount = overdueInvoices.length
  return { total, active, resolved, cancelled, outstandingAmount, overdueAmount, overdueCount }
}

export function computeTrendSeries(jobs = [], rangeDays = 30, now = Date.now()) {
  const bucketCount = rangeDays <= 7 ? 7 : rangeDays <= 30 ? 6 : 6
  const bucketSpan = rangeDays / bucketCount
  const start = now - rangeDays * DAY_MS

  const buckets = Array.from({ length: bucketCount }, (_, idx) => {
    const bStart = start + idx * bucketSpan * DAY_MS
    const bEnd = idx === bucketCount - 1 ? now + 1 : start + (idx + 1) * bucketSpan * DAY_MS
    const label = new Date(bStart).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    })
    return { label, start: bStart, end: bEnd, created: 0, completed: 0 }
  })

  for (const job of jobs) {
    if (typeof job.createdAt === 'number' && job.createdAt >= start && job.createdAt <= now) {
      const target = buckets.find((b) => job.createdAt >= b.start && job.createdAt < b.end)
      if (target) target.created += 1
    }
    if (
      job.status === 'completed' &&
      typeof job.completedAt === 'number' &&
      job.completedAt >= start &&
      job.completedAt <= now
    ) {
      const target = buckets.find((b) => job.completedAt >= b.start && job.completedAt < b.end)
      if (target) target.completed += 1
    }
  }

  return buckets.map(({ label, created, completed }) => ({ label, created, completed }))
}

const STATUS_LABELS = {
  requested: 'Requested',
  under_review: 'Under review',
  assigned: 'Assigned',
  accepted: 'Accepted',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export function computeStatusDistribution(jobs = []) {
  const counts = new Map()
  for (const job of jobs) {
    counts.set(job.status, (counts.get(job.status) || 0) + 1)
  }
  return [...counts.entries()].map(([status, count]) => ({
    status,
    name: STATUS_LABELS[status] || status,
    value: count,
  }))
}

export function computeSitePerformance(sites = [], jobs = []) {
  return sites
    .filter((s) => !s.archived)
    .map((site) => {
      const siteJobs = jobs.filter(
        (j) => j.siteId === site.id || (!j.siteId && j.siteLabel === site.name),
      )
      return {
        siteId: site.id,
        name: site.name,
        total: siteJobs.length,
        completed: siteJobs.filter((j) => j.status === 'completed').length,
        outstanding: siteJobs.filter((j) => ACTIVE_STATUSES.has(j.status)).length,
      }
    })
    .sort((a, b) => b.total - a.total)
}

export function computeReportSummary(jobs = [], invoices = []) {
  const total = jobs.length
  const completedJobs = jobs.filter((j) => j.status === 'completed')
  const completionRate = total > 0 ? Math.round((completedJobs.length / total) * 100) : null

  // Genuine timestamp-only average resolution time (hours)
  const resolutionSamples = completedJobs
    .filter(
      (j) =>
        typeof j.createdAt === 'number' &&
        typeof j.completedAt === 'number' &&
        j.completedAt >= j.createdAt,
    )
    .map((j) => (j.completedAt - j.createdAt) / 3600000)

  const avgResolutionHours =
    resolutionSamples.length > 0
      ? Number((resolutionSamples.reduce((s, v) => s + v, 0) / resolutionSamples.length).toFixed(1))
      : null

  const jobIds = new Set(jobs.map((j) => j.id))
  const outstandingAmount = invoices
    .filter((inv) => jobIds.has(inv.jobId) && inv.status !== 'void' && inv.status !== 'paid')
    .reduce((sum, inv) => sum + Math.max(0, inv.balanceDue ?? inv.total ?? 0), 0)

  const categoryMap = new Map()
  for (const job of jobs) {
    const svcName = getServiceById(job.serviceId)?.name || job.serviceId
    const curr = categoryMap.get(job.serviceId) || {
      serviceId: job.serviceId,
      name: svcName,
      total: 0,
      completed: 0,
      active: 0,
    }
    curr.total += 1
    if (job.status === 'completed') curr.completed += 1
    if (ACTIVE_STATUSES.has(job.status)) curr.active += 1
    categoryMap.set(job.serviceId, curr)
  }

  return {
    total,
    completed: completedJobs.length,
    completionRate,
    avgResolutionHours,
    resolutionSampleCount: resolutionSamples.length,
    outstandingAmount,
    byCategory: [...categoryMap.values()].sort((a, b) => b.total - a.total),
  }
}
