// Pure Stage 11.3 Super Admin helpers: simulated permission matrix, runtime service
// configuration overlay, intelligent technician allocation explanations, and
// derived cross-role analytics/reports. Zero hardcoded KPIs — every metric derives
// directly from shared platform state records.

import { serviceCatalog as BASE_CATALOG } from '../data/catalog.js'
import { isInvoiceOverdue } from './clientAnalytics.js'
import { checkProviderEligibility, countOpenJobsForProvider } from './dispatch.js'
import { classifyOemWarranty, computeTicketTat } from './oemAnalytics.js'

const DAY_MS = 86400000

export const DEMO_ADMIN_CREDS = Object.freeze({
  email: 'admin@onit.demo.example',
  passwordHint: 'Admin@1234',
  accountId: 'admin-001',
  displayName: 'Ananya Rao (Demo Admin)',
})

export const ADMIN_PERMISSION_KEYS = ['view', 'create', 'edit', 'assign', 'approve', 'export']

export const ADMIN_ROLE_PROFILES = Object.freeze([
  {
    id: 'super_admin',
    label: 'Super Admin',
    description: 'Full access to all prototype administration modules and settings.',
    permissions: { view: true, create: true, edit: true, assign: true, approve: true, export: true },
  },
  {
    id: 'ops_manager',
    label: 'Operations Manager',
    description: 'Manage bookings, assign technicians and monitor service coverage.',
    permissions: { view: true, create: true, edit: true, assign: true, approve: false, export: true },
  },
  {
    id: 'support_exec',
    label: 'Support Executive',
    description: 'Handle complaints, customer lookups and review moderation queue.',
    permissions: { view: true, create: false, edit: true, assign: false, approve: true, export: false },
  },
  {
    id: 'finance_manager',
    label: 'Finance Manager',
    description: 'Inspect invoices, collected revenue, settlements and export reports.',
    permissions: { view: true, create: false, edit: false, assign: false, approve: true, export: true },
  },
])

export function hasAdminPermission(profileId, permission) {
  const profile = ADMIN_ROLE_PROFILES.find((p) => p.id === profileId) || ADMIN_ROLE_PROFILES[0]
  return Boolean(profile.permissions[permission])
}

export function formatInr(value) {
  const num = Number(value) || 0
  return `₹${Math.round(num).toLocaleString('en-IN')}`
}

export function maskPhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '')
  if (digits.length < 4) return '—'
  return `••••••${digits.slice(-4)}`
}

export function maskEmail(email = '') {
  const str = String(email || '').trim()
  const at = str.indexOf('@')
  if (at <= 1) return str || '—'
  return `${str[0]}•••${str.slice(at)}`
}

// ---------- Runtime Service Catalogue Overlay ----------
export function getEffectiveServiceCatalog(serviceConfigOverrides = {}) {
  const overrides = serviceConfigOverrides && typeof serviceConfigOverrides === 'object' ? serviceConfigOverrides : {}
  return BASE_CATALOG.map((svc) => {
    const ov = overrides[svc.id]
    if (!ov) return { ...svc, active: true, tasks: svc.tasks.map((t) => ({ ...t, active: true })) }
    const taskOvs = ov.tasks && typeof ov.tasks === 'object' ? ov.tasks : {}
    return {
      ...svc,
      summary: typeof ov.description === 'string' && ov.description.trim() ? ov.description.trim() : svc.summary,
      active: ov.active !== false,
      tasks: svc.tasks.map((t) => {
        const tov = taskOvs[t.id]
        if (!tov) return { ...t, active: true }
        return {
          ...t,
          name: typeof tov.name === 'string' && tov.name.trim() ? tov.name.trim() : t.name,
          price: Number.isFinite(Number(tov.price)) && Number(tov.price) >= 0 ? Math.round(Number(tov.price)) : t.price,
          active: tov.active !== false,
        }
      }),
    }
  })
}

