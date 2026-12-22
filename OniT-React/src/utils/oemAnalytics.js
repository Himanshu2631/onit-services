// Pure OEM warranty assessment, TAT monitoring, invoice reconciliation, and MIS analytics.
// All targets and metrics are illustrative demonstration calculations derived from live records.

const DAY_MS = 86400000
const HOUR_MS = 3600000

export const DEFAULT_TAT_TARGETS = Object.freeze({
  Urgent: 12,
  High: 24,
  Medium: 48,
  Low: 72,
})

export const DEFAULT_AT_RISK_RATIO = 0.25 // At risk when <= 25% of target window remains

export const VALID_OEM_SERVICE_TYPES = Object.freeze([
  'Installation',
  'Repair',
  'Maintenance',
  'Inspection',
])

export const WARRANTY_CATEGORIES = Object.freeze([
  'in_warranty',
  'out_of_warranty',
  'pending_verification',
  'not_applicable',
])

export const WARRANTY_LABELS = Object.freeze({
  in_warranty: 'In warranty',
  out_of_warranty: 'Expired / non-warranty',
  pending_verification: 'Pending verification',
  not_applicable: 'Not applicable',
})

// Canonical warranty classifier — guarantees every OEM ticket maps to EXACTLY ONE bucket.
// Never silently drops tickets with missing legacy warrantyStatus fields.
export function classifyOemWarranty(job) {
  if (!job) return 'pending_verification'
  if (WARRANTY_CATEGORIES.includes(job.warrantyStatus)) {
    return job.warrantyStatus
  }
  if (job.type === 1) return 'in_warranty'
  if (job.type === 0) return 'out_of_warranty'
  return 'pending_verification'
}

