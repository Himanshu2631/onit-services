// Safe localStorage migration between v1 (onit.concept.v1) and v2 (onit.platform.v2).
// Preserves all existing bookings, reviews, and selected area without throwing or losing data.

import { isPlainObject, sanitizeState } from '../data/catalog.js'
import { DEMO_SEED_VERSION } from '../data/mockData.js'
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

export function migrateLegacyV1ToV2(v1Raw) {
  const base = buildInitialPlatformState()
  const { data: legacy, recovered } = sanitizeState(v1Raw)
  return {
    state: {
      ...base,
      area: legacy.area,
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
  const area = [0, 1, 2].includes(raw.area) ? raw.area : ((recovered = true), 0)
  const { data: legacySanitized, recovered: legacyRecovered } = sanitizeState({
    area,
    records: Array.isArray(raw.legacyRecords) ? raw.legacyRecords : [],
    reviews: isPlainObject(raw.legacyReviews) ? raw.legacyReviews : {},
  })
  if (legacyRecovered) recovered = true

  const session =
    isPlainObject(raw.session) &&
    ['customer', 'client', 'oem', 'provider', 'super_admin'].includes(raw.session.role) &&
    typeof raw.session.userId === 'string' &&
    typeof raw.session.name === 'string'
      ? raw.session
      : null

  const storedSeedVersion = Number(raw.demoSeedVersion) || 1
  const needsSeedBackfill = storedSeedVersion < DEMO_SEED_VERSION

  const pickList = (rawList, baseList) => {
    if (!Array.isArray(rawList)) return baseList
    return needsSeedBackfill ? mergeMissingDemoRecords(rawList, baseList) : rawList
  }

  return {
    state: {
      ...base,
      demoSeedVersion: Math.max(storedSeedVersion, DEMO_SEED_VERSION),
      area,
      session,
      legacyRecords: legacySanitized.records,
      legacyReviews: legacySanitized.reviews,
      jobs: pickList(raw.jobs, base.jobs),
      warranties: pickList(raw.warranties, base.warranties),
      reviews: pickList(raw.reviews, base.reviews),
      complaints: pickList(raw.complaints, base.complaints),
      invoices: pickList(raw.invoices, base.invoices),
      earnings: pickList(raw.earnings, base.earnings),
      notifications: pickList(raw.notifications, base.notifications),
      savedAddresses: pickList(raw.savedAddresses, base.savedAddresses),
      clientSites: pickList(raw.clientSites, base.clientSites),
      clientCustomers: Array.isArray(raw.clientCustomers) ? raw.clientCustomers : base.clientCustomers,
      products: pickList(raw.products, base.products),
      registeredUnits: pickList(raw.registeredUnits, base.registeredUnits),
      partsUsage: pickList(raw.partsUsage, base.partsUsage),
      serviceProviders: pickList(raw.serviceProviders, base.serviceProviders),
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