export function getEffectiveServiceById(serviceConfigOverrides, id) {
  return getEffectiveServiceCatalog(serviceConfigOverrides).find((s) => s.id === id) || null
}

// ---------- Date Window Helper ----------
export function resolveDateBounds(rangeKey = '30d', customStart = '', customEnd = '', now = Date.now()) {
  const endTs = now
  if (rangeKey === 'today') {
    const d = new Date(now)
    return { start: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), end: endTs, label: 'Today' }
  }
  if (rangeKey === '7d') return { start: now - 7 * DAY_MS, end: endTs, label: 'Last 7 days' }
  if (rangeKey === '90d') return { start: now - 90 * DAY_MS, end: endTs, label: 'Last 90 days' }
  if (rangeKey === 'all') return { start: 0, end: endTs, label: 'All time' }
  if (rangeKey === 'custom' && customStart && customEnd) {
    const s = Date.parse(customStart)
    const e = Date.parse(customEnd)
    if (Number.isFinite(s) && Number.isFinite(e) && s <= e) {
      return { start: s, end: e + DAY_MS - 1, label: `${customStart} to ${customEnd}` }
    }
  }
  return { start: now - 30 * DAY_MS, end: endTs, label: 'Last 30 days' }
}

export function filterByDateBounds(records = [], tsKey = 'createdAt', bounds = { start: 0, end: Date.now() }) {
  return records.filter((r) => {
    const ts = r?.[tsKey]
    if (typeof ts !== 'number' || !Number.isFinite(ts)) return false
    return ts >= bounds.start && ts <= bounds.end
  })
}

// ---------- Revenue & Financial Breakdown (Zero Double Counting) ----------
export function computeRevenueBreakdown(invoices = [], earnings = [], now = Date.now()) {
  const activeInvoices = invoices.filter((inv) => inv.status !== 'void')
  let collected = 0
  let outstanding = 0
  let overdue = 0
  let paidCount = 0
  let unpaidCount = 0
  let overdueCount = 0

  for (const inv of activeInvoices) {
    const total = Number(inv.total) || 0
    const advancePaid = Number(inv.advancePaid) || 0
    const balanceDue = Number.isFinite(inv.balanceDue) ? Number(inv.balanceDue) : Math.max(0, total - advancePaid)

    if (inv.status === 'paid') {
      collected += total
      paidCount += 1
    } else {
      collected += advancePaid
      outstanding += balanceDue
      unpaidCount += 1
      if (isInvoiceOverdue(inv, now)) {
        overdue += balanceDue
        overdueCount += 1
      }
    }
  }

  const providerEarningsTotal = earnings.reduce((s, e) => s + (Number(e.payoutAmount) || 0), 0)
  const pendingSettlements = earnings
    .filter((e) => e.status !== 'settled')
    .reduce((s, e) => s + (Number(e.payoutAmount) || 0), 0)

  return {
    collected,
    outstanding,
    overdue,
    paidCount,
    unpaidCount,
    overdueCount,
    providerEarningsTotal,
    pendingSettlements,
  }
}

// ---------- Admin Overview KPIs ----------
export function computeAdminMetrics(state, bounds, now = Date.now()) {
  const jobs = state.jobs || []
  const rangedJobs = filterByDateBounds(jobs, 'createdAt', bounds)
  const activeStatuses = new Set(['requested', 'under_review', 'assigned', 'accepted', 'in_progress'])

  const revenue = computeRevenueBreakdown(state.invoices || [], state.earnings || [], now)
  const availableProviders = (state.serviceProviders || []).filter(
    (p) => p.availability === 'available' && p.accountStatus !== 'inactive',
  ).length
  const openComplaints = (state.complaints || []).filter(
    (c) => !['resolved', 'closed'].includes(c.status),
  ).length

  return {
    totalBookings: rangedJobs.length,
    totalBookingsAllTime: jobs.length,
    activeJobs: jobs.filter((j) => activeStatuses.has(j.status)).length,
    completedServices: rangedJobs.filter((j) => j.status === 'completed').length,
    completedAllTime: jobs.filter((j) => j.status === 'completed').length,
    cancelledInRange: rangedJobs.filter((j) => j.status === 'cancelled').length,
    availableTechnicians: availableProviders,
    totalTechnicians: (state.serviceProviders || []).length,
    collectedRevenue: revenue.collected,
    outstandingRevenue: revenue.outstanding,
    overdueRevenue: revenue.overdue,
    openComplaints,
  }
}

