// Pure helpers for the redesigned OEM & Manufacturer Company Profile page.
// Reuses Corporate Company Profile initials helpers and canonical OEM warranty classification.

import { getServiceById } from '../data/catalog.js'
import { getCompanyInitials, getPersonInitials } from './clientProfile.js'
import { classifyOemWarranty } from './oemAnalytics.js'

export { getCompanyInitials, getPersonInitials }

const ACTIVE_TICKET_STATUSES = new Set([
  'requested',
  'under_review',
  'assigned',
  'accepted',
  'in_progress',
])

export function deriveOemLocationLabel(oem) {
  const addr = String(oem?.address || '').trim()
  if (!addr) return ''
  const pinMatch = /\b(\d{6})\b\s*$/.exec(addr)
  const parts = addr.split(',').map((p) => p.trim()).filter(Boolean)
  const tail = parts.length > 0 ? parts[parts.length - 1] : ''
  if (pinMatch && tail) {
    const cityPart = tail.replace(pinMatch[1], '').trim()
    if (cityPart) return `${cityPart} · ${pinMatch[1]}`
    return `PIN ${pinMatch[1]}`
  }
  return pinMatch ? `PIN ${pinMatch[1]}` : ''
}

export function buildOemCategoryRows(oem, products = []) {
  const categories = Array.isArray(oem?.categories) ? oem.categories : []
  const activeModels = (Array.isArray(products) ? products : []).filter((p) => p && !p.archived)
  return categories.map((serviceId) => {
    const svc = getServiceById(serviceId)
    const modelCount = activeModels.filter((p) => p.serviceId === serviceId).length
    return {
      serviceId,
      name: svc?.name || serviceId,
      modelCount,
    }
  })
}

export function computeOemProfileGlance({
  oem,
  products = [],
  jobs = [],
  pincodeCoverage = [],
  selectedCategory = 'all',
} = {}) {
  const activeModels = (Array.isArray(products) ? products : []).filter((p) => p && !p.archived)
  const scopedModels =
    selectedCategory && selectedCategory !== 'all'
      ? activeModels.filter((p) => p.serviceId === selectedCategory)
      : activeModels
  const scopedJobs =
    selectedCategory && selectedCategory !== 'all'
      ? (Array.isArray(jobs) ? jobs : []).filter((j) => j && j.serviceId === selectedCategory)
      : Array.isArray(jobs)
        ? jobs.filter(Boolean)
        : []

  const oemCats = new Set(Array.isArray(oem?.categories) ? oem.categories : [])
  const coveredAreas = (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).filter((entry) => {
    if (!entry?.active) return false
    const entryCats = Array.isArray(entry.serviceIds) ? entry.serviceIds : []
    if (selectedCategory && selectedCategory !== 'all') {
      return entryCats.includes(selectedCategory)
    }
    return oemCats.size === 0 ? true : entryCats.some((id) => oemCats.has(id))
  }).length

  return {
    productModels: scopedModels.length,
    activeTickets: scopedJobs.filter((j) => ACTIVE_TICKET_STATUSES.has(j.status)).length,
    inWarrantyTickets: scopedJobs.filter((j) => classifyOemWarranty(j) === 'in_warranty').length,
    coveredAreas,
    isCategoryScoped: Boolean(selectedCategory && selectedCategory !== 'all'),
    scopeLabel:
      selectedCategory && selectedCategory !== 'all'
        ? getServiceById(selectedCategory)?.name || selectedCategory
        : 'All categories',
  }
}

export function createOemProfileDraft(oem) {
  return {
    companyName: String(oem?.companyName || ''),
    contactName: String(oem?.contactName || ''),
    email: String(oem?.email || ''),
    phone: String(oem?.phone || ''),
    address: String(oem?.address || ''),
  }
}

export function isOemProfileDirty(draft, saved) {
  if (!draft || !saved) return false
  return (
    String(draft.companyName || '').trim() !== String(saved.companyName || '').trim() ||
    String(draft.contactName || '').trim() !== String(saved.contactName || '').trim() ||
    String(draft.email || '').trim() !== String(saved.email || '').trim() ||
    String(draft.phone || '').trim() !== String(saved.phone || '').trim() ||
    String(draft.address || '').trim() !== String(saved.address || '').trim()
  )
}

export function validateOemProfile(draft = {}) {
  const errors = {}
  const companyName = String(draft.companyName || '').trim()
  if (companyName.length < 2) {
    errors.companyName = 'Enter a valid manufacturer name (at least 2 characters).'
  } else if (companyName.length > 100) {
    errors.companyName = 'Manufacturer name must be 100 characters or fewer.'
  }

  const contactName = String(draft.contactName || '').trim()
  if (contactName.length < 2) {
    errors.contactName = 'Enter the primary contact person name.'
  }

  const email = String(draft.email || '').trim()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid business email address.'
  }

  const phone = String(draft.phone || '').trim()
  if (phone.replace(/\D/g, '').length < 10) {
    errors.phone = 'Enter a valid 10-digit contact number.'
  }

  const address = String(draft.address || '').trim()
  if (address.length < 6) {
    errors.address = 'Enter the business address.'
  }

  return errors
}

export function normalizeOemProfilePayload(oemId, draft) {
  return {
    oemId,
    companyName: String(draft.companyName || '').trim(),
    contactName: String(draft.contactName || '').trim(),
    email: String(draft.email || '').trim(),
    phone: String(draft.phone || '').trim(),
    address: String(draft.address || '').trim(),
  }
}
