// Pure helpers for the redesigned Partner Support centre.
// Strictly preserves existing stored categories, 400-char limit, statuses, and provider isolation.
// Never invents agent messages, fake timestamps, response times, or unsupported categories.

import { getServiceById } from '../data/catalog.js'
import { getFirstName } from './customerOverview.js'

export { getFirstName }

export const SUPPORT_DESC_MAX = 400

// Mapped 1:1 to the exact four existing stored issue categories from ProviderSettings.jsx.
export const SUPPORT_CATEGORIES = Object.freeze([
  {
    value: 'Job escalation',
    label: 'Job-related issues',
    shortDesc: 'Assignment, scheduling and service difficulties.',
    iconKey: 'briefcase',
    placeholder: 'Describe the scheduling, assignment, or on-site issue you need help with.',
  },
  {
    value: 'Sample payout question',
    label: 'Earnings & payments',
    shortDesc: 'Sample payout discrepancies and settlement queries.',
    iconKey: 'wallet',
    placeholder: 'Describe the payment discrepancy and mention the related job if applicable.',
  },
  {
    value: 'Parts clarification',
    label: 'Parts & materials',
    shortDesc: 'Spare parts and compatibility assistance.',
    iconKey: 'package',
    placeholder: 'Describe the part you need help identifying and include the relevant product model.',
  },
  {
    value: 'Customer unreachable',
    label: 'Customer-related issues',
    shortDesc: 'Customer coordination and service access concerns.',
    iconKey: 'users',
    placeholder: 'Share what happened when trying to coordinate with the customer for this visit.',
  },
])

export const SUPPORT_STATUS_META = Object.freeze({
  open: { key: 'open', label: 'Open', tone: 'amber', rank: 0 },
  in_progress: { key: 'in_progress', label: 'In progress', tone: 'blue', rank: 1 },
  resolved: { key: 'resolved', label: 'Resolved', tone: 'green', rank: 2 },
  closed: { key: 'closed', label: 'Closed', tone: 'muted', rank: 3 },
})

export const SUPPORT_FAQS = Object.freeze([
  {
    key: 'availability',
    q: 'How do I update my availability?',
    a: 'Use the Online / Offline switch in the top bar at any time to pause or resume receiving new job assignments.',
    linkLabel: 'Open overview',
    to: '/provider',
  },
  {
    key: 'earnings',
    q: 'Where can I check my earnings?',
    a: 'View your sample payout ledger, daily and monthly totals, and pending or settled entries on the Earnings & Payments page.',
    linkLabel: 'View earnings',
    to: '/provider/earnings',
  },
  {
    key: 'areas',
    q: 'How do I update my service areas?',
    a: 'Add or remove supported demonstration PIN codes on the Service Areas page. Existing accepted jobs remain preserved.',
    linkLabel: 'Manage service areas',
    to: '/provider/areas',
  },
  {
    key: 'kyc',
    q: 'How can I check my verification status?',
    a: 'Open KYC & Documents to review which placeholder items are pending, submitted, or marked demo verified. Please do not upload real IDs.',
    linkLabel: 'View documents',
    to: '/provider/kyc',
  },
  {
    key: 'job_issue',
    q: 'How do I report an issue with a job?',
    a: 'Click "Raise a support request", choose an existing issue category, optionally link your assigned job, and describe the issue clearly.',
    linkLabel: 'Open my jobs',
    to: '/provider/jobs',
  },
])

export function getCategoryMeta(category) {
  return (
    SUPPORT_CATEGORIES.find((c) => c.value === category) || {
      value: category || 'General help',
      label: category || 'General help',
      shortDesc: 'Support request details.',
      iconKey: 'help',
      placeholder: 'Describe the issue clearly so it can be logged with the right details.',
    }
  )
}

export function getSupportStatusMeta(status) {
  return (
    SUPPORT_STATUS_META[status] || {
      key: status || 'open',
      label: String(status || 'Open').replace(/_/g, ' '),
      tone: 'muted',
      rank: 4,
    }
  )
}

