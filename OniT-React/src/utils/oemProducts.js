// Pure helpers for the redesigned OEM & Manufacturer Product Catalogue page.
// Reuses existing catalog, warranty, TAT, and spare-parts compatibility rules.
// Never invents product specs, serial numbers, failure rates, or unsupported warehouse stock.

import { getServiceById } from '../data/catalog.js'
import { classifyOemWarranty, computeTicketTat, formatDurationHm } from './oemAnalytics.js'
import { formatWarrantyDate } from './oemWarranty.js'
import { formatInrExact } from './oemParts.js'

export { formatInrExact, formatWarrantyDate }

export const WARRANTY_SHORTCUTS = Object.freeze([6, 12, 24])

export function getProductCategoryName(serviceId) {
  return getServiceById(serviceId)?.name || serviceId || 'Product'
}

export function validateProductDraft(
  { name = '', sku = '', serviceId = '', warrantyMonths = 12 } = {},
  { existingProducts = [], editingId = '', allowedCategories = [] } = {},
) {
  const cleanName = String(name || '').trim()
  const cleanSku = String(sku || '').trim().toUpperCase()
  const months = Number(warrantyMonths)
  const errors = {}

  if (cleanName.length < 2) {
    errors.name = 'Enter a product name (at least 2 characters).'
  }
  if (cleanSku.length < 2) {
    errors.sku = 'Enter a valid model or SKU identifier.'
  } else {
    const duplicate = (Array.isArray(existingProducts) ? existingProducts : []).some(
      (p) => p && p.id !== editingId && String(p.sku || '').trim().toUpperCase() === cleanSku,
    )
    if (duplicate) {
      errors.sku = `Model / SKU "${cleanSku}" is already registered.`
    }
  }
  if (!editingId && allowedCategories.length > 0 && !allowedCategories.includes(serviceId)) {
    errors.serviceId = 'Select a category assigned to your manufacturer account.'
  }
  if (!Number.isFinite(months) || months < 0 || !Number.isInteger(months)) {
    errors.warrantyMonths = 'Enter a whole number of months (0 or greater).'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      name: cleanName,
      sku: cleanSku,
      serviceId,
      warrantyMonths: Number.isFinite(months) ? Math.max(0, Math.round(months)) : 0,
    },
  }
}

export function enrichOemProducts({
  products = [],
  units = [],
  jobs = [],
  parts = [],
  selectedCategory = 'all',
  now = Date.now(),
} = {}) {
  const unitList = Array.isArray(units) ? units : []
  const jobList = Array.isArray(jobs) ? jobs : []
  const partList = Array.isArray(parts) ? parts : []

  return (Array.isArray(products) ? products : [])
    .filter((p) => p && (selectedCategory === 'all' || !selectedCategory || p.serviceId === selectedCategory))
    .map((product) => {
      const productUnits = unitList.filter((u) => u && u.productId === product.id)
      const productJobs = jobList
        .filter((j) => j && j.productId === product.id)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      const openTickets = productJobs.filter(
        (j) => !['completed', 'cancelled'].includes(j.status),
      ).length
      const completedTickets = productJobs.filter((j) => j.status === 'completed').length
      const compatibleParts = partList.filter((sp) => sp && sp.productId === product.id)
      const categoryName = getProductCategoryName(product.serviceId)

      const enrichedJobs = productJobs.map((j) => {
        const tat = computeTicketTat(j, now)
        const wKey = classifyOemWarranty(j)
        return {
          ...j,
          warrantyKey: wKey,
          warrantyLabel:
            wKey === 'in_warranty'
              ? 'In warranty'
              : wKey === 'out_of_warranty'
                ? 'Expired / Non-warranty'
                : 'Pending verification',
          tatLabel:
            tat.state === 'overdue'
              ? `${formatDurationHm(tat.overdueHours)} overdue`
              : tat.state === 'at_risk' || tat.state === 'on_track'
                ? `${formatDurationHm(tat.remainingHours)} left`
                : tat.label,
        }
      })

      const enrichedUnits = productUnits.map((u) => ({
        ...u,
        ticketCount: productJobs.filter((j) => j.serialNumber && j.serialNumber === u.serialNumber)
          .length,
        purchaseDateText: u.purchaseDate ? formatWarrantyDate(u.purchaseDate) : 'Not recorded',
      }))

      return {
        ...product,
        categoryName,
        unitCount: productUnits.length,
        openTickets,
        completedTickets,
        totalTickets: productJobs.length,
        warrantyText:
          Number(product.warrantyMonths) > 0
            ? `${product.warrantyMonths}-month warranty`
            : 'No warranty policy',
        warrantyShort:
          Number(product.warrantyMonths) > 0 ? `${product.warrantyMonths} months` : '—',
        units: enrichedUnits,
        jobs: enrichedJobs,
        compatibleParts,
        searchHaystack: [
          product.name,
          product.sku,
          categoryName,
          ...productUnits.map((u) => u.serialNumber),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })
}

export function computePortfolioSummary(enrichedProducts = []) {
  const list = Array.isArray(enrichedProducts) ? enrichedProducts : []
  return {
    productModels: list.length,
    registeredUnits: list.reduce((s, p) => s + p.unitCount, 0),
    openTickets: list.reduce((s, p) => s + p.openTickets, 0),
    completedTickets: list.reduce((s, p) => s + p.completedTickets, 0),
  }
}

export function filterAndSortOemProducts(
  enrichedProducts = [],
  {
    search = '',
    statusFilter = 'active',
    sortBy = 'name_asc',
  } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  const filtered = (Array.isArray(enrichedProducts) ? enrichedProducts : []).filter((p) => {
    if (statusFilter === 'active' && p.archived) return false
    if (statusFilter === 'archived' && !p.archived) return false
    if (q && !p.searchHaystack.includes(q)) return false
    return true
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'name_desc') return b.name.localeCompare(a.name)
    if (sortBy === 'units') return b.unitCount - a.unitCount || a.name.localeCompare(b.name)
    if (sortBy === 'open_tickets') return b.openTickets - a.openTickets || a.name.localeCompare(b.name)
    if (sortBy === 'warranty') return (Number(b.warrantyMonths) || 0) - (Number(a.warrantyMonths) || 0)
    return a.name.localeCompare(b.name)
  })
}
