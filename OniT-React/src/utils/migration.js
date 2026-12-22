// Safe localStorage migration between v1 (onit.concept.v1) and v2 (onit.platform.v2).
// Preserves all existing bookings, reviews, and selected area without throwing or losing data.

import { isPlainObject, sanitizeState } from '../data/catalog.js'
import { DEMO_SEED_VERSION } from '../data/mockData.js'
import { buildDemoSessionForRole, isSessionIdValidForRole } from './auth.js'
import { computeProviderPayout } from './providerEarnings.js'
import { buildInitialPlatformState } from './workflow.js'

export const LEGACY_STORAGE_KEY = 'onit.concept.v1'
export const PLATFORM_STORAGE_KEY = 'onit.platform.v2'

// Idempotent backfill: preserves all user-created & modified records (matching by id)
// while adding newly introduced demo seed records only once when upgrading seed versions.
export function mergeMissingDemoRecords(existing = [], seeded = []) {
  const safeExisting = Array.isArray(existing) ? existing : []
  const seenIds = new Set(safeExisting.map((item) => item?.id).filter(Boolean))
  const additions = (Array.isArray(seeded) ? seeded : []).filter(
    (item) => item?.id && !seenIds.has(item.id),
  )
  return additions.length > 0 ? [...safeExisting, ...additions] : safeExisting
}

// Idempotently repairs outdated provider job payouts (only when no earning record exists and the stored
// value matches the old hardcoded 0.72 ratio) and backfills missing earning records keyed strictly by jobId
// to guarantee zero duplicate earnings and zero double-counting across existing localStorage states.
export function repairProviderEarningsData({
  jobs = [],
  earnings = [],
  baseEarnings = [],
  providers = [],
} = {}) {
  const safeJobs = Array.isArray(jobs) ? jobs : []
  const safeEarnings = Array.isArray(earnings) ? earnings : []
  const provMap = new Map((Array.isArray(providers) ? providers : []).map((p) => [p.id, p]))
  const baseEarnByJobId = new Map(
    (Array.isArray(baseEarnings) ? baseEarnings : [])
      .filter((e) => e?.jobId)
      .map((e) => [e.jobId, e]),
  )

  const seenJobIds = new Set()
  const seenEarnIds = new Set()
  const dedupedEarnings = []
  for (const entry of safeEarnings) {
    if (!entry) continue
    if (entry.jobId && seenJobIds.has(entry.jobId)) continue
    if (entry.id && seenEarnIds.has(entry.id)) continue
    if (entry.jobId) seenJobIds.add(entry.jobId)
    if (entry.id) seenEarnIds.add(entry.id)
    dedupedEarnings.push(entry)
  }

  let jobsChanged = false
  const repairedJobs = safeJobs.map((job) => {
    if (!job || !job.assignedProviderId || seenJobIds.has(job.id)) return job
    const provider = provMap.get(job.assignedProviderId)
    if (!provider) return job
    const ratio = Number(provider.payoutRatio)
    if (!Number.isFinite(ratio) || ratio <= 0 || ratio > 1 || ratio === 0.72) return job
    const legacyHardcoded = Math.max(0, Math.round((Number(job.amount) || 0) * 0.72))
    const expected = computeProviderPayout(job.amount, provider)
    if (expected !== null && job.payoutAmount === legacyHardcoded && expected !== job.payoutAmount) {
      jobsChanged = true
      return { ...job, payoutAmount: expected }
    }
    return job
  })

  let maxEarnNum = 1200
  for (const e of dedupedEarnings) {
    const m = typeof e?.id === 'string' ? e.id.match(/^earn-(\d+)$/) : null
    if (m) {
      const n = Number(m[1])
      if (Number.isFinite(n) && n > maxEarnNum) maxEarnNum = n
    }
  }

  const additions = []
  for (const job of repairedJobs) {
    if (!job || job.status !== 'completed' || !job.assignedProviderId || seenJobIds.has(job.id)) {
      continue
    }
    const baseMatch = baseEarnByJobId.get(job.id)
    if (baseMatch && !seenEarnIds.has(baseMatch.id)) {
      seenJobIds.add(job.id)
      seenEarnIds.add(baseMatch.id)
      additions.push(baseMatch)
      continue
    }
    const provider = provMap.get(job.assignedProviderId)
    const grossAmount = Number.isFinite(Number(job.amount)) ? Math.max(0, Math.round(Number(job.amount))) : null
    const payoutAmount =
      Number.isFinite(Number(job.payoutAmount)) &&
      Number(job.payoutAmount) >= 0 &&
      (Number(job.payoutAmount) > 0 || grossAmount === 0)
        ? Math.round(Number(job.payoutAmount))
        : computeProviderPayout(grossAmount, provider)
    if (payoutAmount === null) continue
    maxEarnNum += 1
    const nextId = `earn-${maxEarnNum}`
    seenJobIds.add(job.id)
    seenEarnIds.add(nextId)
    const ts = job.completedAt || job.updatedAt || job.createdAt || Date.now()
    additions.push({
      id: nextId,
      jobId: job.id,
      providerId: job.assignedProviderId,
      grossAmount: grossAmount ?? 0,
      payoutAmount,
      status: 'pending',
      recordedAt: ts,
    })
  }

  return {
    jobs: jobsChanged ? repairedJobs : safeJobs,
    earnings: additions.length > 0 ? [...dedupedEarnings, ...additions] : dedupedEarnings,
    repaired: jobsChanged || additions.length > 0 || dedupedEarnings.length !== safeEarnings.length,
  }
}

