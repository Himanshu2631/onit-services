// Pure helpers for OEM & Manufacturer Service Coverage & Technician Eligibility.
// Reuses PIN validation, suggestion lookup, and public-safe eligibility helpers from Corporate Coverage / dispatch.
// Never invents geographic coordinates, model-specific certifications, or technician contact details.

import { getServiceById } from '../data/catalog.js'
import { COVERAGE_COORDINATES } from '../data/coverageCoordinates.js'
import {
  getCoverageCities,
  getCoverageSuggestions,
  getCoverageTabCounts,
  groupCoverageByCity,
  hasGeographicCoordinates,
  isValidPin,
} from './corporateCoverage.js'
import { searchPublicTechnicians } from './dispatch.js'
import { VALID_OEM_SERVICE_TYPES } from './oemAnalytics.js'
import { getPersonInitials } from './clientProfile.js'

export {
  getCoverageCities,
  getCoverageSuggestions,
  getCoverageTabCounts,
  groupCoverageByCity,
  hasGeographicCoordinates,
  isValidPin,
  getPersonInitials,
}

export function getOemCoverageModels(products = [], selectedCategory = 'all') {
  const list = Array.isArray(products) ? products.filter((p) => p && !p.archived) : []
  if (!selectedCategory || selectedCategory === 'all') return list
  return list.filter((p) => p.serviceId === selectedCategory)
}

export function getOemSupportedServiceTypes(products = [], modelId = 'all') {
  const active = (Array.isArray(products) ? products : []).filter((p) => p && !p.archived)
  if (modelId && modelId !== 'all') {
    const prod = active.find((p) => p.id === modelId)
    if (prod?.supportedServiceTypes?.length) return prod.supportedServiceTypes
  }
  const set = new Set()
  for (const prod of active) {
    for (const st of prod.supportedServiceTypes || []) set.add(st)
  }
  return set.size > 0 ? [...set] : [...VALID_OEM_SERVICE_TYPES]
}

// Public-safe eligible technicians scoped to OEM categories (unique by provider ID).
export function getEligibleOemTechnicians({
  providers = [],
  pincode,
  categoryIds = [],
} = {}) {
  if (!pincode) return []
  const catSet = new Set(Array.isArray(categoryIds) ? categoryIds : [])
  const inArea = searchPublicTechnicians(providers, {
    pincode,
    availability: 'available',
  })
  return inArea
    .filter((pro) => (catSet.size === 0 ? true : pro.skills.some((s) => catSet.has(s))))
    .map((pro) => ({
      ...pro,
      initials: getPersonInitials(pro.name),
      matchedSkills: pro.skills.filter((s) => catSet.size === 0 || catSet.has(s)),
    }))
}

export function resolveOemCoverageLookup({
  query = '',
  oemCategories = [],
  selectedCategory = 'all',
  modelId = 'all',
  serviceType = 'all',
  products = [],
  pincodeCoverage = [],
  providers = [],
} = {}) {
  const trimmed = String(query || '').trim()
  if (!trimmed) {
    return { status: 'empty', entry: null, message: '', error: '' }
  }

  const isDigitsOnly = /^\d+$/.test(trimmed)
  if (isDigitsOnly && !isValidPin(trimmed)) {
    return {
      status: 'invalid_pin',
      entry: null,
      message: '',
      error: 'Enter a valid 6-digit PIN code.',
    }
  }

  const list = Array.isArray(pincodeCoverage) ? pincodeCoverage : []
  const exactPin = isValidPin(trimmed) ? list.find((e) => e.pincode === trimmed) : null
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
      status: 'unsupported_pin',
      entry: null,
      pincode: isValidPin(trimmed) ? trimmed : '',
      message: 'Service coverage is unavailable for this PIN code.',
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

  const activeProducts = (Array.isArray(products) ? products : []).filter((p) => p && !p.archived)
  const selectedModel = modelId && modelId !== 'all'
    ? activeProducts.find((p) => p.id === modelId) || null
    : null

  const scopeCategories = selectedModel
    ? [selectedModel.serviceId]
    : selectedCategory && selectedCategory !== 'all'
      ? [selectedCategory]
      : Array.isArray(oemCategories)
        ? oemCategories
        : []

  const mappedSet = new Set(Array.isArray(matched.serviceIds) ? matched.serviceIds : [])
  const categoryBreakdown = (Array.isArray(oemCategories) ? oemCategories : []).map((serviceId) => {
    const mapped = mappedSet.has(serviceId)
    const eligiblePros =
      mapped
        ? getEligibleOemTechnicians({
            providers,
            pincode: matched.pincode,
            categoryIds: [serviceId],
          })
        : []
    const catModels = activeProducts.filter((p) => p.serviceId === serviceId)
    const supportedTypes = [
      ...new Set(catModels.flatMap((p) => p.supportedServiceTypes || VALID_OEM_SERVICE_TYPES)),
    ]
    return {
      serviceId,
      name: getServiceById(serviceId)?.name || serviceId,
      mapped,
      eligibleCount: eligiblePros.length,
      eligiblePros,
      models: catModels,
      supportedTypes,
      isFocused: scopeCategories.includes(serviceId),
    }
  })

  // Prioritize focused category / selected model category first
  categoryBreakdown.sort((a, b) => {
    if (a.isFocused !== b.isFocused) return a.isFocused ? -1 : 1
    if (a.mapped !== b.mapped) return a.mapped ? -1 : 1
    return b.eligibleCount - a.eligibleCount
  })

  const uniqueEligiblePros = getEligibleOemTechnicians({
    providers,
    pincode: matched.pincode,
    categoryIds: scopeCategories,
  })

  const supportedScopeCats = scopeCategories.filter((cid) => mappedSet.has(cid))

  // Check if selected product / category is unsupported in this active area
  if (scopeCategories.length > 0 && supportedScopeCats.length === 0) {
    return {
      status: 'product_unsupported',
      entry: matched,
      pincode: matched.pincode,
      selectedModel,
      scopeCategories,
      uniqueEligiblePros: [],
      uniqueEligibleCount: 0,
      supportedCategoryCount: categoryBreakdown.filter((c) => c.mapped).length,
      categoryBreakdown,
      message:
        'Service coverage exists in this area, but the selected product is currently unsupported.',
      error: '',
    }
  }

  // Check service type compatibility when a specific model is selected
  if (
    selectedModel &&
    serviceType &&
    serviceType !== 'all' &&
    Array.isArray(selectedModel.supportedServiceTypes) &&
    !selectedModel.supportedServiceTypes.includes(serviceType)
  ) {
    return {
      status: 'product_unsupported',
      entry: matched,
      pincode: matched.pincode,
      selectedModel,
      scopeCategories,
      uniqueEligiblePros: [],
      uniqueEligibleCount: 0,
      supportedCategoryCount: categoryBreakdown.filter((c) => c.mapped).length,
      categoryBreakdown,
      message: `${serviceType} is not supported for ${selectedModel.sku || selectedModel.name}.`,
      error: '',
    }
  }

  if (uniqueEligiblePros.length === 0) {
    return {
      status: 'no_technicians',
      entry: matched,
      pincode: matched.pincode,
      selectedModel,
      scopeCategories,
      uniqueEligiblePros: [],
      uniqueEligibleCount: 0,
      supportedCategoryCount: categoryBreakdown.filter((c) => c.mapped).length,
      categoryBreakdown,
      message: 'No eligible technicians were found for this selection.',
      error: '',
    }
  }

  return {
    status: 'active',
    entry: matched,
    pincode: matched.pincode,
    selectedModel,
    scopeCategories,
    uniqueEligiblePros,
    uniqueEligibleCount: uniqueEligiblePros.length,
    supportedCategoryCount: categoryBreakdown.filter((c) => c.mapped).length,
    categoryBreakdown,
    message: '',
    error: '',
  }
}

