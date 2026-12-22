// Pure helpers for the redesigned Corporate Service Coverage page.
// Derives every count, suggestion, and eligibility state strictly from live coverage & provider state.
// Never invents coordinates, professional availability, or coverage records.

import { searchPublicTechnicians } from './dispatch.js'
import { COVERAGE_COORDINATES } from '../data/coverageCoordinates.js'

export function isValidPin(input) {
  return /^\d{6}$/.test(String(input || '').trim())
}

export function getCoverageSuggestions(pincodeCoverage = [], query = '') {
  const q = String(query || '').trim().toLowerCase()
  const list = Array.isArray(pincodeCoverage) ? pincodeCoverage : []
  if (!q) return list
  return list.filter(
    (entry) =>
      entry &&
      (String(entry.pincode || '').includes(q) ||
        String(entry.areaName || '').toLowerCase().includes(q) ||
        String(entry.city || '').toLowerCase().includes(q)),
  )
}

export function getEligibleProvidersForArea(providers = [], pincode, serviceId = null) {
  if (!pincode) return []
  return searchPublicTechnicians(providers, {
    pincode,
    availability: 'available',
    ...(serviceId ? { serviceId } : {}),
  })
}

export function resolveCoverageLookup({
  query = '',
  serviceId = 'all',
  pincodeCoverage = [],
  providers = [],
  serviceCatalog = [],
} = {}) {
  const trimmed = String(query || '').trim()
  if (!trimmed) {
    return { status: 'empty', entry: null, message: '', error: '' }
  }

  const list = Array.isArray(pincodeCoverage) ? pincodeCoverage : []
  const isDigitsOnly = /^\d+$/.test(trimmed)

  if (isDigitsOnly && !isValidPin(trimmed)) {
    return {
      status: 'invalid_pin',
      entry: null,
      message: '',
      error: 'Enter a valid 6-digit PIN code.',
    }
  }

  const exactPin = isValidPin(trimmed)
    ? list.find((e) => e.pincode === trimmed)
    : null

  const matched =
    exactPin ||
    list.find(
      (e) =>
        String(e.areaName || '').toLowerCase() === trimmed.toLowerCase() ||
        String(e.areaName || '').toLowerCase().includes(trimmed.toLowerCase()) ||
        String(e.city || '').toLowerCase() === trimmed.toLowerCase(),
    )

  if (!matched) {
    return {
      status: 'unsupported',
      entry: null,
      pincode: isValidPin(trimmed) ? trimmed : '',
      message: 'Service coverage is not currently available for this PIN.',
      error: '',
    }
  }

  if (!matched.active) {
    return {
      status: 'pending',
      entry: matched,
      pincode: matched.pincode,
      message: 'Service coverage is currently pending in this area.',
      error: '',
    }
  }

  const serviceBreakdown = buildServiceAvailabilityForArea({
    entry: matched,
    providers,
    serviceCatalog,
    selectedServiceId: serviceId,
  })

  if (serviceId && serviceId !== 'all') {
    const selectedSvc = serviceBreakdown.find((s) => s.serviceId === serviceId)
    if (!selectedSvc || !selectedSvc.mapped) {
      return {
        status: 'service_unavailable',
        entry: matched,
        pincode: matched.pincode,
        serviceBreakdown,
        message: 'This service is currently unavailable in the selected area.',
        error: '',
      }
    }
  }

  const uniquePros = getEligibleProvidersForArea(providers, matched.pincode)
  return {
    status: 'active',
    entry: matched,
    pincode: matched.pincode,
    eligibleCount: uniquePros.length,
    mappedCount: (matched.serviceIds || []).length,
    serviceBreakdown,
    message: '',
    error: '',
  }
}

export function buildServiceAvailabilityForArea({
  entry,
  providers = [],
  serviceCatalog = [],
  selectedServiceId = 'all',
} = {}) {
  if (!entry) return []
  const mappedSet = new Set(Array.isArray(entry.serviceIds) ? entry.serviceIds : [])
  const rows = (Array.isArray(serviceCatalog) ? serviceCatalog : []).map((svc) => {
    const mapped = mappedSet.has(svc.id)
    const eligibleCount =
      entry.active && mapped
        ? getEligibleProvidersForArea(providers, entry.pincode, svc.id).length
        : 0
    return {
      serviceId: svc.id,
      name: svc.name,
      mapped,
      eligibleCount,
      available: Boolean(entry.active && mapped && eligibleCount > 0),
    }
  })

  const filtered = rows.filter((r) => r.mapped || r.serviceId === selectedServiceId)
  // Prioritise selected service first when chosen
  return filtered.sort((a, b) => {
    if (selectedServiceId && selectedServiceId !== 'all') {
      if (a.serviceId === selectedServiceId) return -1
      if (b.serviceId === selectedServiceId) return 1
    }
    if (a.available !== b.available) return a.available ? -1 : 1
    if (b.eligibleCount !== a.eligibleCount) return b.eligibleCount - a.eligibleCount
    return a.name.localeCompare(b.name)
  })
}

