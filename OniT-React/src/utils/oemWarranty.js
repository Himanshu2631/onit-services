// Pure helpers for OEM & Manufacturer Warranty Management.
// Reuses canonical assessProductWarranty and classifyOemWarranty from oemAnalytics.js.
// Preserves legacy metadata classifications and never fabricates purchase or expiry dates.

import { getServiceById } from '../data/catalog.js'
import { formatShortDate, parseDateRangeBounds } from './corporateInvoices.js'
import { toLocalIsoDate } from './corporateReports.js'
import {
  assessProductWarranty,
  classifyOemWarranty,
  WARRANTY_CATEGORIES,
  WARRANTY_LABELS,
} from './oemAnalytics.js'

export {
  assessProductWarranty,
  classifyOemWarranty,
  WARRANTY_CATEGORIES,
  WARRANTY_LABELS,
  toLocalIsoDate,
}

export function formatWarrantyDate(input) {
  if (!input && input !== 0) return 'Not recorded'
  const ms = typeof input === 'number' ? input : Date.parse(input)
  if (!Number.isFinite(ms)) return 'Not recorded'
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatRemainingWarranty(expiresAt, requestMs) {
  if (!Number.isFinite(expiresAt) || !Number.isFinite(requestMs)) return ''
  const diffMs = expiresAt - requestMs
  if (diffMs < 0) return ''
  const days = Math.floor(diffMs / 86400000)
  if (days >= 60) {
    const months = Math.floor(days / 30.44)
    return `${months} ${months === 1 ? 'month' : 'months'} remaining`
  }
  if (days === 0) return 'Expires today'
  return `${days} ${days === 1 ? 'day' : 'days'} remaining`
}

// Standalone read-only warranty check (never mutates jobs, products, or localStorage).
export function runStandaloneWarrantyCheck({
  product,
  purchaseDate = '',
  requestDate = '',
} = {}) {
  if (!product) {
    return { valid: false, fieldError: { product: 'Select a registered product model.' }, result: null }
  }
  const policyMonths = Number(product.warrantyMonths)
  if (!Number.isFinite(policyMonths) || policyMonths <= 0) {
    return {
      valid: false,
      fieldError: { product: 'Product warranty duration is unavailable.' },
      result: {
        status: 'pending_verification',
        label: 'Warranty verification required',
        reason: 'No active warranty policy duration is configured for this product.',
        expiresAt: null,
        remainingLabel: '',
      },
    }
  }
  if (!String(purchaseDate || '').trim()) {
    return {
      valid: false,
      fieldError: { purchaseDate: 'Enter the purchase date to check eligibility.' },
      result: null,
    }
  }
  if (!String(requestDate || '').trim()) {
    return {
      valid: false,
      fieldError: { requestDate: 'Enter the service request date.' },
      result: null,
    }
  }
  const buyMs = Date.parse(purchaseDate)
  const reqMs = Date.parse(requestDate)
  if (!Number.isFinite(buyMs)) {
    return {
      valid: false,
      fieldError: { purchaseDate: 'Enter a valid purchase date.' },
      result: null,
    }
  }
  if (!Number.isFinite(reqMs)) {
    return {
      valid: false,
      fieldError: { requestDate: 'Enter a valid service request date.' },
      result: null,
    }
  }
  if (buyMs > reqMs) {
    return {
      valid: false,
      fieldError: { purchaseDate: 'Purchase date cannot be after the service request date.' },
      result: null,
    }
  }

  const assessment = assessProductWarranty({
    product,
    purchaseDate,
    requestDate: reqMs,
  })
  return {
    valid: true,
    fieldError: {},
    result: {
      ...assessment,
      productName: product.name,
      productSku: product.sku,
      warrantyMonths: policyMonths,
      purchaseDate,
      requestDate,
      requestMs: reqMs,
      purchaseMs: buyMs,
      remainingLabel:
        assessment.status === 'in_warranty'
          ? formatRemainingWarranty(assessment.expiresAt, reqMs)
          : '',
    },
  }
}

export function buildWarrantyTimeline(purchaseInput, requestInput, expiresInput) {
  const buyMs = typeof purchaseInput === 'number' ? purchaseInput : Date.parse(purchaseInput)
  const reqMs = typeof requestInput === 'number' ? requestInput : Date.parse(requestInput)
  const expMs = typeof expiresInput === 'number' ? expiresInput : Date.parse(expiresInput)
  if (!Number.isFinite(buyMs) || !Number.isFinite(reqMs) || !Number.isFinite(expMs)) {
    return null
  }
  const events = [
    { key: 'purchase', label: 'Purchase date', ms: buyMs, tone: 'neutral' },
    {
      key: 'request',
      label: 'Service request',
      ms: reqMs,
      tone: reqMs <= expMs ? 'in_warranty' : 'expired',
    },
    { key: 'expiry', label: 'Warranty expiry', ms: expMs, tone: 'expiry' },
  ].sort((a, b) => a.ms - b.ms)

  const minMs = events[0].ms
  const span = Math.max(1, events[events.length - 1].ms - minMs)
  return {
    isWithin: reqMs <= expMs,
    events: events.map((e) => ({
      ...e,
      dateText: formatWarrantyDate(e.ms),
      posPct: Math.max(0, Math.min(100, Math.round(((e.ms - minMs) / span) * 100))),
    })),
  }
}

export function enrichWarrantyRecords({
  jobs = [],
  products = [],
  providers = [],
} = {}) {
  const prodMap = new Map((Array.isArray(products) ? products : []).map((p) => [p.id, p]))
  const provMap = new Map((Array.isArray(providers) ? providers : []).map((p) => [p.id, p]))

  return (Array.isArray(jobs) ? jobs : []).filter(Boolean).map((job) => {
    const product = job.productId ? prodMap.get(job.productId) || null : null
    const provider = job.assignedProviderId ? provMap.get(job.assignedProviderId) || null : null
    const categoryName = getServiceById(job.serviceId)?.name || job.serviceId || ''
    const status = classifyOemWarranty(job)

    const hasExplicitStatus = WARRANTY_CATEGORIES.includes(job.warrantyStatus)
    const isLegacyMetadata = !hasExplicitStatus && (job.type === 1 || job.type === 0)
    const hasPurchaseDate = Boolean(job.purchaseDate)
    const warrantyMonths = Number.isFinite(Number(product?.warrantyMonths))
      ? Number(product.warrantyMonths)
      : null

    // Only calculate expiry date when purchaseDate AND product warrantyMonths are reliably present
    let expiresAt = null
    if (hasPurchaseDate && warrantyMonths && warrantyMonths > 0 && Number.isFinite(job.createdAt)) {
      const calc = assessProductWarranty({
        product,
        purchaseDate: job.purchaseDate,
        requestDate: job.createdAt,
      })
      expiresAt = calc.expiresAt
    }

    const assessmentSource = isLegacyMetadata
      ? 'Previously recorded assessment'
      : hasPurchaseDate && expiresAt
        ? 'Calculated from purchase date'
        : 'Pending invoice verification'

    const reasonText =
      job.warrantyReason ||
      (isLegacyMetadata
        ? 'Warranty status was recorded with the original service request. Purchase date is unavailable.'
        : status === 'pending_verification'
          ? 'Purchase date not provided — manual invoice verification required.'
          : status === 'in_warranty'
            ? 'Within the applicable manufacturer warranty period on the service request date.'
            : 'Warranty period expired before the service request date.')

    return {
      id: job.id,
      job,
      product,
      productSku: product?.sku || '',
      productName: product?.name || categoryName,
      categoryName,
      providerName: provider?.name || '',
      status,
      statusLabel:
        status === 'out_of_warranty'
          ? 'Expired / non-warranty'
          : WARRANTY_LABELS[status] || status,
      hasPurchaseDate,
      purchaseDateRaw: job.purchaseDate || '',
      purchaseDateText: hasPurchaseDate ? formatWarrantyDate(job.purchaseDate) : 'Not recorded',
      warrantyMonths,
      warrantyPeriodText: warrantyMonths ? `${warrantyMonths} months` : '—',
      expiresAt,
      expiryText: expiresAt ? formatWarrantyDate(expiresAt) : '—',
      requestDateMs: job.createdAt || null,
      requestDateText: job.createdAt ? formatWarrantyDate(job.createdAt) : 'Not recorded',
      isLegacyMetadata,
      assessmentSource,
      reasonText,
      searchHaystack: [
        job.ref,
        job.id,
        product?.sku,
        product?.name,
        job.serialNumber,
        job.customerName,
        categoryName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    }
  })
}

export function computeWarrantySummary(records = []) {
  const list = Array.isArray(records) ? records : []
  const total = list.length
  const inWarranty = list.filter((r) => r.status === 'in_warranty').length
  const outOfWarranty = list.filter((r) => r.status === 'out_of_warranty').length
  const pending = list.filter((r) => r.status === 'pending_verification').length
  const notApplicable = list.filter((r) => r.status === 'not_applicable').length

  const pct = (count) => (total > 0 ? Math.round((count / total) * 100) : null)

  return {
    total,
    inWarranty,
    inWarrantyPct: pct(inWarranty),
    outOfWarranty,
    outOfWarrantyPct: pct(outOfWarranty),
    pending,
    pendingPct: pct(pending),
    notApplicable,
  }
}

export function filterAndSortWarrantyRecords(
  records = [],
  {
    statusFilter = 'all',
    modelFilter = 'all',
    dateRange = 'all',
    search = '',
    sortBy = 'pending_first',
    now = Date.now(),
  } = {},
) {
  const bounds = parseDateRangeBounds({ dateRange, now })
  const q = String(search || '').trim().toLowerCase()

  const filtered = (Array.isArray(records) ? records : []).filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false
    if (modelFilter !== 'all' && r.job.productId !== modelFilter) return false
    if (bounds.valid && bounds.startMs !== null && bounds.endMs !== null) {
      if (typeof r.requestDateMs !== 'number' || r.requestDateMs < bounds.startMs || r.requestDateMs > bounds.endMs) {
        return false
      }
    }
    if (q && !r.searchHaystack.includes(q)) return false
    return true
  })

  const statusRank = (st) => {
    if (st === 'pending_verification') return 0
    if (st === 'in_warranty') return 1
    if (st === 'out_of_warranty') return 2
    return 3
  }

  return [...filtered].sort((a, b) => {
    if (sortBy === 'newest') return (b.requestDateMs || 0) - (a.requestDateMs || 0)
    if (sortBy === 'oldest') return (a.requestDateMs || 0) - (b.requestDateMs || 0)
    if (sortBy === 'expiry_asc') {
      const ea = a.expiresAt ?? Number.MAX_SAFE_INTEGER
      const eb = b.expiresAt ?? Number.MAX_SAFE_INTEGER
      return ea - eb
    }
    const diff = statusRank(a.status) - statusRank(b.status)
    if (diff !== 0) return diff
    return (b.requestDateMs || 0) - (a.requestDateMs || 0)
  })
}