export function formatDurationHm(hours) {
  if (!Number.isFinite(hours) || hours < 0) return '—'
  const totalMinutes = Math.round(hours * 60)
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

export function tatUrgencyRank(job, tat) {
  if (!tat) return 99
  if (tat.state === 'overdue') return job?.priority === 'Urgent' ? 0 : 1
  if (tat.state === 'at_risk') return 2
  if (tat.state === 'on_track') return 3
  if (tat.state === 'resolved_late') return 4
  if (tat.state === 'resolved_within_target') return 5
  return 6
}

// Evaluate manufacturer product warranty AS OF requestDate.
// Strictly separate from the customer 30-day repeat-service review window.
export function assessProductWarranty({ product, purchaseDate, requestDate = Date.now() }) {
  if (!product) {
    return {
      status: 'pending_verification',
      label: 'Pending verification',
      reason: 'Product record missing from manufacturer catalog.',
      expiresAt: null,
    }
  }
  const policyMonths = Number(product.warrantyMonths)
  if (!Number.isFinite(policyMonths) || policyMonths <= 0) {
    return {
      status: 'pending_verification',
      label: 'Pending verification',
      reason: 'No active warranty policy configured for this product.',
      expiresAt: null,
    }
  }
  if (!purchaseDate) {
    return {
      status: 'pending_verification',
      label: 'Pending verification',
      reason: 'Purchase date not provided — manual invoice verification required.',
      expiresAt: null,
    }
  }

  const buyMs = typeof purchaseDate === 'number' ? purchaseDate : Date.parse(purchaseDate)
  const reqMs = typeof requestDate === 'number' ? requestDate : Date.parse(requestDate)
  if (!Number.isFinite(buyMs) || !Number.isFinite(reqMs)) {
    return {
      status: 'pending_verification',
      label: 'Pending verification',
      reason: 'Invalid purchase or request date supplied.',
      expiresAt: null,
    }
  }
  if (buyMs > reqMs) {
    return {
      status: 'pending_verification',
      label: 'Pending verification',
      reason: 'Purchase date is in the future relative to the service request date.',
      expiresAt: null,
    }
  }

  const expiry = new Date(buyMs)
  expiry.setMonth(expiry.getMonth() + policyMonths)
  const expiresAt = expiry.getTime()

  if (reqMs <= expiresAt) {
    return {
      status: 'in_warranty',
      label: 'In warranty',
      reason: `Within ${policyMonths}-month product warranty window as of request date. Subject to physical inspection.`,
      expiresAt,
    }
  }
  return {
    status: 'out_of_warranty',
    label: 'Out of warranty',
    reason: `Exceeded ${policyMonths}-month product warranty period before request date.`,
    expiresAt,
  }
}

// Compute turnaround time (TAT) strictly from genuine sample timestamps.
// Excludes cancelled tickets and freezes completed tickets at completedAt.
export function computeTicketTat(
  job,
  now = Date.now(),
  targets = DEFAULT_TAT_TARGETS,
  atRiskRatio = DEFAULT_AT_RISK_RATIO,
) {
  if (!job || job.status === 'cancelled') {
    return {
      state: 'excluded',
      label: 'Excluded',
      targetHours: null,
      deadlineAt: null,
      elapsedHours: null,
      remainingHours: null,
      overdueHours: 0,
      progressPct: 0,
    }
  }

  const targetHours = targets[job.priority || 'Medium'] ?? targets.Medium ?? 48
  if (typeof job.createdAt !== 'number' || !Number.isFinite(job.createdAt)) {
    return {
      state: 'unknown',
      label: 'Missing timestamp',
      targetHours,
      deadlineAt: null,
      elapsedHours: null,
      remainingHours: null,
      overdueHours: 0,
      progressPct: 0,
    }
  }

  const deadlineAt = job.createdAt + targetHours * HOUR_MS

  if (job.status === 'completed') {
    if (typeof job.completedAt !== 'number' || !Number.isFinite(job.completedAt) || job.completedAt < job.createdAt) {
      return {
        state: 'unknown',
        label: 'Missing completion time',
        targetHours,
        deadlineAt,
        elapsedHours: null,
        remainingHours: 0,
        overdueHours: 0,
        progressPct: 100,
      }
    }
    const elapsedHours = Number(((job.completedAt - job.createdAt) / HOUR_MS).toFixed(1))
    const within = job.completedAt <= deadlineAt
    const overdueHours = within ? 0 : Number(((job.completedAt - deadlineAt) / HOUR_MS).toFixed(1))
    return {
      state: within ? 'resolved_within_target' : 'resolved_late',
      label: within ? 'Resolved within target' : 'Resolved late',
      targetHours,
      deadlineAt,
      elapsedHours,
      remainingHours: 0,
      overdueHours,
      progressPct: Math.min(100, Math.round((elapsedHours / targetHours) * 100)),
    }
  }

  const elapsedHours = Math.max(0, Number(((now - job.createdAt) / HOUR_MS).toFixed(1)))
  const diffHours = Number(((deadlineAt - now) / HOUR_MS).toFixed(1))
  const progressPct = Math.min(100, Math.max(0, Math.round((elapsedHours / targetHours) * 100)))

  if (diffHours < 0) {
    return {
      state: 'overdue',
      label: 'Overdue',
      targetHours,
      deadlineAt,
      elapsedHours,
      remainingHours: 0,
      overdueHours: Math.abs(diffHours),
      progressPct: 100,
    }
  }

  const atRiskWindow = targetHours * atRiskRatio
  if (diffHours <= atRiskWindow) {
    return {
      state: 'at_risk',
      label: 'At risk',
      targetHours,
      deadlineAt,
      elapsedHours,
      remainingHours: diffHours,
      overdueHours: 0,
      progressPct,
    }
  }

  return {
    state: 'on_track',
    label: 'On track',
    targetHours,
    deadlineAt,
    elapsedHours,
    remainingHours: diffHours,
    overdueHours: 0,
    progressPct,
  }
}

export function computeOemInvoiceBreakdown(serviceCharge = 0, partsCost = 0) {
  const svc = Math.max(0, Number(serviceCharge) || 0)
  const parts = Math.max(0, Number(partsCost) || 0)
  return {
    serviceCharge: svc,
    partsCost: parts,
    total: svc + parts,
  }
}

export function computeOemKpis(jobs = [], now = Date.now(), targets = DEFAULT_TAT_TARGETS) {
  const active = jobs.filter(
    (j) => !['completed', 'cancelled'].includes(j.status),
  ).length
  const warrantyCalls = jobs.filter((j) => classifyOemWarranty(j) === 'in_warranty').length
  const tatList = jobs.map((j) => computeTicketTat(j, now, targets))
  const overdue = tatList.filter((t) => t.state === 'overdue').length
  const atRisk = tatList.filter((t) => t.state === 'at_risk').length
  const completedTimes = tatList
    .filter((t) => t.state === 'resolved_within_target' || t.state === 'resolved_late')
    .map((t) => t.elapsedHours)
  const avgTatHours =
    completedTimes.length > 0
      ? Number((completedTimes.reduce((s, v) => s + v, 0) / completedTimes.length).toFixed(1))
      : null
  const unassigned = jobs.filter(
    (j) => !['completed', 'cancelled'].includes(j.status) && !j.assignedProviderId,
  ).length
  const pendingWarranty = jobs.filter(
    (j) => classifyOemWarranty(j) === 'pending_verification',
  ).length

  return {
    total: jobs.length,
    active,
    warrantyCalls,
    avgTatHours,
    overdue,
    atRisk,
    unassigned,
    pendingWarranty,
  }
}

export function computeOemWarrantyDistribution(jobs = []) {
  const counts = {
    in_warranty: 0,
    out_of_warranty: 0,
    pending_verification: 0,
    not_applicable: 0,
  }
  for (const job of jobs) {
    const key = classifyOemWarranty(job)
    counts[key] += 1
  }
  return [
    { key: 'in_warranty', name: WARRANTY_LABELS.in_warranty, value: counts.in_warranty },
    { key: 'out_of_warranty', name: WARRANTY_LABELS.out_of_warranty, value: counts.out_of_warranty },
    { key: 'pending_verification', name: WARRANTY_LABELS.pending_verification, value: counts.pending_verification },
    { key: 'not_applicable', name: WARRANTY_LABELS.not_applicable, value: counts.not_applicable },
  ].filter((d) => d.value > 0)
}

export function computeOemProductVolume(products = [], jobs = []) {
  return products
    .filter((p) => !p.archived)
    .map((product) => ({
      productId: product.id,
      name: product.sku || product.name,
      fullName: product.name,
      count: jobs.filter((j) => j.productId === product.id).length,
    }))
    .sort((a, b) => b.count - a.count)
}

export function computeOemTatPerformance(jobs = [], now = Date.now(), targets = DEFAULT_TAT_TARGETS) {
  let within = 0
  let late = 0
  for (const job of jobs) {
    const t = computeTicketTat(job, now, targets)
    if (t.state === 'resolved_within_target') within += 1
    else if (t.state === 'resolved_late') late += 1
  }
  const resolvedTotal = within + late
  return {
    within,
    late,
    resolvedTotal,
    withinPct: resolvedTotal > 0 ? Math.round((within / resolvedTotal) * 100) : null,
    series: [
      { name: 'Within target', value: within },
      { name: 'Resolved late', value: late },
    ],
  }
}

export function computeOemMisReport({
  jobs = [],
  partsUsage = [],
  invoices = [],
  now = Date.now(),
  targets = DEFAULT_TAT_TARGETS,
}) {
  const total = jobs.length
  const completed = jobs.filter((j) => j.status === 'completed').length
  const installations = jobs.filter((j) => j.serviceType === 'Installation').length
  const repairs = jobs.filter((j) => (j.serviceType || 'Repair') === 'Repair').length
  const warrantyCalls = jobs.filter((j) => classifyOemWarranty(j) === 'in_warranty').length
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : null
  const tatPerf = computeOemTatPerformance(jobs, now, targets)
  const kpis = computeOemKpis(jobs, now, targets)

  const jobIds = new Set(jobs.map((j) => j.id))
  const partsCost = partsUsage
    .filter((u) => jobIds.has(u.jobId))
    .reduce((sum, u) => sum + Math.max(0, Number(u.totalCost) || 0), 0)
  const outstandingInvoices = invoices
    .filter((inv) => jobIds.has(inv.jobId) && inv.status !== 'void' && inv.status !== 'paid')
    .reduce((sum, inv) => sum + Math.max(0, inv.balanceDue ?? inv.total ?? 0), 0)

  const byServiceType = {}
  for (const job of jobs) {
    const st = job.serviceType || 'Repair'
    byServiceType[st] = (byServiceType[st] || 0) + 1
  }

  return {
    total,
    completed,
    installations,
    repairs,
    warrantyCalls,
    completionRate,
    avgTatHours: kpis.avgTatHours,
    withinTargetPct: tatPerf.withinPct,
    partsCost,
    outstandingInvoices,
    byServiceType: Object.entries(byServiceType).map(([name, count]) => ({ name, count })),
  }
}

export function computeOemTrendSeries(jobs = [], rangeDays = 30, now = Date.now()) {
  const bucketsCount = rangeDays <= 7 ? 7 : 6
  const spanMs = (rangeDays * DAY_MS) / bucketsCount
  const start = now - rangeDays * DAY_MS
  const buckets = Array.from({ length: bucketsCount }, (_, i) => {
    const bStart = start + i * spanMs
    const bEnd = i === bucketsCount - 1 ? now + 1 : start + (i + 1) * spanMs
    return {
      label: new Date(bStart).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      start: bStart,
      end: bEnd,
      created: 0,
      resolved: 0,
    }
  })

  for (const job of jobs) {
    if (typeof job.createdAt === 'number' && job.createdAt >= start && job.createdAt <= now) {
      const b = buckets.find((x) => job.createdAt >= x.start && job.createdAt < x.end)
      if (b) b.created += 1
    }
    if (
      job.status === 'completed' &&
      typeof job.completedAt === 'number' &&
      job.completedAt >= start &&
      job.completedAt <= now
    ) {
      const b = buckets.find((x) => job.completedAt >= x.start && job.completedAt < x.end)
      if (b) b.resolved += 1
    }
  }
  return buckets.map(({ label, created, resolved }) => ({ label, created, resolved }))
}