// ---------- Needs Attention Alerts (Strictly Live Counts) ----------
export function computeNeedsAttention(state, now = Date.now()) {
  const jobs = state.jobs || []
  const complaints = state.complaints || []
  const reviews = state.reviews || []
  const invoices = state.invoices || []
  const kycMap = state.providerKyc || {}

  const unassignedCount = jobs.filter(
    (j) => !j.assignedProviderId && ['requested', 'under_review'].includes(j.status),
  ).length
  const urgentActiveCount = jobs.filter(
    (j) =>
      String(j.priority || '').toLowerCase() === 'urgent' &&
      !['completed', 'cancelled'].includes(j.status),
  ).length
  const overdueOemCount = jobs.filter((j) => {
    if (j.ownerRole !== 'oem' || ['completed', 'cancelled'].includes(j.status)) return false
    return computeTicketTat(j, now).status === 'overdue'
  }).length
  const openComplaintCount = complaints.filter(
    (c) => !['resolved', 'closed'].includes(c.status),
  ).length
  const pendingReviewCount = reviews.filter(
    (r) => (r.moderationStatus || 'pending_review') === 'pending_review',
  ).length
  const pendingKycCount = Object.values(kycMap).filter((rec) =>
    Object.values(rec?.docs || {}).some((d) => d?.status === 'pending' || d?.status === 'submitted'),
  ).length
  const overdueInvoices = invoices.filter((inv) => isInvoiceOverdue(inv, now))
  const overdueInvoiceCount = overdueInvoices.length

  const items = [
    {
      id: 'unassigned',
      count: unassignedCount,
      title: `${unassignedCount} unassigned request${unassignedCount === 1 ? '' : 's'}`,
      actionLabel: 'Assign technician',
      to: '/admin/bookings?status=unassigned',
      tone: 'warning',
    },
    {
      id: 'urgent',
      count: urgentActiveCount,
      title: `${urgentActiveCount} urgent active ticket${urgentActiveCount === 1 ? '' : 's'}`,
      actionLabel: 'View urgent',
      to: '/admin/bookings?priority=Urgent',
      tone: 'critical',
    },
    {
      id: 'overdue-oem',
      count: overdueOemCount,
      title: `${overdueOemCount} overdue OEM ticket${overdueOemCount === 1 ? '' : 's'}`,
      actionLabel: 'Review OEM queue',
      to: '/admin/oems',
      tone: 'critical',
    },
    {
      id: 'complaints',
      count: openComplaintCount,
      title: `${openComplaintCount} complaint${openComplaintCount === 1 ? '' : 's'} awaiting review`,
      actionLabel: 'View complaints',
      to: '/admin/complaints',
      tone: 'warning',
    },
    {
      id: 'reviews',
      count: pendingReviewCount,
      title: `${pendingReviewCount} review${pendingReviewCount === 1 ? '' : 's'} awaiting moderation`,
      actionLabel: 'Review now',
      to: '/admin/reviews',
      tone: 'info',
    },
    {
      id: 'kyc',
      count: pendingKycCount,
      title: `${pendingKycCount} provider${pendingKycCount === 1 ? '' : 's'} pending verification`,
      actionLabel: 'Review KYC',
      to: '/admin/providers',
      tone: 'info',
    },
    {
      id: 'overdue-invoices',
      count: overdueInvoiceCount,
      title: `${overdueInvoiceCount} overdue invoice${overdueInvoiceCount === 1 ? '' : 's'}`,
      actionLabel: 'Inspect payments',
      to: '/admin/payments?status=overdue',
      tone: 'critical',
    },
  ]

  return items.filter((item) => item.count > 0)
}

