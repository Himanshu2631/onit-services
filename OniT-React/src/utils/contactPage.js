// Pure configuration, validation, and state helpers for the public /contact experience.
// Reuses centralized serviceCatalog, OEM product categories, auth validators, and coverage data.
// Enquiry drafts live in temporary React state only — never persisted to localStorage.

import { serviceCatalog } from '../data/catalog.js'
import { products as oemProducts } from '../data/mockData.js'
import { cleanMobile, validateBusinessEmail, validateIndianMobile } from './auth.js'
import { getEligibleProviders } from './servicesPage.js'

export const CONTACT_MAX_MESSAGE = 600

export const CONTACT_ROLE_IDS = Object.freeze({
  CUSTOMER: 'customer',
  BUSINESS: 'business',
  OEM: 'oem',
  PARTNER: 'partner',
})

// Derive OEM product categories from existing catalog/products (no hardcoded duplicate list)
export function getOemCategoryOptions(productList = oemProducts, catalog = serviceCatalog) {
  const names = []
  const seen = new Set()
  for (const prod of Array.isArray(productList) ? productList : []) {
    const svc = catalog.find((s) => s.id === prod?.serviceId)
    if (svc && !seen.has(svc.name)) {
      seen.add(svc.name)
      names.push(svc.name)
    }
  }
  if (!names.length) {
    return ['AC Services', 'RO Services', 'Kitchen Appliances', 'CCTV', 'Other']
  }
  return [...names, 'Other']
}

// Derive Partner expertise options from existing serviceCatalog
export function getPartnerExpertiseOptions(catalog = serviceCatalog) {
  return catalog.map((s) => s.name)
}

export const CONTACT_ROLES = Object.freeze([
  {
    id: CONTACT_ROLE_IDS.CUSTOMER,
    tabLabel: 'Customer Support',
    shortLabel: 'Customer support',
    icon: 'Headset',
    heading: 'How can we help?',
    subheading: 'Check an existing visit or tell us what went wrong.',
    messagePlaceholder: 'Tell us about your service or include a demo booking ID…',
    fields: [
      {
        name: 'name',
        label: 'Name',
        type: 'text',
        placeholder: 'Priya Sharma',
        required: true,
        maxLength: 90,
      },
      {
        name: 'topic',
        label: 'Enquiry topic',
        type: 'select',
        options: [
          'Existing booking',
          'Reschedule or cancel',
          'Report a recurring issue',
          'Pricing enquiry',
          'General assistance',
        ],
        required: true,
      },
    ],
  },
  {
    id: CONTACT_ROLE_IDS.BUSINESS,
    tabLabel: 'Business Enquiry',
    shortLabel: 'Business enquiry',
    icon: 'Building2',
    heading: 'Plan service across your sites',
    subheading: 'Tell us where your team needs maintenance or installation support.',
    messagePlaceholder: 'Which locations and services do you need help with?',
    fields: [
      {
        name: 'contactPerson',
        label: 'Contact person',
        type: 'text',
        placeholder: 'Aarav Mehta',
        required: true,
        maxLength: 90,
      },
      {
        name: 'companyName',
        label: 'Company name',
        type: 'text',
        placeholder: 'Northgate Workspace',
        required: true,
        maxLength: 90,
      },
      {
        name: 'workEmail',
        label: 'Work email',
        type: 'email',
        placeholder: 'team@example.com',
        required: true,
        maxLength: 100,
      },
      {
        name: 'mobile',
        label: 'Mobile number',
        type: 'tel',
        placeholder: '9000000000',
        required: true,
        maxLength: 10,
      },
      {
        name: 'locations',
        label: 'Number of locations',
        type: 'number',
        placeholder: '3',
        required: true,
        min: 1,
        max: 100000,
      },
      {
        name: 'requirement',
        label: 'Service requirement',
        type: 'select',
        options: [
          'Corporate maintenance',
          'Bulk installations',
          'Multi-site repairs',
          'Other',
        ],
        required: true,
      },
    ],
  },
  {
    id: CONTACT_ROLE_IDS.OEM,
    tabLabel: 'OEM Support',
    shortLabel: 'OEM support',
    icon: 'Factory',
    heading: 'Coordinate after-sales support',
    subheading: 'Share a product or warranty enquiry with the service team.',
    messagePlaceholder: 'Describe the product issue and any relevant service history…',
    fields: [
      {
        name: 'brandName',
        label: 'Brand or manufacturer',
        type: 'text',
        placeholder: 'Breezeline Appliances',
        required: true,
        maxLength: 90,
      },
      {
        name: 'contactPerson',
        label: 'Contact person',
        type: 'text',
        placeholder: 'Ananya Rao',
        required: true,
        maxLength: 90,
      },
      {
        name: 'productCategory',
        label: 'Product category',
        type: 'select',
        options: getOemCategoryOptions(),
        required: true,
      },
      {
        name: 'requestType',
        label: 'Request type',
        type: 'select',
        options: [
          'Warranty assessment',
          'Installation',
          'Repair coordination',
          'Parts support',
        ],
        required: true,
      },
      {
        name: 'serviceLocation',
        label: 'Service location',
        type: 'text',
        placeholder: 'Indirapuram, Ghaziabad',
        required: true,
        maxLength: 90,
      },
      {
        name: 'workEmail',
        label: 'Work email',
        type: 'email',
        placeholder: 'service@example.com',
        required: true,
        maxLength: 100,
      },
    ],
  },
  {
    id: CONTACT_ROLE_IDS.PARTNER,
    tabLabel: 'Become a Partner',
    shortLabel: 'Become a partner',
    icon: 'Wrench',
    heading: 'Work with OniT',
    subheading: 'Tell us about your skills and the area you work in.',
    messagePlaceholder: 'Tell us about the kind of jobs you handle…',
    fields: [
      {
        name: 'fullName',
        label: 'Full name',
        type: 'text',
        placeholder: 'Ravi Kumar',
        required: true,
        maxLength: 90,
      },
      {
        name: 'mobile',
        label: 'Mobile number',
        type: 'tel',
        placeholder: '9000000000',
        required: true,
        maxLength: 10,
      },
      {
        name: 'city',
        label: 'City',
        type: 'text',
        placeholder: 'Ghaziabad',
        required: true,
        maxLength: 60,
      },
      {
        name: 'pincode',
        label: 'PIN code',
        type: 'pin',
        placeholder: '201014',
        required: true,
        maxLength: 6,
      },
      {
        name: 'expertise',
        label: 'Professional expertise',
        type: 'select',
        options: getPartnerExpertiseOptions(),
        required: true,
      },
      {
        name: 'years',
        label: 'Years of experience',
        type: 'number',
        placeholder: '4',
        required: true,
        min: 0,
        max: 80,
      },
    ],
  },
])