export function migrateLegacyV1ToV2(v1Raw) {
  const base = buildInitialPlatformState()
  const { data: legacy, recovered } = sanitizeState(v1Raw)
  // Preserve explicit non-default selections (1/2); avoid auto-assigning seeded default 0 (Indirapuram)
  const explicitArea = isPlainObject(v1Raw) && [1, 2].includes(v1Raw.area) ? legacy.area : null
  return {
    state: {
      ...base,
      area: explicitArea,
      locationSelected: explicitArea !== null,
      legacyRecords: legacy.records,
      legacyReviews: legacy.reviews,
    },
    recovered,
    migratedFromV1: true,
  }
}

export function sanitizeV2State(raw) {
  const base = buildInitialPlatformState()
  if (!isPlainObject(raw)) return { state: base, recovered: true }

  let recovered = false
  let area = null
  let locationSelected = false

  if (raw.locationSelected === true) {
    if ([0, 1, 2].includes(raw.area)) {
      area = raw.area
      locationSelected = true
    } else {
      recovered = true
    }
  } else if (raw.locationSelected === false || raw.area === null || raw.area === undefined) {
    area = null
    locationSelected = false
  } else if (raw.area === 1 || raw.area === 2) {
    // Legacy v2 state where the user explicitly changed away from seeded default 0
    area = raw.area
    locationSelected = true
  } else if (raw.area === 0) {
    // Previously auto-seeded default Indirapuram (no explicit selection flag): reset to unselected
    area = null
    locationSelected = false
  } else {
    recovered = true
  }

  const { data: legacySanitized, recovered: legacyRecovered } = sanitizeState({
    area: area ?? 0,
    records: Array.isArray(raw.legacyRecords) ? raw.legacyRecords : [],
    reviews: isPlainObject(raw.legacyReviews) ? raw.legacyReviews : {},
  })
  if (legacyRecovered) recovered = true

  const storedSeedVersion = Number(raw.demoSeedVersion) || 1
  const needsSeedBackfill = storedSeedVersion < DEMO_SEED_VERSION

  const pickList = (rawList, baseList) => {
    if (!Array.isArray(rawList)) return baseList
    return needsSeedBackfill ? mergeMissingDemoRecords(rawList, baseList) : rawList
  }

  const nextCustomers = pickList(raw.customers, base.customers)
  const nextCorporateClients = pickList(raw.corporateClients, base.corporateClients)
  const nextOemCompanies = pickList(raw.oemCompanies, base.oemCompanies)
  const nextServiceProviders = pickList(raw.serviceProviders, base.serviceProviders)
  const entityScope = {
    customers: nextCustomers,
    corporateClients: nextCorporateClients,
    oemCompanies: nextOemCompanies,
    serviceProviders: nextServiceProviders,
  }

  const rawSessionValidShape =
    isPlainObject(raw.session) &&
    ['customer', 'client', 'oem', 'provider', 'super_admin'].includes(raw.session.role) &&
    typeof raw.session.userId === 'string' &&
    typeof raw.session.name === 'string'

  const session = rawSessionValidShape
    ? isSessionIdValidForRole(raw.session, entityScope)
      ? raw.session
      : buildDemoSessionForRole(raw.session.role, entityScope)
    : null

  const nextJobsRaw = pickList(raw.jobs, base.jobs)
  const nextEarningsRaw = Array.isArray(raw.earnings) ? raw.earnings : base.earnings
  const { jobs: nextJobs, earnings: nextEarnings } = repairProviderEarningsData({
    jobs: nextJobsRaw,
    earnings: nextEarningsRaw,
    baseEarnings: base.earnings,
    providers: nextServiceProviders,
  })

  return {
    state: {
      ...base,
      demoSeedVersion: Math.max(storedSeedVersion, DEMO_SEED_VERSION),
      area,
      locationSelected,
      session,
      legacyRecords: legacySanitized.records,
      legacyReviews: legacySanitized.reviews,
      customers: nextCustomers,
      corporateClients: nextCorporateClients,
      oemCompanies: nextOemCompanies,
      jobs: nextJobs,
      warranties: pickList(raw.warranties, base.warranties),
      reviews: pickList(raw.reviews, base.reviews),
      complaints: pickList(raw.complaints, base.complaints),
      invoices: pickList(raw.invoices, base.invoices),
      earnings: nextEarnings,
      notifications: pickList(raw.notifications, base.notifications),
      savedAddresses: pickList(raw.savedAddresses, base.savedAddresses),
      clientSites: pickList(raw.clientSites, base.clientSites),
      clientCustomers: Array.isArray(raw.clientCustomers) ? raw.clientCustomers : base.clientCustomers,
      products: pickList(raw.products, base.products),
      registeredUnits: pickList(raw.registeredUnits, base.registeredUnits),
      partsUsage: pickList(raw.partsUsage, base.partsUsage),
      serviceProviders: nextServiceProviders,
      providerKyc: isPlainObject(raw.providerKyc)
        ? { ...base.providerKyc, ...raw.providerKyc }
        : base.providerKyc,
      providerSupport: pickList(raw.providerSupport, base.providerSupport),
      seenSubmissionKeys: Array.isArray(raw.seenSubmissionKeys) ? raw.seenSubmissionKeys : [],
      seenBatchKeys: Array.isArray(raw.seenBatchKeys) ? raw.seenBatchKeys : [],
      adminActivityLog: Array.isArray(raw.adminActivityLog) ? raw.adminActivityLog : [],
      serviceConfigOverrides: isPlainObject(raw.serviceConfigOverrides) ? raw.serviceConfigOverrides : {},
      adminRoleProfile: ['super_admin', 'ops_manager', 'support_exec', 'finance_manager'].includes(raw.adminRoleProfile)
        ? raw.adminRoleProfile
        : 'super_admin',
      counters: isPlainObject(raw.counters) ? { ...base.counters, ...raw.counters } : base.counters,
    },
    recovered,
  }
}

export function loadPlatformState(storage) {
  const fallback = buildInitialPlatformState()
  if (!storage) return { state: fallback, volatile: true, recovered: false, migratedFromV1: false }

  let v2Raw = null
  let v1Raw = null
  try {
    v2Raw = storage.getItem(PLATFORM_STORAGE_KEY)
    v1Raw = storage.getItem(LEGACY_STORAGE_KEY)
  } catch {
    return { state: fallback, volatile: true, recovered: false, migratedFromV1: false }
  }

  if (v2Raw !== null) {
    try {
      const parsed = JSON.parse(v2Raw)
      const { state, recovered } = sanitizeV2State(parsed)
      return { state, volatile: false, recovered, migratedFromV1: false }
    } catch {
      return { state: fallback, volatile: false, recovered: true, migratedFromV1: false }
    }
  }

  if (v1Raw !== null) {
    try {
      const parsed = JSON.parse(v1Raw)
      const { state, recovered, migratedFromV1 } = migrateLegacyV1ToV2(parsed)
      return { state, volatile: false, recovered, migratedFromV1 }
    } catch {
      return { state: fallback, volatile: false, recovered: true, migratedFromV1: false }
    }
  }

  return { state: fallback, volatile: false, recovered: false, migratedFromV1: false }
}