export function buildOemCoverageMatrix({
  pincodeCoverage = [],
  oemCategories = [],
  providers = [],
  statusTab = 'all',
  cityFilter = 'all',
} = {}) {
  const columns = (Array.isArray(oemCategories) ? oemCategories : []).map((serviceId) => ({
    serviceId,
    name: getServiceById(serviceId)?.name || serviceId,
  }))

  const rows = (Array.isArray(pincodeCoverage) ? pincodeCoverage : [])
    .filter((entry) => {
      if (!entry) return false
      if (statusTab === 'active' && !entry.active) return false
      if (statusTab === 'pending' && entry.active) return false
      if (cityFilter !== 'all' && entry.city !== cityFilter) return false
      return true
    })
    .map((entry) => {
      const mappedSet = new Set(Array.isArray(entry.serviceIds) ? entry.serviceIds : [])
      const uniquePros = entry.active
        ? getEligibleOemTechnicians({
            providers,
            pincode: entry.pincode,
            categoryIds: oemCategories,
          })
        : []

      const categoryCells = columns.map((col) => {
        if (!entry.active) {
          return { serviceId: col.serviceId, name: col.name, status: 'pending', eligibleCount: 0 }
        }
        const mapped = mappedSet.has(col.serviceId)
        const count = mapped
          ? getEligibleOemTechnicians({
              providers,
              pincode: entry.pincode,
              categoryIds: [col.serviceId],
            }).length
          : 0
        return {
          serviceId: col.serviceId,
          name: col.name,
          status: mapped ? 'supported' : 'unsupported',
          eligibleCount: count,
        }
      })

      return {
        pincode: entry.pincode,
        areaName: entry.areaName,
        city: entry.city,
        active: Boolean(entry.active),
        uniqueEligibleCount: entry.active ? uniquePros.length : null,
        categoryCells,
      }
    })

  return { columns, rows }
}

export function enrichOemCoverageLocations({
  pincodeCoverage = [],
  oemCategories = [],
  products = [],
  providers = [],
  selectedCategory = 'all',
  modelId = 'all',
  serviceType = 'all',
  coordinatesByPin = COVERAGE_COORDINATES,
} = {}) {
  const safeCats = Array.isArray(oemCategories) ? oemCategories : []
  const activeProducts = (Array.isArray(products) ? products : []).filter((p) => p && !p.archived)

  return (Array.isArray(pincodeCoverage) ? pincodeCoverage : [])
    .filter(Boolean)
    .map((entry) => {
      const coords = coordinatesByPin?.[entry.pincode] || null
      const lookup = resolveOemCoverageLookup({
        query: entry.pincode,
        oemCategories: safeCats,
        selectedCategory,
        modelId,
        serviceType,
        products: activeProducts,
        pincodeCoverage,
        providers,
      })

      const mappedSet = new Set(Array.isArray(entry.serviceIds) ? entry.serviceIds : [])
      const supportedCategories = entry.active
        ? safeCats.filter((cid) => mappedSet.has(cid))
        : []

      const uniqueAllOemPros = entry.active
        ? getEligibleOemTechnicians({
            providers,
            pincode: entry.pincode,
            categoryIds: safeCats,
          })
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
        eligibleCount: entry.active ? lookup.uniqueEligibleCount ?? uniqueAllOemPros.length : null,
        uniqueAllOemCount: entry.active ? uniqueAllOemPros.length : null,
        supportedCategoryCount: entry.active ? supportedCategories.length : 0,
        supportedCategories,
        lookup,
      }
    })
}
