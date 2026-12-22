// Pure helpers for Customer Dashboard → Support & Complaints.
// Reuses existing complaints schema, 30-day follow-up review window, and strict
// customer ownership — never fabricates complaints, timestamps, or resolutions.

import { getServiceById, warrantyDays as DEFAULT_WARRANTY_DAYS } from '../data/catalog.js'

export const CUSTOMER_COMPLAINT_MAX = 300
const DAY_MS = 86400000

export const CUSTOMER_COMPLAINT_CATEGORIES = Object.freeze([
  'Scheduling delay',
  'Service quality',
  'Follow-up check',
  'Billing question',
])

export const CUSTOMER_ASSIST_CARDS = Object.freeze([
  {
    id: 'booking',
    iconKey: 'calendar',
    label: 'Booking & appointments',
    shortDesc: 'Get help with scheduling, rescheduling and booking issues.',
    category: 'Scheduling delay',
    action: 'complaint',
  },
  {
    id: 'quality',
    iconKey: 'shield',
    label: 'Service quality',
    shortDesc: 'Report incomplete work or concerns about your service.',
    category: 'Service quality',
    action: 'complaint',
  },
  {
    id: 'repeat',
    iconKey: 'refresh',
    label: 'Repeat service',
    shortDesc: 'Get assistance if a previously resolved issue returns.',
    category: 'Follow-up check',
    action: 'repeat',
  },
  {
    id: 'payments',
    iconKey: 'wallet',
    label: 'Payments & charges',
    shortDesc: 'Get help understanding service charges and payment issues.',
    category: 'Billing question',
    action: 'complaint',
  },
])

export const CATEGORY_PLACEHOLDERS = Object.freeze({
  'Scheduling delay': 'Share the booking date/time issue or scheduling concern…',
  'Service quality': 'Describe what felt incomplete or needs attention after the visit…',
  'Follow-up check': 'Explain the issue that returned after your previous service…',
  'Billing question': 'Share your question about the visit charge, advance or invoice…',
})

export const CUSTOMER_SUPPORT_FAQS = Object.freeze([
  {
    key: 'track',
    q: 'How do I track my booking?',
    a: 'Open Track Service from your sidebar to follow each booking step from request to completion.',
    to: '/customer/track',
    linkLabel: 'Track service',
  },
  {
    key: 'reschedule',
    q: 'Can I reschedule or cancel a booking?',
    a: 'Open My Bookings and select an eligible active visit to reschedule or cancel according to its current status.',
    to: '/customer/bookings',
    linkLabel: 'My bookings',
  },
  {
    key: 'repeat',
    q: 'What should I do if the issue returns?',
    a: 'Use Repeat service above to check your completed bookings inside the 30-day review window and request a follow-up inspection. Support confirms eligibility before approving work.',
    actionKey: 'repeat',
    linkLabel: 'Request follow-up',
  },
  {
    key: 'status',
    q: 'How do I check my complaint status?',
    a: 'Every complaint you log appears in My complaints with its current status and full details.',
    actionKey: 'complaints',
    linkLabel: 'View complaints',
  },
])

export function getFirstName(fullName, fallback = 'there') {
  const first = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)[0]
  return first || fallback
}

export function getComplaintStatusMeta(status) {
  switch (status) {
    case 'open':
      return { label: 'Open', tone: 'amber' }
    case 'investigating':
      return { label: 'Investigating', tone: 'blue' }
    case 'resolved':
      return { label: 'Resolved', tone: 'green' }
    case 'closed':
      return { label: 'Closed', tone: 'muted' }
    default:
      return { label: status ? String(status) : 'Open', tone: 'amber' }
  }
}

export function formatComplaintDate(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) return ''
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatComplaintDateTime(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) return ''
  return new Date(ts).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function enrichCustomerComplaints({ complaints = [], jobs = [], customerId = '' }) {
  const safeJobs = Array.isArray(jobs) ? jobs : []
  const jobMap = new Map(safeJobs.map((j) => [j.id, j]))

  return (Array.isArray(complaints) ? complaints : [])
    .filter((c) => c && c.raisedByRole === 'customer' && (!customerId || c.raisedById === customerId))
    .map((c) => {
      const job = c.jobId ? jobMap.get(c.jobId) || null : null
      const svc = job ? getServiceById(job.serviceId) : null
      return {
        ...c,
        category: c.category || 'Service quality',
        description: String(c.description || '').trim(),
        status: c.status || 'open',
        statusMeta: getComplaintStatusMeta(c.status),
        dateText: formatComplaintDate(c.createdAt),
        dateTimeText: formatComplaintDateTime(c.createdAt),
        updatedDateTimeText:
          c.updatedAt && c.updatedAt !== c.createdAt ? formatComplaintDateTime(c.updatedAt) : '',
        relatedJob: job
          ? {
              id: job.id,
              ref: job.ref || job.id,
              serviceId: job.serviceId,
              serviceName: svc?.name || job.serviceId,
              taskLabel: job.taskLabel || svc?.name || 'Service visit',
              scheduledDate: job.scheduledDate || '',
              status: job.status,
            }
          : null,
      }
    })
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
}

