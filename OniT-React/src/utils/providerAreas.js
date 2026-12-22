// Pure helpers for the redesigned Partner Dashboard Service Areas page.
// Reuses existing pincodeCoverage data, verified public locality coordinates, and minimum-1-area rule.

import { getCoverageCoordinates } from '../data/coverageCoordinates.js'

export function hasAreaCoordinates(pincodeCoverage = []) {
  return (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).some(
    (entry) => Number.isFinite(entry?.lat) && Number.isFinite(entry?.lng),
  )
}

export function enrichProviderAreas({ pincodeCoverage = [], provider } = {}) {
  const selectedSet = new Set(Array.isArray(provider?.pincodes) ? provider.pincodes : [])
  return (Array.isArray(pincodeCoverage) ? pincodeCoverage : [])
    .filter(Boolean)
    .map((entry) => {
      const isActivePlatform = Boolean(entry.active)
      const isSelected = isActivePlatform && selectedSet.has(entry.pincode)
      const status = isSelected
        ? 'selected'
        : isActivePlatform
          ? 'available'
          : 'planned'

      const coords = getCoverageCoordinates(entry.pincode)
      return {
        ...entry,
        isActivePlatform,
        isSelected,
        status,
        hasCoordinates: Boolean(coords),
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        searchHaystack: [entry.areaName, entry.city, entry.pincode]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })
    .sort((a, b) => {
      const rank = (s) => (s === 'selected' ? 0 : s === 'available' ? 1 : 2)
      const rDiff = rank(a.status) - rank(b.status)
      if (rDiff !== 0) return rDiff
      return String(a.areaName || '').localeCompare(String(b.areaName || ''))
    })
}

export function computeAreasSummary(enrichedAreas = []) {
  const list = Array.isArray(enrichedAreas) ? enrichedAreas : []
  const selected = list.filter((a) => a.isSelected)
  const available = list.filter((a) => a.status === 'available')
  const planned = list.filter((a) => a.status === 'planned')
  const activePlatform = list.filter((a) => a.isActivePlatform)
  const cities = new Set(selected.map((a) => a.city).filter(Boolean))

  return {
    selectedCount: selected.length,
    citiesCount: cities.size,
    availableCount: available.length,
    plannedCount: planned.length,
    activePlatformCount: activePlatform.length,
    totalCount: list.length,
    allActiveCovered: activePlatform.length > 0 && available.length === 0,
  }
}

export function filterProviderAreas(
  enrichedAreas = [],
  { tab = 'all', search = '' } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  return (Array.isArray(enrichedAreas) ? enrichedAreas : []).filter((a) => {
    if (tab === 'mine' && !a.isSelected) return false
    if (tab === 'available' && a.status !== 'available') return false
    if (tab === 'planned' && a.status !== 'planned') return false
    if (q && !a.searchHaystack.includes(q)) return false
    return true
  })
}

export function groupAreasByCity(enrichedAreas = []) {
  const map = new Map()
  for (const entry of Array.isArray(enrichedAreas) ? enrichedAreas : []) {
    const city = entry?.city || 'Other'
    if (!map.has(city)) map.set(city, [])
    map.get(city).push(entry)
  }
  return [...map.entries()].map(([city, entries]) => ({ city, entries }))
}

export function mergeSelectedPins(currentPins = [], addedPins = [], pincodeCoverage = []) {
  const activeSet = new Set(
    (Array.isArray(pincodeCoverage) ? pincodeCoverage : [])
      .filter((e) => e?.active)
      .map((e) => e.pincode),
  )
  return [
    ...new Set([
      ...(Array.isArray(currentPins) ? currentPins : []),
      ...(Array.isArray(addedPins) ? addedPins : []),
    ]),
  ].filter((pin) => activeSet.has(pin))
}
