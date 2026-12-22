// Centralized verified company information, vlog preview configuration,
// business solution summaries, and pure helpers for reviews & contact enquiries.
// All company facts match previously verified project sources — zero fabricated claims.

import { BRAND_CONTACT, BRAND_STATS } from './catalog.js'

// Historical company-provided marketing figures from the supplied legacy OniT website reference.
// Kept strictly separate from fictional prototype provider counts, demo PIN codes and localStorage records.
export const LEGACY_BUSINESS_STATS = Object.freeze([
  Object.freeze({
    id: 'customers',
    value: 10000,
    suffix: '+',
    label: 'Customers served',
    icon: 'Users',
  }),
  Object.freeze({
    id: 'professionals',
    value: 3000,
    suffix: '+',
    label: 'Certified professionals',
    icon: 'BadgeCheck',
  }),
  Object.freeze({
    id: 'pincodes',
    value: 600,
    suffix: '',
    label: 'Active PIN codes',
    icon: 'MapPin',
  }),
  Object.freeze({
    id: 'states',
    value: 17,
    suffix: '',
    label: 'States covered',
    icon: 'Map',
  }),
])

export const COMPANY_FACTS = Object.freeze({
  brandName: 'OniT Services',
  operator: 'ADA Enterprises',
  foundedYear: '2022',
  location: 'Indirapuram, Ghaziabad',
  address: BRAND_CONTACT.address,
  email: BRAND_CONTACT.email,
  phoneDisplay: BRAND_CONTACT.phoneDisplay,
  phoneHref: BRAND_CONTACT.phoneHref,
  partnerAppUrl: 'https://play.google.com/store/apps/details?id=com.onit.partners',
  linkedinUrl: 'https://in.linkedin.com/company/onitservices',
  websiteUrl: BRAND_STATS.sourceUrl,
  aboutUrl: BRAND_STATS.aboutUrl,
  originStory:
    'OniT began in 2022 with a small team helping households find reliable help at home. ADA Enterprises manages the service from Indirapuram, Ghaziabad.',
  expansionSummary:
    'Beyond home visits, independent professionals manage jobs through the OniT partner app, and manufacturers coordinate after-sales and warranty work through OniT’s service platform.',
  whatWeDo: [
    {
      title: 'Home repairs & maintenance',
      body: 'Repairs and inspections across electrical, plumbing, carpentry, AC, kitchen appliances and RO servicing.',
    },
    {
      title: 'Installations & setup',
      body: 'Fitting support for ACs, RO units, bathroom hardware, shelves, CCTV cameras and digital locks.',
    },
    {
      title: 'After-sales & warranty coordination',
      body: 'Helping brands log customer complaints, route repeat checks and track local service completion.',
    },
    {
      title: 'Appliance pickup & drop',
      body: 'Local pick & drop support connecting households with service centres where covered.',
    },
  ],
  audiences: [
    {
      id: 'customer',
      title: 'Individual customers',
      body: 'Book home services, choose a preferred slot, follow up on repeat issues and rate completed visits.',
      to: '/login/customer',
      cta: 'Customer demo',
    },
    {
      id: 'client',
      title: 'Corporate clients',
      body: 'Manage multi-site maintenance requests, log bulk service tickets and monitor resolution status.',
      to: '/login/client',
      cta: 'Client demo',
    },
    {
      id: 'oem',
      title: 'OEMs & manufacturers',
      body: 'Coordinate after-sales service, product warranty tickets and spare-part records from one place.',
      to: '/login/oem',
      cta: 'OEM demo',
    },
    {
      id: 'provider',
      title: 'Service professionals',
      body: 'Receive relevant job assignments, accept or decline requests, update status and track demo earnings.',
      to: '/login/provider',
      cta: 'Provider demo',
    },
  ],
})

export const BUSINESS_SOLUTIONS = Object.freeze([
  {
    id: 'client',
    title: 'Corporate Clients',
    points: [
      'Manage multiple locations',
      'Create bulk service requests',
      'Track service tickets',
    ],
    to: '/login/client',
    cta: 'Explore client portal',
  },
  {
    id: 'oem',
    title: 'OEMs & Manufacturers',
    points: [
      'Manage after-sales services',
      'Monitor product warranties',
      'Track turnaround times',
    ],
    to: '/login/oem',
    cta: 'Explore OEM portal',
  },
  {
    id: 'provider',
    title: 'Service Professionals',
    points: [
      'Receive relevant assignments',
      'Manage jobs and availability',
      'Track earnings',
    ],
    to: '/login/provider',
    cta: 'Explore provider portal',
  },
])

export const VLOG_CATEGORIES = Object.freeze([
  'All',
  'Booking',
  'Tracking',
  'Support',
  'Service tips',
  'Technician stories',
  'Customer awareness',
  'Company updates',
])

