// Pure helpers for OEM & Manufacturer Parts & Materials management.
// Fixes the ₹890 vs ₹450 initial-state desync by strictly deriving compatible parts and unit costs.

import { getServiceById } from '../data/catalog.js'
import { formatInrExact, formatShortDate } from './corporateInvoices.js'

export { formatInrExact, formatShortDate }

export function formatPartRef(partId) {
  if (!partId) return '—'
  return String(partId).toUpperCase().replace(/^PART-/, 'PART-')
}

export function getCompatiblePartsForJob(parts = [], job) {
  const list = Array.isArray(parts) ? parts.filter(Boolean) : []
  if (!job) return []
  if (!job.productId) return list
  return list.filter((sp) => sp.productId === job.productId)
}

export function getCompatibleJobsForPart(jobs = [], part) {
  const list = (Array.isArray(jobs) ? jobs : []).filter((j) => j && j.status !== 'cancelled')
  if (!part) return list
  if (!part.productId) return list
  return list.filter((j) => !j.productId || j.productId === part.productId)
}

// Guarantees initial partId always matches the first compatible part for the chosen ticket.
// Regression fix for OemPartsView initializing partId/unitCost from parts[0] instead of compatibleParts[0].
export function resolveInitialPartSelection({ jobs = [], parts = [], prefillJobId = '', prefillPartId = '' } = {}) {
  const eligible = (Array.isArray(jobs) ? jobs : []).filter((j) => j && j.status !== 'cancelled')
  const partList = Array.isArray(parts) ? parts.filter(Boolean) : []

  if (prefillPartId) {
    const chosenPart = partList.find((p) => p.id === prefillPartId) || null
    const compatibleJobs = getCompatibleJobsForPart(eligible, chosenPart)
    const matchedJob =
      (prefillJobId ? compatibleJobs.find((j) => j.id === prefillJobId) : null) ||
      compatibleJobs[0] ||
      null
    return {
      jobId: matchedJob?.id || '',
      partId: chosenPart?.id || '',
      unitCost: chosenPart?.price ?? 0,
    }
  }

  const chosenJob =
    (prefillJobId ? eligible.find((j) => j.id === prefillJobId) : null) ||
    eligible[0] ||
    null
  const compatible = getCompatiblePartsForJob(partList, chosenJob)
  const firstPart = compatible[0] || null
  return {
    jobId: chosenJob?.id || '',
    partId: firstPart?.id || '',
    unitCost: firstPart?.price ?? 0,
  }
}

export function resolveEffectiveUnitCost({
  selectedPart = null,
  overrideEnabled = false,
  overrideValue = '',
} = {}) {
  const cataloguePrice = Number.isFinite(Number(selectedPart?.price))
    ? Math.max(0, Number(selectedPart.price))
    : 0
  if (!selectedPart) {
    return { cataloguePrice: 0, effectiveCost: 0, isOverridden: false, valid: false }
  }
  if (!overrideEnabled) {
    return { cataloguePrice, effectiveCost: cataloguePrice, isOverridden: false, valid: true }
  }
  const parsed = Number(overrideValue)
  if (overrideValue === '' || !Number.isFinite(parsed) || parsed < 0) {
    return {
      cataloguePrice,
      effectiveCost: NaN,
      isOverridden: true,
      valid: false,
    }
  }
  return {
    cataloguePrice,
    effectiveCost: parsed,
    isOverridden: Math.abs(parsed - cataloguePrice) > 0.001,
    valid: true,
  }
}

export function validatePartUsageDraft({
  job,
  part,
  quantity,
  overrideEnabled = false,
  overrideValue = '',
} = {}) {
  if (!job) return { valid: false, error: 'Select an eligible service ticket.' }
  if (job.status === 'cancelled') return { valid: false, error: 'Cannot record parts on a cancelled ticket.' }
  if (!part) return { valid: false, error: 'Select a compatible spare part.' }
  if (job.productId && part.productId && part.productId !== job.productId) {
    return { valid: false, error: 'Selected spare part is not compatible with this product model.' }
  }
  const qty = Number(quantity)
  if (!Number.isInteger(qty) || qty <= 0) {
    return { valid: false, error: 'Quantity must be a positive whole number.' }
  }
  const costInfo = resolveEffectiveUnitCost({
    selectedPart: part,
    overrideEnabled,
    overrideValue,
  })
  if (!costInfo.valid) {
    return { valid: false, error: 'Enter a valid unit cost of ₹0 or greater.' }
  }
  return {
    valid: true,
    error: '',
    quantity: qty,
    unitCost: costInfo.effectiveCost,
    totalCost: qty * costInfo.effectiveCost,
    cataloguePrice: costInfo.cataloguePrice,
    isOverridden: costInfo.isOverridden,
  }
}