export function buildCoverageDirectoryRows({
  pincodeCoverage = [],
  providers = [],
  statusTab = 'all',
  cityFilter = 'all',
} = {}) {
  return (Array.isArray(pincodeCoverage) ? pincodeCoverage : [])
    .filter((entry) => {
      if (!entry) return false
      if (statusTab === 'active' && !entry.active) return false
      if (statusTab === 'pending' && entry.active) return false
      if (cityFilter !== 'all' && entry.city !== cityFilter) return false
      return true
    })
    .map((entry) => ({
      pincode: entry.pincode,
      areaName: entry.areaName,
      city: entry.city,
      active: Boolean(entry.active),
      eligibleCount: entry.active
        ? getEligibleProvidersForArea(providers, entry.pincode).length
        : null,
      mappedCount: Array.isArray(entry.serviceIds) ? entry.serviceIds.length : 0,
    }))
}

export function getCoverageCities(pincodeCoverage = []) {
  const set = new Set()
  for (const e of Array.isArray(pincodeCoverage) ? pincodeCoverage : []) {
    if (e?.city) set.add(e.city)
  }
  return [...set].sort((a, b) => a.localeCompare(b))
}

export function getCoverageTabCounts(pincodeCoverage = []) {
  const list = Array.isArray(pincodeCoverage) ? pincodeCoverage : []
  const active = list.filter((e) => e?.active).length
  return {
    all: list.length,
    active,
    pending: list.length - active,
  }
}

export function groupCoverageByCity(pincodeCoverage = []) {
  const map = new Map()
  for (const entry of Array.isArray(pincodeCoverage) ? pincodeCoverage : []) {
    if (!entry) continue
    const city = entry.city || 'Other'
    if (!map.has(city)) map.set(city, [])
    map.get(city).push(entry)
  }
  return [...map.entries()].map(([city, entries]) => ({ city, entries }))
}

export function resolveInitialCoveragePin({ selectedSiteId = 'all', sites = [], pincodeCoverage = [] } = {}) {
  const activeSites = (Array.isArray(sites) ? sites : []).filter((s) => s && !s.archived)
  if (selectedSiteId && selectedSiteId !== 'all') {
    const match = activeSites.find((s) => s.id === selectedSiteId)
    if (match?.pincode) return match.pincode
  }
  const defaultSite = activeSites.find((s) => s.isDefault) || activeSites[0]
  if (defaultSite?.pincode) return defaultSite.pincode
  const firstActive = (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).find((e) => e?.active)
  return firstActive?.pincode || ''
}

export function hasGeographicCoordinates(pincodeCoverage = []) {
  return (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).some(
    (e) =>
      typeof e?.lat === 'number' &&
      Number.isFinite(e.lat) &&
      typeof e?.lng === 'number' &&
      Number.isFinite(e.lng),
  )
}

export function enrichCoverageLocations({
  pincodeCoverage = [],
  providers = [],
  serviceCatalog = [],
  coordinatesByPin = COVERAGE_COORDINATES,
} = {}) {
  return (Array.isArray(pincodeCoverage) ? pincodeCoverage : [])
    .filter(Boolean)
    .map((entry) => {
      const coords =
        typeof entry.lat === 'number' &&
        Number.isFinite(entry.lat) &&
        typeof entry.lng === 'number' &&
        Number.isFinite(entry.lng)
          ? { lat: entry.lat, lng: entry.lng, state: entry.state || '' }
          : coordinatesByPin?.[entry.pincode] || null

      const serviceBreakdown = entry.active
        ? buildServiceAvailabilityForArea({
            entry,
            providers,
            serviceCatalog,
            selectedServiceId: 'all',
          })
        : []

      // Deduplicated count of unique eligible available professionals across mapped services
      const uniquePros = entry.active
        ? getEligibleProvidersForArea(providers, entry.pincode)
        : []

      return {
        ...entry,
        active: Boolean(entry.active),
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        state: coords?.state || (entry.city === 'New Delhi' ? 'New Delhi' : 'Uttar Pradesh'),
        hasCoordinates: Boolean(
          typeof coords?.lat === 'number' &&
            Number.isFinite(coords.lat) &&
            typeof coords?.lng === 'number' &&
            Number.isFinite(coords.lng),
        ),
        eligibleCount: entry.active ? uniquePros.length : null,
        mappedCount: Array.isArray(entry.serviceIds) ? entry.serviceIds.length : 0,
        serviceBreakdown,
      }
    })
}

export function filterCoverageLocations({
  locations = [],
  statusFilter = 'all',
  serviceId = 'all',
  query = '',
} = {}) {
  const q = String(query || '').trim().toLowerCase()
  return (Array.isArray(locations) ? locations : []).filter((loc) => {
    if (!loc) return false
    if (statusFilter === 'active' && !loc.active) return false
    if (statusFilter === 'pending' && loc.active) return false
    if (serviceId && serviceId !== 'all') {
      if (!loc.active) return false
      if (!Array.isArray(loc.serviceIds) || !loc.serviceIds.includes(serviceId)) return false
    }
    if (q) {
      const hay = `${loc.pincode || ''} ${loc.areaName || ''} ${loc.city || ''} ${loc.state || ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}