// Contextual FAQ answers adapted directly from OniT-Contact-Preview.html
export const CONTACT_FAQS = Object.freeze({
  [CONTACT_ROLE_IDS.CUSTOMER]: [
    {
      id: 'track-booking',
      icon: 'MapPin',
      q: 'How do I track my booking?',
      a: 'Sign in to the customer portal and choose My Bookings. Select an active visit and open Track service to follow each step.',
      action: { label: 'Track my booking', to: '/customer/track' },
    },
    {
      id: 'reschedule-appointment',
      icon: 'CalendarDays',
      q: 'Can I reschedule my appointment?',
      a: 'Open My Bookings and look for Reschedule on your visit. If that action is unavailable, you can review the visit details there.',
      action: { label: 'Manage bookings', to: '/customer/bookings' },
    },
    {
      id: 'issue-returns',
      icon: 'RefreshCcw',
      q: 'What if the issue returns?',
      a: 'Open the completed booking and select Report repeat issue where available. Support checks eligibility before confirming follow-up charges.',
      action: { label: 'Manage bookings', to: '/customer/bookings' },
    },
    {
      id: 'raise-complaint',
      icon: 'MessageSquareWarning',
      q: 'How do I raise a complaint?',
      a: 'Sign in to the Customer Dashboard and open Complaints to submit an issue linked to your active or completed booking.',
      action: { label: 'Raise a complaint', to: '/customer/complaints' },
    },
  ],
  [CONTACT_ROLE_IDS.BUSINESS]: [
    {
      id: 'multi-site-requests',
      icon: 'Building2',
      q: 'Can I create requests for several sites?',
      a: 'The corporate portal supports individual requests and bulk booking through CSV. Each site needs a valid service PIN.',
    },
    {
      id: 'open-tickets-by-site',
      icon: 'ClipboardList',
      q: 'How can I see open tickets for one office?',
      a: 'Choose the site in your corporate dashboard and filter Service Requests by status.',
    },
    {
      id: 'business-invoices',
      icon: 'Receipt',
      q: 'Where are invoices available?',
      a: 'Open Invoices & Payments in the corporate portal to review invoices and outstanding amounts.',
    },
  ],
  [CONTACT_ROLE_IDS.OEM]: [
    {
      id: 'warranty-info',
      icon: 'ShieldCheck',
      q: 'What information helps with warranty checks?',
      a: 'Include the model and purchase date when available. Missing purchase information may require manual verification.',
    },
    {
      id: 'warranty-coverage',
      icon: 'Wrench',
      q: 'Does warranty coverage guarantee a free repair?',
      a: 'Coverage alone does not confirm the cost of parts or labour. The applicable terms and inspection determine eligibility.',
    },
    {
      id: 'oem-tat',
      icon: 'Clock',
      q: 'Where can I track turnaround time?',
      a: 'The OEM portal includes TAT Monitoring for current tickets and completed visits. The demo uses illustrative targets.',
    },
  ],
  [CONTACT_ROLE_IDS.PARTNER]: [
    {
      id: 'express-interest',
      icon: 'BriefcaseBusiness',
      q: 'How do I express interest in joining?',
      a: 'Call or email OniT using the contact details on this page. This sample form cannot register a partner.',
    },
    {
      id: 'job-matching',
      icon: 'MapPin',
      q: 'How are jobs matched?',
      a: 'The demo considers service skills, PIN coverage, availability and current workload.',
    },
    {
      id: 'partner-availability',
      icon: 'CalendarDays',
      q: 'Can I choose my availability?',
      a: 'Use the professional dashboard to switch availability. Existing assignments remain visible while you are offline.',
    },
  ],
})