export function enrichPartsUsage({
  partsUsage = [],
  jobs = [],
  products = [],
  invoices = [],
  parts = [],
  selectedCategory = 'all',
} = {}) {
  const jobMap = new Map((Array.isArray(jobs) ? jobs : []).map((j) => [j.id, j]))
  const prodMap = new Map((Array.isArray(products) ? products : []).map((p) => [p.id, p]))
  const partMap = new Map((Array.isArray(parts) ? parts : []).map((p) => [p.id, p]))
  const invByJob = new Map()
  for (const inv of Array.isArray(invoices) ? invoices : []) {
    if (inv?.jobId && inv.status !== 'void') invByJob.set(inv.jobId, inv)
  }

  return (Array.isArray(partsUsage) ? partsUsage : [])
    .filter(Boolean)
    .map((u) => {
      const job = jobMap.get(u.jobId) || null
      const product = u.productId ? prodMap.get(u.productId) || null : job?.productId ? prodMap.get(job.productId) || null : null
      const partMeta = partMap.get(u.partId) || null
      const serviceId = job?.serviceId || product?.serviceId || ''
      const categoryName = getServiceById(serviceId)?.name || serviceId || ''
      const invoice = invByJob.get(u.jobId) || null
      const qty = Math.max(0, Number(u.quantity) || 0)
      const recordedUnit = Math.max(0, Number(u.unitCost) || 0)
      const totalCost = Number.isFinite(Number(u.totalCost))
        ? Math.max(0, Number(u.totalCost))
        : qty * recordedUnit

      return {
        ...u,
        partRef: formatPartRef(u.partId),
        partName: u.partName || partMeta?.name || u.partId,
        catalogueSku: partMeta?.sku || '',
        cataloguePrice: partMeta?.price ?? null,
        productId: u.productId || product?.id || '',
        productName: product?.name || '',
        productSku: product?.sku || '',
        serviceId,
        categoryName,
        job,
        jobRef: job?.ref || '',
        serialNumber: job?.serialNumber || '',
        warrantyStatus: job?.warrantyStatus || '',
        invoice,
        quantity: qty,
        unitCost: recordedUnit,
        totalCost,
        searchHaystack: [
          u.partId,
          formatPartRef(u.partId),
          u.partName,
          partMeta?.sku,
          product?.sku,
          product?.name,
          job?.ref,
          categoryName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })
    .filter((entry) => {
      if (!selectedCategory || selectedCategory === 'all') return true
      return entry.serviceId === selectedCategory
    })
}

export function computePartsSummary(entries = []) {
  const list = Array.isArray(entries) ? entries : []
  const totalQuantity = list.reduce((s, u) => s + (Number(u.quantity) || 0), 0)
  const totalExpenditure = list.reduce((s, u) => s + (Number(u.totalCost) || 0), 0)
  const uniqueTickets = new Set(list.map((u) => u.jobId).filter(Boolean)).size
  const uniqueParts = new Set(list.map((u) => u.partId).filter(Boolean)).size

  return {
    recordCount: list.length,
    totalQuantity,
    totalExpenditure,
    uniqueTickets,
    uniqueParts,
  }
}

export function computeExpenditureBreakdown(entries = [], mode = 'category') {
  const list = Array.isArray(entries) ? entries : []
  const total = list.reduce((s, u) => s + (Number(u.totalCost) || 0), 0)
  const palette = ['#00766C', '#4387C7', '#E6A23C', '#8B75CE', '#64748B']
  const groups = new Map()

  for (const entry of list) {
    const key = mode === 'model' ? (entry.productId || 'unassigned') : (entry.serviceId || 'other')
    const label =
      mode === 'model'
        ? entry.productSku || entry.productName || 'Unassigned model'
        : entry.categoryName || 'Other'
    const sublabel = mode === 'model' ? entry.productName || '' : ''
    const prev = groups.get(key) || { key, label, sublabel, amount: 0, quantity: 0 }
    prev.amount += Number(entry.totalCost) || 0
    prev.quantity += Number(entry.quantity) || 0
    groups.set(key, prev)
  }

  const rows = [...groups.values()]
    .sort((a, b) => b.amount - a.amount)
    .map((row, idx) => ({
      ...row,
      pct: total > 0 ? Number(((row.amount / total) * 100).toFixed(1)) : 0,
      color: palette[idx % palette.length],
    }))

  return { total, rows }
}

export function filterAndSortUsageEntries(
  entries = [],
  {
    search = '',
    modelFilter = 'all',
    sortBy = 'newest',
  } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  const filtered = (Array.isArray(entries) ? entries : []).filter((entry) => {
    if (modelFilter !== 'all' && entry.productId !== modelFilter) return false
    if (q && !entry.searchHaystack.includes(q)) return false
    return true
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'highest_cost') return b.totalCost - a.totalCost
    if (sortBy === 'lowest_cost') return a.totalCost - b.totalCost
    if (sortBy === 'highest_qty') return b.quantity - a.quantity
    if (sortBy === 'name') return a.partName.localeCompare(b.partName)
    return (b.usedAt || 0) - (a.usedAt || 0)
  })
}

export function enrichPartsCatalogue({
  parts = [],
  products = [],
  selectedCategory = 'all',
} = {}) {
  const prodMap = new Map((Array.isArray(products) ? products : []).map((p) => [p.id, p]))
  return (Array.isArray(parts) ? parts : [])
    .filter(Boolean)
    .map((part) => {
      const product = part.productId ? prodMap.get(part.productId) || null : null
      const serviceId = product?.serviceId || ''
      const categoryName = getServiceById(serviceId)?.name || serviceId || ''
      return {
        ...part,
        partRef: formatPartRef(part.id),
        product,
        productSku: product?.sku || '',
        productName: product?.name || '',
        serviceId,
        categoryName,
        searchHaystack: [part.id, formatPartRef(part.id), part.name, part.sku, product?.sku, product?.name, categoryName]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })
    .filter((entry) => {
      if (!selectedCategory || selectedCategory === 'all') return true
      return entry.serviceId === selectedCategory
    })
}