// ---------- Analytics Chart Datasets ----------
export function computeAdminTrendSeries(jobs = [], days = 30, now = Date.now()) {
  const bucketCount = days <= 7 ? days : days <= 30 ? 6 : 6
  const stepMs = (days * DAY_MS) / bucketCount
  const start = now - days * DAY_MS
  const buckets = Array.from({ length: bucketCount }, (_, i) => {
    const bucketStart = start + i * stepMs
    const bucketEnd = bucketStart + stepMs
    const d = new Date(bucketEnd)
    return {
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      created: 0,
      completed: 0,
      start: bucketStart,
      end: bucketEnd,
    }
  })

  for (const job of jobs) {
    if (typeof job.createdAt === 'number' && job.createdAt >= start) {
      const idx = Math.min(bucketCount - 1, Math.floor((job.createdAt - start) / stepMs))
      if (idx >= 0) buckets[idx].created += 1
    }
    if (job.status === 'completed' && typeof job.completedAt === 'number' && job.completedAt >= start) {
      const idx = Math.min(bucketCount - 1, Math.floor((job.completedAt - start) / stepMs))
      if (idx >= 0) buckets[idx].completed += 1
    }
  }
  return buckets.map(({ label, created, completed }) => ({ label, created, completed }))
}

export function computeSourceDistribution(jobs = []) {
  const counts = { customer: 0, client: 0, oem: 0 }
  for (const job of jobs) {
    if (job.ownerRole === 'client') counts.client += 1
    else if (job.ownerRole === 'oem') counts.oem += 1
    else counts.customer += 1
  }
  return [
    { key: 'customer', name: 'Customer', value: counts.customer, color: '#006d61' },
    { key: 'client', name: 'Corporate', value: counts.client, color: '#102f32' },
    { key: 'oem', name: 'OEM', value: counts.oem, color: '#0ea5a0' },
  ]
}

export function computeCategoryPerformance(jobs = [], catalog = BASE_CATALOG) {
  const counts = new Map(catalog.map((s) => [s.id, { id: s.id, name: s.name, bookings: 0, completed: 0 }]))
  for (const job of jobs) {
    const entry = counts.get(job.serviceId)
    if (entry) {
      entry.bookings += 1
      if (job.status === 'completed') entry.completed += 1
    }
  }
  return [...counts.values()].sort((a, b) => b.bookings - a.bookings)
}

export function computeLocationPerformance(pincodeCoverage = [], jobs = [], providers = [], complaints = []) {
  const jobMap = new Map(jobs.map((j) => [j.id, j]))
  return pincodeCoverage.map((loc) => {
    const locJobs = jobs.filter((j) => j.pincode === loc.pincode)
    const completed = locJobs.filter((j) => j.status === 'completed').length
    const activePros = providers.filter(
      (p) =>
        p.accountStatus !== 'inactive' &&
        p.availability === 'available' &&
        p.pincodes?.includes(loc.pincode),
    ).length
    const openComplaints = complaints.filter((c) => {
      if (['resolved', 'closed'].includes(c.status)) return false
      const job = jobMap.get(c.jobId)
      return job?.pincode === loc.pincode
    }).length

    return {
      pincode: loc.pincode,
      areaName: loc.areaName,
      active: Boolean(loc.active),
      bookingVolume: locJobs.length,
      completed,
      completionRate: locJobs.length > 0 ? Math.round((completed / locJobs.length) * 100) : null,
      activeTechnicians: activePros,
      openComplaints,
    }
  })
}