export function formatSupportDate(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return null
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatJobOption(job) {
  if (!job) return null
  const serviceName = getServiceById(job.serviceId)?.name || job.serviceId || 'Service'
  return {
    id: job.id,
    ref: job.ref || job.id,
    serviceName,
    serviceType: job.serviceType || job.taskLabel || serviceName,
    taskLabel: job.taskLabel || serviceName,
    scheduledDate: job.scheduledDate || 'Not scheduled',
    status: job.status || 'requested',
    searchText: [job.ref, job.id, job.taskLabel, serviceName, job.serviceType]
      .filter(Boolean)
      .join(' ')
      .toLowerCase(),
  }
}

export function filterProviderJobsForSupport(jobs = [], providerId, query = '') {
  if (!providerId) return []
  const q = String(query || '').trim().toLowerCase()
  return (Array.isArray(jobs) ? jobs : [])
    .filter((j) => j && j.assignedProviderId === providerId)
    .map(formatJobOption)
    .filter((opt) => opt && (!q || opt.searchText.includes(q)))
}

export function enrichProviderSupportRequests({
  requests = [],
  jobs = [],
  providerId,
} = {}) {
  if (!providerId) return []
  const ownJobMap = new Map(
    (Array.isArray(jobs) ? jobs : [])
      .filter((j) => j && j.assignedProviderId === providerId)
      .map((j) => [j.id, formatJobOption(j)]),
  )

  return (Array.isArray(requests) ? requests : [])
    .filter((r) => r && r.providerId === providerId)
    .map((req) => {
      const statusMeta = getSupportStatusMeta(req.status)
      const categoryMeta = getCategoryMeta(req.category)
      const relatedJob = req.jobId ? ownJobMap.get(req.jobId) || null : null
      const dateText = formatSupportDate(req.createdAt)
      return {
        ...req,
        statusMeta,
        categoryMeta,
        relatedJob,
        dateText,
        searchHaystack: [
          req.id,
          req.category,
          categoryMeta.label,
          req.description,
          relatedJob?.ref,
          relatedJob?.taskLabel,
          req.jobId,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      }
    })
    .sort((a, b) => {
      const rDiff = a.statusMeta.rank - b.statusMeta.rank
      if (rDiff !== 0) return rDiff
      return (b.createdAt || 0) - (a.createdAt || 0)
    })
}

export function computeSupportCounts(enrichedRequests = []) {
  const list = Array.isArray(enrichedRequests) ? enrichedRequests : []
  return {
    all: list.length,
    open: list.filter((r) => r.status === 'open').length,
    in_progress: list.filter((r) => r.status === 'in_progress').length,
    resolved: list.filter((r) => r.status === 'resolved').length,
  }
}

export function filterSupportRequests(
  enrichedRequests = [],
  { statusFilter = 'all', search = '' } = {},
) {
  const q = String(search || '').trim().toLowerCase()
  return (Array.isArray(enrichedRequests) ? enrichedRequests : []).filter((req) => {
    if (statusFilter !== 'all' && req.status !== statusFilter) return false
    if (q && !req.searchHaystack.includes(q)) return false
    return true
  })
}

export function validateSupportDraft({ category = '', description = '' } = {}) {
  const validCategories = SUPPORT_CATEGORIES.map((c) => c.value)
  const cleanDesc = String(description || '').trim()
  const errors = {}

  if (!validCategories.includes(category)) {
    errors.category = 'Select a supported issue category.'
  }
  if (!cleanDesc) {
    errors.description = 'Describe the issue before submitting.'
  } else if (cleanDesc.length > SUPPORT_DESC_MAX) {
    errors.description = `Keep the description within ${SUPPORT_DESC_MAX} characters.`
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      category,
      description: cleanDesc,
    },
  }
}
