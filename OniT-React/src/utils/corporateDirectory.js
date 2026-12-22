// Pure helpers for the redesigned Corporate Sites & Customers workspace.
// Keeps site/customer counts, coverage checks, validation, and job links strictly derived from real state.

const ACTIVE_JOB_STATUSES = new Set([
  'requested',
  'under_review',
  'assigned',
  'accepted',
  'in_progress',
])

export function getPersonInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return 'CO'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function computeDirectorySummary({ sites = [], customers = [], jobs = [] } = {}) {
  const siteList = Array.isArray(sites) ? sites : []
  const custList = Array.isArray(customers) ? customers : []
  const jobList = Array.isArray(jobs) ? jobs : []
  return {
    activeSites: siteList.filter((s) => s && !s.archived).length,
    archivedSites: siteList.filter((s) => s && s.archived).length,
    activeCustomers: custList.filter((c) => c && !c.archived).length,
    activeRequests: jobList.filter((j) => j && ACTIVE_JOB_STATUSES.has(j.status)).length,
  }
}

export function computeSiteJobStats(site, jobs = []) {
  if (!site) return { active: 0, completed: 0, total: 0, linkedJobs: [] }
  const linkedJobs = (Array.isArray(jobs) ? jobs : [])
    .filter((j) => j && (j.siteId === site.id || (!j.siteId && j.siteLabel === site.name)))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  return {
    active: linkedJobs.filter((j) => ACTIVE_JOB_STATUSES.has(j.status)).length,
    completed: linkedJobs.filter((j) => j.status === 'completed').length,
    total: linkedJobs.length,
    linkedJobs,
  }
}

export function computeCustomerJobStats(customer, jobs = []) {
  if (!customer) return { active: 0, completed: 0, total: 0, lastServiceAt: null, linkedJobs: [] }
  const linkedJobs = (Array.isArray(jobs) ? jobs : [])
    .filter((j) => j && j.customerId === customer.id)
    .sort((a, b) => (b.completedAt || b.createdAt || 0) - (a.completedAt || a.createdAt || 0))
  const latest = linkedJobs[0] || null
  return {
    active: linkedJobs.filter((j) => ACTIVE_JOB_STATUSES.has(j.status)).length,
    completed: linkedJobs.filter((j) => j.status === 'completed').length,
    total: linkedJobs.length,
    lastServiceAt: latest ? (latest.completedAt || latest.createdAt || null) : null,
    linkedJobs,
  }
}

export function getDynamicCities(records = []) {
  const set = new Set()
  for (const r of Array.isArray(records) ? records : []) {
    const city = String(r?.city || '').trim()
    if (city) set.add(city)
  }
  return [...set].sort((a, b) => a.localeCompare(b))
}

export function filterSites(
  sites = [],
  { statusFilter = 'active', cityFilter = 'all', search = '' } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  return (Array.isArray(sites) ? sites : [])
    .filter((site) => {
      if (!site) return false
      if (statusFilter === 'active' && site.archived) return false
      if (statusFilter === 'archived' && !site.archived) return false
      if (cityFilter !== 'all' && String(site.city || '').trim() !== cityFilter) return false
      if (!q) return true
      const hay = [site.name, site.city, site.pincode, site.address, site.contactName]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
    .sort((a, b) => {
      if (Boolean(a.isDefault) !== Boolean(b.isDefault)) return a.isDefault ? -1 : 1
      return String(a.name || '').localeCompare(String(b.name || ''))
    })
}

export function filterCustomers(
  customers = [],
  { statusFilter = 'active', siteFilter = 'all', cityFilter = 'all', search = '' } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  return (Array.isArray(customers) ? customers : [])
    .filter((c) => {
      if (!c) return false
      if (statusFilter === 'active' && c.archived) return false
      if (statusFilter === 'archived' && !c.archived) return false
      if (siteFilter !== 'all' && (c.siteId || '') !== siteFilter) return false
      if (cityFilter !== 'all' && String(c.city || '').trim() !== cityFilter) return false
      if (!q) return true
      const hay = [c.name, c.phone, c.email, c.city, c.pincode, c.address]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
}

export function checkPinServiceCoverage({
  pincode = '',
  pincodeCoverage = [],
  serviceCatalog = [],
} = {}) {
  const clean = String(pincode || '').trim()
  if (!/^\d{6}$/.test(clean)) return { state: 'invalid', serviceCount: 0, message: '' }

  const entry = (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).find(
    (p) => p && p.pincode === clean,
  )
  const matchingServices = (Array.isArray(serviceCatalog) ? serviceCatalog : []).filter(
    (svc) => Array.isArray(svc.availablePincodes) && svc.availablePincodes.includes(clean),
  )

  if (entry?.active) {
    return {
      state: 'available',
      serviceCount: matchingServices.length,
      message: 'Service coverage available in this area.',
    }
  }
  if (entry && !entry.active) {
    return {
      state: 'pending',
      serviceCount: 0,
      message: 'Service coverage is currently pending.',
    }
  }
  return {
    state: 'unavailable',
    serviceCount: 0,
    message: 'Service coverage is unavailable for this PIN code.',
  }
}

export function validateSiteDraft(draft = {}, existingSites = [], editingId = '') {
  const errors = {}
  const name = String(draft.name || '').trim()
  const pincode = String(draft.pincode || '').trim()
  const address = String(draft.address || '').trim()
  const city = String(draft.city || '').trim()

  if (name.length < 2) errors.name = 'Enter a site name (at least 2 characters).'
  if (!city) errors.city = 'Enter the city.'
  if (!/^\d{6}$/.test(pincode)) errors.pincode = 'Enter a valid 6-digit PIN code.'
  if (address.length < 6) errors.address = 'Enter the complete site address.'

  if (name.length >= 2) {
    const dup = (Array.isArray(existingSites) ? existingSites : []).some(
      (s) =>
        s &&
        s.id !== editingId &&
        !s.archived &&
        String(s.name || '').trim().toLowerCase() === name.toLowerCase(),
    )
    if (dup) errors.name = 'An active business site with this name already exists.'
  }

  return errors
}

export function validateCustomerDraft(draft = {}) {
  const errors = {}
  const name = String(draft.name || '').trim()
  const phone = String(draft.phone || '').trim()
  const email = String(draft.email || '').trim()
  const city = String(draft.city || '').trim()
  const pincode = String(draft.pincode || '').trim()
  const address = String(draft.address || '').trim()

  if (name.length < 2) errors.name = 'Enter the customer name.'
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 10) errors.phone = 'Enter a valid 10-digit contact number.'
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.'
  }
  if (!city) errors.city = 'Enter the city.'
  if (!/^\d{6}$/.test(pincode)) errors.pincode = 'Enter a valid 6-digit PIN code.'
  if (address.length < 6) errors.address = 'Enter the customer service address.'

  return errors
}

export function formatShortDate(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return '—'
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