export function computeCustomerComplaintCounts(items = []) {
  const counts = { all: 0, open: 0, investigating: 0, resolved: 0 }
  for (const item of items) {
    counts.all += 1
    if (item.status === 'open') counts.open += 1
    else if (item.status === 'investigating') counts.investigating += 1
    else if (item.status === 'resolved' || item.status === 'closed') counts.resolved += 1
  }
  return counts
}

export function filterCustomerComplaints(items = [], { statusFilter = 'all', search = '' } = {}) {
  const needle = String(search || '').trim().toLowerCase()
  return items.filter((item) => {
    if (statusFilter !== 'all') {
      if (statusFilter === 'resolved') {
        if (item.status !== 'resolved' && item.status !== 'closed') return false
      } else if (item.status !== statusFilter) {
        return false
      }
    }
    if (!needle) return true
    const haystack = [
      item.id,
      item.category,
      item.description,
      item.relatedJob?.ref,
      item.relatedJob?.serviceName,
      item.relatedJob?.taskLabel,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(needle)
  })
}

export function filterCustomerJobsForComplaint(jobs = [], customerId = '', query = '') {
  const needle = String(query || '').trim().toLowerCase()
  return (Array.isArray(jobs) ? jobs : [])
    .filter((j) => j && j.ownerRole === 'customer' && (!customerId || j.ownerId === customerId))
    .map((j) => {
      const svc = getServiceById(j.serviceId)
      return {
        id: j.id,
        ref: j.ref || j.id,
        serviceId: j.serviceId,
        serviceName: svc?.name || j.serviceId,
        taskLabel: j.taskLabel || svc?.name || 'Service visit',
        scheduledDate: j.scheduledDate || '',
        status: j.status,
      }
    })
    .filter((j) => {
      if (!needle) return true
      return `${j.ref} ${j.serviceName} ${j.taskLabel} ${j.scheduledDate}`
        .toLowerCase()
        .includes(needle)
    })
}

export function validateCustomerComplaintDraft({ jobId, category, description } = {}) {
  const errors = {}
  if (!String(jobId || '').trim()) {
    errors.jobId = 'Select the booking related to this complaint.'
  }
  const cleanCategory = CUSTOMER_COMPLAINT_CATEGORIES.includes(category) ? category : ''
  if (!cleanCategory) {
    errors.category = 'Choose a complaint category.'
  }
  const cleanDesc = String(description || '').trim()
  if (cleanDesc.length < 10) {
    errors.description = 'Describe the issue in at least 10 characters.'
  } else if (cleanDesc.length > CUSTOMER_COMPLAINT_MAX) {
    errors.description = `Keep your description under ${CUSTOMER_COMPLAINT_MAX} characters.`
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      jobId: String(jobId || '').trim(),
      category: cleanCategory,
      description: cleanDesc,
    },
  }
}

export function getRepeatServiceEligibility(
  jobs = [],
  complaints = [],
  { customerId = '', warrantyDays = DEFAULT_WARRANTY_DAYS, now = Date.now() } = {},
) {
  const completed = (Array.isArray(jobs) ? jobs : [])
    .filter(
      (j) =>
        j &&
        j.ownerRole === 'customer' &&
        (!customerId || j.ownerId === customerId) &&
        j.status === 'completed' &&
        !j.cancel,
    )
    .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0))

  const complaintMap = new Map()
  for (const c of Array.isArray(complaints) ? complaints : []) {
    if (!c?.jobId) continue
    if (c.raisedByRole !== 'customer') continue
    if (customerId && c.raisedById !== customerId) continue
    const list = complaintMap.get(c.jobId) || []
    list.push(c)
    complaintMap.set(c.jobId, list)
  }

  const eligible = []
  const expired = []

  for (const job of completed) {
    const svc = getServiceById(job.serviceId)
    const elapsedDays =
      typeof job.completedAt === 'number' && Number.isFinite(job.completedAt)
        ? Math.max(0, Math.floor((now - job.completedAt) / DAY_MS))
        : null
    const remainingDays =
      elapsedDays !== null ? Math.max(0, warrantyDays - elapsedDays) : null
    const entry = {
      job,
      serviceName: svc?.name || job.serviceId,
      taskLabel: job.taskLabel || svc?.name || 'Service visit',
      completedDate: formatComplaintDate(job.completedAt) || job.scheduledDate || '',
      remainingDays,
      relatedComplaints: complaintMap.get(job.id) || [],
    }
    if (remainingDays !== null && remainingDays > 0) {
      eligible.push(entry)
    } else {
      expired.push(entry)
    }
  }

  return { eligible, expired }
}
