// Pure helpers for the redesigned Corporate Client Complaints & Resolution page.
// Derives all counts, links, categories, timelines, and search/sort strictly from real records.

import { getServiceById } from '../data/catalog.js'

export const COMPLAINT_MAX_LENGTH = 300

export const COMPLAINT_CATEGORIES = Object.freeze([
  'Service quality',
  'Follow-up check',
  'Billing question',
  'Scheduling delay',
])

export const COMPLAINT_TIMELINE_STEPS = Object.freeze([
  { key: 'open', label: 'Complaint raised' },
  { key: 'investigating', label: 'Under investigation' },
  { key: 'resolved', label: 'Resolved' },
])

export function formatComplaintRef(id) {
  if (!id) return ''
  const upper = String(id).toUpperCase()
  return upper.startsWith('#') ? upper : `#${upper}`
}

export function formatShortDate(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return ''
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function getComplaintStatusMeta(status) {
  const s = String(status || 'open').toLowerCase()
  if (s === 'resolved') {
    return { key: 'resolved', label: 'Resolved', tone: 'resolved' }
  }
  if (s === 'investigating' || s === 'in_progress') {
    return { key: 'investigating', label: 'Investigating', tone: 'investigating' }
  }
  if (s === 'open') {
    return { key: 'open', label: 'Open', tone: 'open' }
  }
  return {
    key: s,
    label: s.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
    tone: 'other',
  }
}

export function getComplaintProgressIndex(status) {
  const meta = getComplaintStatusMeta(status)
  if (meta.key === 'resolved') return 2
  if (meta.key === 'investigating') return 1
  return 0
}

export function enrichCorporateComplaints({
  complaints = [],
  jobs = [],
  sites = [],
  selectedSiteId = 'all',
} = {}) {
  const jobMap = new Map((Array.isArray(jobs) ? jobs : []).map((j) => [j.id, j]))
  const siteMap = new Map((Array.isArray(sites) ? sites : []).map((s) => [s.id, s]))

  return (Array.isArray(complaints) ? complaints : [])
    .map((cmp) => {
      if (!cmp) return null
      const job = jobMap.get(cmp.jobId) || null
      const site = job?.siteId ? siteMap.get(job.siteId) || null : null
      const svc = job?.serviceId ? getServiceById(job.serviceId) : null
      const siteName = site?.name || job?.siteLabel || ''
      const serviceName = svc?.name || job?.serviceId || ''
      const statusMeta = getComplaintStatusMeta(cmp.status)
      return {
        ...cmp,
        refLabel: formatComplaintRef(cmp.id),
        job,
        jobRef: job?.ref || '',
        serviceId: job?.serviceId || '',
        serviceName,
        siteId: job?.siteId || '',
        siteName,
        statusMeta,
      }
    })
    .filter(Boolean)
    .filter((item) => {
      if (!selectedSiteId || selectedSiteId === 'all') return true
      return item.siteId === selectedSiteId
    })
}

export function computeComplaintCounts(enriched = []) {
  const list = Array.isArray(enriched) ? enriched : []
  let open = 0
  let investigating = 0
  let resolved = 0
  let other = 0
  for (const c of list) {
    const k = c.statusMeta?.key || getComplaintStatusMeta(c.status).key
    if (k === 'open') open += 1
    else if (k === 'investigating') investigating += 1
    else if (k === 'resolved') resolved += 1
    else other += 1
  }
  return {
    total: list.length,
    open,
    investigating,
    resolved,
    other,
  }
}

export function filterAndSortComplaints(
  enriched = [],
  { statusFilter = 'all', category = 'all', search = '', sortBy = 'unresolved' } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  const filtered = (Array.isArray(enriched) ? enriched : []).filter((c) => {
    const key = c.statusMeta?.key || getComplaintStatusMeta(c.status).key
    if (statusFilter !== 'all' && key !== statusFilter) return false
    if (category !== 'all' && c.category !== category) return false
    if (!q) return true
    const haystack = [
      c.id,
      c.refLabel,
      c.jobRef,
      c.category,
      c.description,
      c.serviceName,
      c.siteName,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })

  const statusRank = (c) => {
    const key = c.statusMeta?.key || getComplaintStatusMeta(c.status).key
    if (key === 'open') return 0
    if (key === 'investigating') return 1
    if (key === 'resolved') return 3
    return 2
  }

  return [...filtered].sort((a, b) => {
    const ta = typeof a.createdAt === 'number' && Number.isFinite(a.createdAt) ? a.createdAt : 0
    const tb = typeof b.createdAt === 'number' && Number.isFinite(b.createdAt) ? b.createdAt : 0
    if (sortBy === 'oldest') {
      if (ta !== tb) return ta - tb
      return String(a.id).localeCompare(String(b.id))
    }
    if (sortBy === 'newest') {
      if (ta !== tb) return tb - ta
      return String(b.id).localeCompare(String(a.id))
    }
    // Default: unresolved first, then newest
    const diff = statusRank(a) - statusRank(b)
    if (diff !== 0) return diff
    return tb - ta
  })
}

export function filterEligibleJobsForComplaint({
  jobs = [],
  selectedSiteId = 'all',
  query = '',
} = {}) {
  const q = String(query || '').trim().toLowerCase()
  return (Array.isArray(jobs) ? jobs : []).filter((job) => {
    if (!job) return false
    if (selectedSiteId && selectedSiteId !== 'all' && job.siteId !== selectedSiteId) {
      return false
    }
    if (!q) return true
    const svcName = getServiceById(job.serviceId)?.name || job.serviceId || ''
    const hay = [job.ref, job.taskLabel, svcName, job.siteLabel].filter(Boolean).join(' ').toLowerCase()
    return hay.includes(q)
  })
}

export function validateComplaintDraft({ jobId, category, description } = {}) {
  const errors = {}
  if (!String(jobId || '').trim()) {
    errors.jobId = 'Select the related service request.'
  }
  if (!COMPLAINT_CATEGORIES.includes(category)) {
    errors.category = 'Choose a valid complaint category.'
  }
  const cleanDesc = String(description || '').trim()
  if (!cleanDesc) {
    errors.description = 'Describe the issue before submitting.'
  } else if (cleanDesc.length > COMPLAINT_MAX_LENGTH) {
    errors.description = `Keep your description within ${COMPLAINT_MAX_LENGTH} characters.`
  }
  return errors
}

export function getAvailableComplaintCategories(enriched = []) {
  const set = new Set(COMPLAINT_CATEGORIES)
  for (const item of Array.isArray(enriched) ? enriched : []) {
    if (item?.category) set.add(item.category)
  }
  return [...set]
}