// Single configurable video dataset.
// Demonstration guides are silent 12-second UI walkthroughs built for the prototype (not official OniT videos).
// When approved company videos exist, add entries with youtubeEmbedUrl (e.g. "https://www.youtube-nocookie.com/embed/...")
// or videoSrc and set isDemo: false. No fabricated view counts, likes, or upload dates.
export const VLOG_ITEMS = Object.freeze([
  {
    id: 'booking',
    title: 'Book a home service',
    category: 'Booking',
    duration: '0:12',
    durationLabel: '12 seconds',
    description: 'From entering your PIN code to reviewing charges and confirming an appointment.',
    steps: [
      'Enter your PIN to see services available in your area.',
      'Choose the task that matches your issue.',
      'Review the time slot, address and estimate before confirming.',
    ],
    videoSrc: '/guide/0.mp4',
    poster: '/guide/0.webp',
    thumbArt: '/guide/0.webp',
    youtubeEmbedUrl: '',
    isDemo: true,
    silent: true,
    featured: true,
  },
  {
    id: 'tracking',
    title: 'Track a technician',
    category: 'Tracking',
    duration: '0:12',
    durationLabel: '12 seconds',
    description: 'Find out who is assigned to your visit and follow every status update clearly.',
    steps: [
      'Open My Bookings and choose your active visit.',
      'Select Track service to view the latest live status timeline.',
      'Use Get help on that booking if you need assistance.',
    ],
    videoSrc: '/guide/1.mp4',
    poster: '/guide/1.webp',
    thumbArt: '/guide/1.webp',
    youtubeEmbedUrl: '',
    isDemo: true,
    silent: true,
    featured: false,
  },
  {
    id: 'follow-up',
    title: 'Report a repeat issue',
    category: 'Support',
    duration: '0:12',
    durationLabel: '12 seconds',
    description: 'Link a recurring problem directly to the original completed visit for review.',
    steps: [
      'Find the completed visit inside My Bookings.',
      'Match the service and date, then select Report repeat issue.',
      'Describe what returned so support can review eligibility.',
    ],
    videoSrc: '/guide/2.mp4',
    poster: '/guide/2.webp',
    thumbArt: '/guide/2.webp',
    youtubeEmbedUrl: '',
    isDemo: true,
    silent: true,
    featured: false,
  },
])

export function isPlayableVlog(item) {
  if (!item) return false
  return Boolean(
    (typeof item.videoSrc === 'string' && item.videoSrc.trim()) ||
      (typeof item.youtubeEmbedUrl === 'string' && item.youtubeEmbedUrl.trim()),
  )
}

export function getAvailableVlogCategories(items = VLOG_ITEMS, categories = VLOG_CATEGORIES) {
  const playableCats = new Set(items.filter(isPlayableVlog).map((item) => item.category))
  return categories.filter((cat) => cat === 'All' || playableCats.has(cat))
}

export function resolveActiveVlog(items = VLOG_ITEMS, requestedId = '') {
  if (!Array.isArray(items) || items.length === 0) return null
  if (requestedId) {
    const matched = items.find((item) => item.id === requestedId)
    if (matched) return matched
  }
  return items.find((item) => item.featured) || items[0]
}

export function isEligibleForReview(job) {
  if (!job) return false
  if (job.cancel || job.status === 'cancelled') return false
  return Boolean(job.done || job.status === 'completed')
}

export function buildPendingReviewEntry({ job, stars, comment, now = Date.now() }) {
  if (!isEligibleForReview(job)) return null
  const trimmed = typeof comment === 'string' ? comment.trim().slice(0, 400) : ''
  if (!Number.isInteger(stars) || stars < 1 || stars > 5 || !trimmed) return null
  return {
    jobId: job.id,
    stars,
    comment: trimmed,
    source: 'demo',
    moderationStatus: 'pending_review',
    submittedAt: now,
  }
}

export function filterFeedbackItems({ items = [], category = 'All', query = '' }) {
  const q = query.trim().toLowerCase()
  return items.filter((item) => {
    if (category && category !== 'All' && item.service !== category) return false
    if (!q) return true
    return (
      (item.name || '').toLowerCase().includes(q) ||
      (item.service || '').toLowerCase().includes(q) ||
      (item.body || '').toLowerCase().includes(q)
    )
  })
}

export const ENQUIRY_CATEGORIES = Object.freeze([
  'Corporate maintenance',
  'OEM / Manufacturer warranty',
  'Service provider onboarding',
  'General question',
])

export function validateContactEnquiry({ category, message, senderLabel = '' }) {
  const errors = {}
  if (!category || !ENQUIRY_CATEGORIES.includes(category)) {
    errors.category = 'Choose an enquiry category.'
  }
  const cleanMessage = typeof message === 'string' ? message.trim() : ''
  if (cleanMessage.length < 10) {
    errors.message = 'Enter a short message (at least 10 characters).'
  } else if (cleanMessage.length > 600) {
    errors.message = 'Keep the message under 600 characters.'
  }
  if (typeof senderLabel === 'string' && senderLabel.trim().length > 80) {
    errors.senderLabel = 'Keep this label under 80 characters.'
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}