// ---------- Intelligent Technician Allocation ("Suggested assignment") ----------
// Uses ONLY real skills, PIN coverage, online status, active workload, capacity,
// repeat-customer history, and existing sample ratings. Zero fabricated metrics.
export function rankAdminAllocationCandidates(providers = [], job, jobs = []) {
  if (!job) return []
  const priorCustomerProIds = new Set(
    jobs
      .filter(
        (j) =>
          j.id !== job.id &&
          j.ownerId === job.ownerId &&
          j.status === 'completed' &&
          j.assignedProviderId,
      )
      .map((j) => j.assignedProviderId),
  )

  return providers
    .map((provider) => {
      const deactivated = provider.accountStatus === 'inactive'
      const check = checkProviderEligibility(provider, job, jobs)
      const eligible = check.eligible && !deactivated
      const openJobs = countOpenJobsForProvider(provider, jobs)
      const maxJobs = provider.maxOpenJobs ?? 4
      const isRepeat = priorCustomerProIds.has(provider.id) || provider.id === job.originalProviderId
      const isCurrent = provider.id === job.assignedProviderId
      const reasons = []

      if (provider.skills?.includes(job.serviceId)) reasons.push('Matches required expertise')
      if (job.pincode && provider.pincodes?.includes(job.pincode)) reasons.push('Covers selected PIN code')
      if (!deactivated && provider.availability === 'available' && openJobs < maxJobs) {
        reasons.push(`Available capacity (${openJobs} of ${maxJobs} active jobs)`)
      }
      if (isRepeat) reasons.push('Previously serviced this customer')

      const blockers = [...check.reasons]
      if (deactivated) blockers.unshift('Account deactivated')
      if (isCurrent) blockers.unshift('Currently assigned')

      const score =
        (isRepeat ? 20 : 0) +
        (maxJobs - openJobs) * 4 +
        (Number(provider.sampleRating) || 0)

      return {
        provider,
        eligible: eligible && !isCurrent,
        isCurrent,
        openJobs,
        maxJobs,
        isRepeat,
        reasons,
        blockers,
        score,
      }
    })
    .sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1
      return b.score - a.score
    })
}

// ---------- Consolidated Business Reports ----------
export function computeAdminReports(state, now = Date.now()) {
  const jobs = state.jobs || []
  const complaints = state.complaints || []
  const reviews = state.reviews || []
  const completed = jobs.filter((j) => j.status === 'completed')
  const cancelled = jobs.filter((j) => j.status === 'cancelled')

  const validResDurations = completed
    .filter((j) => typeof j.createdAt === 'number' && typeof j.completedAt === 'number' && j.completedAt >= j.createdAt)
    .map((j) => (j.completedAt - j.createdAt) / 3600000)

  const avgResolutionHours =
    validResDurations.length > 0
      ? Number((validResDurations.reduce((a, b) => a + b, 0) / validResDurations.length).toFixed(1))
      : null

  const resolvedComplaints = complaints.filter((c) => ['resolved', 'closed'].includes(c.status)).length
  const ratingCounts = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => Number(r.stars) === stars).length,
  }))

  const oemJobs = jobs.filter((j) => j.ownerRole === 'oem')
  const oemWarrantySummary = oemJobs.reduce((acc, j) => {
    const key = classifyOemWarranty(j)
    acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})

  return {
    totalJobs: jobs.length,
    completionRate: jobs.length > 0 ? Math.round((completed.length / jobs.length) * 100) : null,
    cancellationRate: jobs.length > 0 ? Math.round((cancelled.length / jobs.length) * 100) : null,
    avgResolutionHours,
    complaintResolutionRate:
      complaints.length > 0 ? Math.round((resolvedComplaints / complaints.length) * 100) : null,
    resolvedComplaints,
    totalComplaints: complaints.length,
    ratingCounts,
    byService: computeCategoryPerformance(jobs),
    byLocation: computeLocationPerformance(state.pincodeCoverage, jobs, state.serviceProviders, complaints),
    bySource: computeSourceDistribution(jobs),
    financial: computeRevenueBreakdown(state.invoices || [], state.earnings || [], now),
    oemWarrantySummary,
  }
}