export function getRoleConfig(roleId) {
  return CONTACT_ROLES.find((r) => r.id === roleId) || CONTACT_ROLES[0]
}

export function createEmptyDraft(roleId) {
  const cfg = getRoleConfig(roleId)
  const draft = { message: '' }
  for (const field of cfg.fields) {
    draft[field.name] = field.type === 'select' ? field.options[0] : ''
  }
  return draft
}

export function createInitialDrafts() {
  return Object.fromEntries(CONTACT_ROLES.map((r) => [r.id, createEmptyDraft(r.id)]))
}

export function validateContactForm(roleId, draft = {}) {
  const cfg = getRoleConfig(roleId)
  const errors = {}

  for (const field of cfg.fields) {
    const raw = String(draft?.[field.name] ?? '')
    const trimmed = raw.trim()

    if (field.required && !trimmed) {
      errors[field.name] = `Enter ${field.label.toLowerCase()}.`
      continue
    }

    if (field.type === 'select') {
      if (!field.options.includes(trimmed)) {
        errors[field.name] = `Choose a valid ${field.label.toLowerCase()}.`
      }
      continue
    }

    if (field.type === 'email') {
      const emailErr = validateBusinessEmail(trimmed)
      if (emailErr) errors[field.name] = emailErr
      continue
    }

    if (field.type === 'tel') {
      const mobileErr = validateIndianMobile(cleanMobile(trimmed))
      if (mobileErr) errors[field.name] = mobileErr
      continue
    }

    if (field.type === 'pin') {
      if (!/^[1-9]\d{5}$/.test(trimmed)) {
        errors[field.name] = 'Enter a valid 6-digit PIN code.'
      }
      continue
    }

    if (field.type === 'number') {
      const num = Number(trimmed)
      const min = field.min ?? 0
      const max = field.max ?? Number.MAX_SAFE_INTEGER
      if (!Number.isFinite(num) || !Number.isInteger(num) || num < min || num > max) {
        errors[field.name] = `Enter a whole number between ${min} and ${max.toLocaleString('en-IN')}.`
      }
    }
  }

  const message = String(draft?.message ?? '').trim()
  if (!message) {
    errors.message = 'Enter a message describing your enquiry.'
  } else if (message.length > CONTACT_MAX_MESSAGE) {
    errors.message = `Keep your message under ${CONTACT_MAX_MESSAGE} characters.`
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function buildEnquirySummary(roleId, draft = {}) {
  const cfg = getRoleConfig(roleId)
  return [
    ...cfg.fields.map((field) => ({
      label: field.label,
      value: String(draft?.[field.name] ?? '').trim(),
    })),
    {
      label: 'Message',
      value: String(draft?.message ?? '').trim(),
    },
  ]
}

export function checkPincodeCoverage(rawPin, { pinCoverage = [], providers = [], jobs = [] } = {}) {
  const pin = String(rawPin || '').replace(/\D/g, '').slice(0, 6)
  if (!/^[1-9]\d{5}$/.test(pin)) {
    return {
      status: 'invalid',
      pin,
      message: 'Enter a valid 6-digit PIN code.',
      entry: null,
      eligibleCount: 0,
    }
  }

  const entry = (Array.isArray(pinCoverage) ? pinCoverage : []).find((p) => p.pincode === pin) || null
  if (!entry) {
    return {
      status: 'unsupported',
      pin,
      entry: null,
      eligibleCount: 0,
      message: `PIN ${pin} is outside demo service coverage.`,
    }
  }

  if (!entry.active) {
    return {
      status: 'pending',
      pin,
      entry,
      eligibleCount: 0,
      message: `Coverage pending · ${entry.areaName}, ${entry.city}`,
    }
  }

  const eligibleCount = getEligibleProviders({
    providers,
    jobs,
    pincode: entry.pincode,
    pinCoverage,
  }).length

  return {
    status: 'active',
    pin,
    entry,
    eligibleCount,
    message: `Active · ${entry.areaName}, ${entry.city}`,
  }
}

export function extractActiveCustomerBooking(jobs = [], session = null) {
  if (session?.role !== 'customer' || !session?.userId) return null
  const rank = { in_progress: 0, accepted: 1, assigned: 2, requested: 3, under_review: 4 }
  return (
    (Array.isArray(jobs) ? jobs : [])
      .filter(
        (j) =>
          j &&
          j.ownerId === session.userId &&
          !j.cancel &&
          j.status !== 'cancelled' &&
          j.status !== 'completed',
      )
      .sort((a, b) => (rank[a.status] ?? 9) - (rank[b.status] ?? 9))[0] || null
  )
}

export function extractEligibleCustomerBookings(jobs = [], session = null) {
  if (session?.role !== 'customer' || !session?.userId) return []
  return (Array.isArray(jobs) ? jobs : []).filter(
    (j) => j && j.ownerId === session.userId && !j.cancel && j.status !== 'cancelled',
  )
}
