// Pure conversational engine for OniT Assist.
// Connects strictly to existing shared state, catalog, dispatch, warranty, and booking logic.
// Never mutates state directly — returns structured action cards that invoke validated AppContext actions.

import {
  areas,
  availableSlots,
  getServiceById,
  pins,
  serviceCatalog,
  slots,
  visitDate,
  warrantyDays,
} from '../data/catalog.js'
import { COMPANY_FACTS } from '../data/company.js'
import { checkProviderEligibility, searchPublicTechnicians } from './dispatch.js'
import { mergeAssistantContext } from './assistantContext.js'
import { detectIntentAndEntities } from './assistantIntents.js'
import { classifyOemWarranty, computeTicketTat } from './oemAnalytics.js'
import { computeInvoiceSummary, enrichCorporateInvoices } from './corporateInvoices.js'
import { computeKycSummary } from './providerKyc.js'
import { formatInr } from './providerEarnings.js'
import { toLocalDateKey } from './providerJobs.js'
import {
  selectAddressesForCustomer,
  selectComplaintsForSession,
  selectCustomersForClient,
  selectEarningsForSession,
  selectInvoicesForSession,
  selectJobsForSession,
  selectReviewsForSession,
  selectSitesForClient,
} from './workflow.js'

const DAY_MS = 86400000

const DEFAULT_QUICK_REPLIES = [
  'Find a service',
  'Check availability',
  'Track my booking',
  'Contact support',
]

const CUSTOMER_QUICK_REPLIES = [
  'Book a service',
  'Track my booking',
  'Manage saved addresses',
  'Raise a complaint',
]

const CLIENT_QUICK_REPLIES = [
  'Create a service request',
  'Track active requests',
  'Upload bulk bookings',
  'View invoices and payments',
]

const OEM_QUICK_REPLIES = [
  'Create a service ticket',
  'Check warranty status',
  'View overdue tickets',
  'Manage technician allocation',
]

const PROVIDER_QUICK_REPLIES = [
  'View new job requests',
  "Check today's schedule",
  'View earnings',
  'Check KYC status',
]

const ACTIVE_STATUS_SET = new Set(['requested', 'under_review', 'assigned', 'accepted', 'in_progress'])

export function getQuickRepliesForRole(role) {
  if (role === 'customer') return CUSTOMER_QUICK_REPLIES
  if (role === 'client') return CLIENT_QUICK_REPLIES
  if (role === 'oem') return OEM_QUICK_REPLIES
  if (role === 'provider') return PROVIDER_QUICK_REPLIES
  return DEFAULT_QUICK_REPLIES
}

export function getRoleDisplayName(session, state) {
  if (!session) return ''
  if (session.role === 'client') {
    const client = state?.corporateClients?.find((c) => c.id === session.userId)
    return client?.companyName || session.name || ''
  }
  if (session.role === 'oem') {
    const oem = state?.oemCompanies?.find((o) => o.id === session.userId)
    return oem?.companyName || session.name || ''
  }
  if (session.role === 'provider') {
    const provider = state?.serviceProviders?.find((p) => p.id === session.userId)
    return (provider?.name || session.name || '').trim()
  }
  const customer = state?.customers?.find((c) => c.id === session.userId)
  return (customer?.name || session.name || '').trim()
}

function customerBookingsForSession(state, session) {
  if (!session || session.role !== 'customer') return []
  return state.jobs
    .filter((j) => j.ownerRole === 'customer' && j.ownerId === session.userId)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
}

function findCustomerBooking(jobs, refOrId) {
  if (!refOrId) return null
  const needle = String(refOrId).toLowerCase()
  return (
    jobs.find(
      (j) =>
        j.id.toLowerCase() === needle ||
        j.ref.toLowerCase() === needle ||
        j.ref.endsWith('-' + needle) ||
        j.id.endsWith('-' + needle),
    ) || null
  )
}

function buildEligibleTechs(state, serviceId, pincode) {
  const areaEntry = state.pincodeCoverage.find((p) => p.pincode === pincode && p.active)
  if (!areaEntry) return { covered: false, areaName: '', technicians: [] }

  const publicMatches = searchPublicTechnicians(state.serviceProviders, {
    serviceId: serviceId || undefined,
    pincode,
    availability: 'available',
  })

  // Filter strictly by live eligibility & capacity if a service is selected
  const technicians = serviceId
    ? publicMatches.filter((pub) => {
        const full = state.serviceProviders.find((p) => p.id === pub.id)
        if (!full) return false
        return checkProviderEligibility(
          full,
          { serviceId, pincode, areaIndex: areaEntry.areaIndex, rejectedByProviderIds: [] },
          state.jobs,
        ).eligible
      })
    : publicMatches

  return {
    covered: true,
    areaName: areaEntry.areaName,
    areaIndex: areaEntry.areaIndex,
    technicians,
  }
}

function mapCatalogSummary() {
  return serviceCatalog.map((s) => ({
    id: s.id,
    name: s.name,
    startingPrice:
      Number.isFinite(s.startingPrice)
        ? s.startingPrice
        : Math.min(...(s.tasks || []).map((t) => t.price)),
  }))
}

export function buildWelcomeMessage(session, state = null) {
  const role = session?.role || ''
  const fullName = getRoleDisplayName(session, state)
  const firstName = fullName.split(/\s+/)[0] || ''

  if (role === 'customer') {
    return {
      id: 'welcome',
      role: 'assistant',
      intent: 'greeting',
      text: firstName
        ? `Hi ${firstName}! How can I help you today?`
        : 'Hi! How can I help you today?',
      quickReplies: CUSTOMER_QUICK_REPLIES,
      cards: [],
    }
  }

  if (role === 'client') {
    return {
      id: 'welcome',
      role: 'assistant',
      intent: 'greeting',
      text: fullName
        ? `Welcome back, ${fullName}! Need help managing your service requests?`
        : 'Welcome back! Need help managing your service requests?',
      quickReplies: CLIENT_QUICK_REPLIES,
      cards: [],
    }
  }

  if (role === 'oem') {
    return {
      id: 'welcome',
      role: 'assistant',
      intent: 'greeting',
      text: fullName
        ? `Hi ${fullName}! How can I help with your products and service tickets?`
        : 'How can I help with your products and service tickets?',
      quickReplies: OEM_QUICK_REPLIES,
      cards: [],
    }
  }

  if (role === 'provider') {
    return {
      id: 'welcome',
      role: 'assistant',
      intent: 'greeting',
      text: firstName
        ? `Hi ${firstName}! Need help with your jobs or earnings?`
        : 'Need help with your jobs or earnings?',
      quickReplies: PROVIDER_QUICK_REPLIES,
      cards: [],
    }
  }

  return {
    id: 'welcome',
    role: 'assistant',
    intent: 'greeting',
    text: 'Welcome to OniT Assist! How can I help you today?',
    quickReplies: DEFAULT_QUICK_REPLIES,
    cards: [],
  }
}

export function buildRescheduleOptions(now = new Date()) {
  return [0, 1, 2]
    .map((dayOffset) => {
      const validSlotIdxs = availableSlots(dayOffset, now)
      return {
        dayOffset,
        dateLabel: visitDate(dayOffset, now),
        slots: validSlotIdxs.map((idx) => ({ index: idx, label: slots[idx] })),
      }
    })
    .filter((d) => d.slots.length > 0)
}

function processClientMessage({ intent, entities, context, state, session, portalScope, now }) {
  const clientId = session.userId
  const client = (state.corporateClients || []).find((c) => c.id === clientId) || null
  const sites = selectSitesForClient(state, clientId)
  const siteIdFilter =
    portalScope?.role === 'client' &&
    portalScope?.userId === clientId &&
    portalScope?.siteId &&
    portalScope.siteId !== 'all'
      ? portalScope.siteId
      : 'all'
  const selectedSite = siteIdFilter !== 'all' ? sites.find((s) => s.id === siteIdFilter) || null : null
  const scopeTag = selectedSite ? ` (${selectedSite.label})` : ''

  const allJobs = selectJobsForSession(state, session)
  const scopedJobs = siteIdFilter === 'all' ? allJobs : allJobs.filter((j) => j.siteId === siteIdFilter)
  const activeJobs = scopedJobs.filter((j) => ACTIVE_STATUS_SET.has(j.status))
  const unassignedJobs = activeJobs.filter((j) => !j.assignedProviderId)
  const clientInvoices = selectInvoicesForSession(state, session)
  const clientComplaints = selectComplaintsForSession(state, session)
  const enrichedInvoices = enrichCorporateInvoices({
    invoices: clientInvoices,
    jobs: allJobs,
    selectedSiteId: siteIdFilter,
    now,
  })
  const invoiceSummary = computeInvoiceSummary(enrichedInvoices)
  const activePinCount = (state.pincodeCoverage || []).filter((p) => p.active).length

  if (intent === 'greeting') {
    const companyName = client?.companyName || session.name || ''
    return {
      intent,
      text: companyName
        ? `Welcome back, ${companyName}! Need help managing your service requests${scopeTag}?`
        : 'Welcome back! Need help managing your service requests?',
      cards: [],
      quickReplies: CLIENT_QUICK_REPLIES,
      context: mergeAssistantContext(context, { lastIntent: intent, pendingAction: '', unknownStreak: 0 }),
    }
  }

  if (intent === 'client_create_request') {
    return {
      intent,
      text: `Ready to raise a new service request${scopeTag}. Open the request form or jump to Service Requests.`,
      cards: [
        {
          type: 'role_nav',
          title: 'Create a service request',
          stats: [
            { label: 'Active requests', value: activeJobs.length },
            { label: 'Registered sites', value: sites.filter((s) => !s.archived).length },
          ],
          actions: [
            { label: 'Create request', portalAction: { role: 'client', action: 'new_request' }, primary: true },
            { label: 'Service Requests', to: '/client/tickets' },
          ],
        },
      ],
      quickReplies: ['Track active requests', 'Upload bulk bookings', 'Check service coverage'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'client_active_requests') {
    return {
      intent,
      text: `You currently have ${activeJobs.length} active service request${activeJobs.length === 1 ? '' : 's'}${scopeTag} (${unassignedJobs.length} unassigned).`,
      cards: [
        {
          type: 'role_nav',
          title: `Active service requests${scopeTag}`,
          stats: [
            { label: 'Active', value: activeJobs.length },
            { label: 'Unassigned', value: unassignedJobs.length },
            { label: 'Total requests', value: scopedJobs.length },
          ],
          actions: [
            { label: 'Open Service Requests', to: '/client/tickets', primary: true },
            { label: 'Create request', portalAction: { role: 'client', action: 'new_request' } },
          ],
        },
      ],
      quickReplies: ['View invoices and payments', 'Upload bulk bookings', 'Check service coverage'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'client_bulk_booking') {
    return {
      intent,
      text: 'Upload multiple service requests at once from the Bulk Booking workspace using the CSV template.',
      cards: [
        {
          type: 'role_nav',
          title: 'Bulk Booking',
          stats: [
            { label: 'Active sites', value: sites.filter((s) => !s.archived).length },
          ],
          actions: [
            { label: 'Open Bulk Booking', to: '/client/bulk-booking', primary: true },
            { label: 'Service Requests', to: '/client/tickets' },
          ],
        },
      ],
      quickReplies: ['Create a service request', 'Check service coverage', 'Track active requests'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'client_coverage') {
    return {
      intent,
      text: entities.pincode
        ? `Open Service Coverage to verify eligibility for PIN ${entities.pincode} across ${activePinCount} active demo area${activePinCount === 1 ? '' : 's'}.`
        : `Currently ${activePinCount} active demo PIN area${activePinCount === 1 ? '' : 's'} are available in Service Coverage.`,
      cards: [
        {
          type: 'role_nav',
          title: 'PIN code service coverage',
          stats: [
            { label: 'Active areas', value: activePinCount },
            { label: 'Active sites', value: sites.filter((s) => !s.archived).length },
          ],
          actions: [
            { label: 'Check service coverage', to: '/client/coverage', primary: true },
            { label: 'Sites & Customers', to: '/client/sites' },
          ],
        },
      ],
      quickReplies: ['Create a service request', 'Track active requests', 'View invoices and payments'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'client_invoices') {
    const outstanding = invoiceSummary.totalOutstanding || 0
    return {
      intent,
      text: `You have ${formatInr(outstanding)} outstanding${scopeTag} across ${invoiceSummary.unpaidCount + invoiceSummary.overdueCount} unpaid/overdue invoice${invoiceSummary.unpaidCount + invoiceSummary.overdueCount === 1 ? '' : 's'}.`,
      cards: [
        {
          type: 'role_nav',
          title: `Invoices & payments${scopeTag}`,
          stats: [
            { label: 'Outstanding', value: formatInr(outstanding) },
            { label: 'Overdue', value: invoiceSummary.overdueCount },
            { label: 'Paid', value: invoiceSummary.paidCount },
          ],
          actions: [
            { label: 'View Invoices', to: '/client/invoices', primary: true },
            { label: 'Reports', to: '/client/reports' },
          ],
        },
      ],
      quickReplies: ['Track active requests', 'Create a service request', 'Check service coverage'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'client_complaints') {
    const scopedJobIds = new Set(scopedJobs.map((j) => j.id))
    const scopedComplaints = siteIdFilter === 'all'
      ? clientComplaints
      : clientComplaints.filter((c) => scopedJobIds.has(c.jobId))
    const openComplaints = scopedComplaints.filter((c) => c.status !== 'resolved' && c.status !== 'closed').length
    return {
      intent,
      text: `There ${openComplaints === 1 ? 'is' : 'are'} ${openComplaints} unresolved complaint${openComplaints === 1 ? '' : 's'}${scopeTag}.`,
      cards: [
        {
          type: 'role_nav',
          title: `Complaints${scopeTag}`,
          stats: [
            { label: 'Unresolved', value: openComplaints },
            { label: 'Total logged', value: scopedComplaints.length },
          ],
          actions: [
            { label: 'Open Complaints', to: '/client/complaints', primary: true },
            { label: 'Service Requests', to: '/client/tickets' },
          ],
        },
      ],
      quickReplies: ['Track active requests', 'View invoices and payments', 'Create a service request'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'client_sites') {
    const activeSitesCount = sites.filter((s) => !s.archived).length
    const customerCount = selectCustomersForClient(state, clientId).length
    return {
      intent,
      text: `You manage ${activeSitesCount} active site${activeSitesCount === 1 ? '' : 's'} and ${customerCount} customer record${customerCount === 1 ? '' : 's'}.`,
      cards: [
        {
          type: 'role_nav',
          title: 'Sites & Customers',
          stats: [
            { label: 'Active sites', value: activeSitesCount },
            { label: 'Customers', value: customerCount },
          ],
          actions: [
            { label: 'Manage Sites & Customers', to: '/client/sites', primary: true },
            { label: 'Check coverage', to: '/client/coverage' },
          ],
        },
      ],
      quickReplies: ['Create a service request', 'Check service coverage', 'Track active requests'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'client_reports') {
    return {
      intent,
      text: `View service demand, resolution times, and category performance${scopeTag} in Reports.`,
      cards: [
        {
          type: 'role_nav',
          title: 'Reports & Analytics',
          stats: [
            { label: 'Requests in scope', value: scopedJobs.length },
            { label: 'Active', value: activeJobs.length },
          ],
          actions: [
            { label: 'Open Reports', to: '/client/reports', primary: true },
            { label: 'View Invoices', to: '/client/invoices' },
          ],
        },
      ],
      quickReplies: ['View invoices and payments', 'Track active requests', 'Create a service request'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'human_support') {
    return {
      intent,
      text: 'Here are OniT’s verified support options. You can also manage corporate escalations under Complaints.',
      cards: [
        {
          type: 'support',
          phoneDisplay: COMPANY_FACTS.phoneDisplay,
          phoneHref: COMPANY_FACTS.phoneHref,
          email: COMPANY_FACTS.email,
          address: COMPANY_FACTS.address,
          isCustomer: false,
        },
      ],
      quickReplies: ['Track active requests', 'View invoices and payments', 'Create a service request'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  return {
    intent: 'unknown',
    text: 'I can help you create service requests, track active jobs, upload bulk bookings, check coverage, or review invoices.',
    cards: [
      {
        type: 'role_nav',
        title: 'Corporate quick links',
        stats: [],
        actions: [
          { label: 'Service Requests', to: '/client/tickets', primary: true },
          { label: 'Invoices', to: '/client/invoices' },
          { label: 'Service Coverage', to: '/client/coverage' },
        ],
      },
    ],
    quickReplies: CLIENT_QUICK_REPLIES,
    context: mergeAssistantContext(context, { lastIntent: 'unknown', unknownStreak: (context.unknownStreak || 0) + 1 }),
  }
}

function processOemMessage({ intent, entities, context, state, session, portalScope, now }) {
  const oemId = session.userId
  const oem = (state.oemCompanies || []).find((o) => o.id === oemId) || null
  const categoryFilter =
    portalScope?.role === 'oem' &&
    portalScope?.userId === oemId &&
    portalScope?.category &&
    portalScope.category !== 'all'
      ? portalScope.category
      : 'all'
  const categoryName = categoryFilter !== 'all' ? getServiceById(categoryFilter)?.name || categoryFilter : ''
  const scopeTag = categoryName ? ` (${categoryName})` : ''

  const allJobs = selectJobsForSession(state, session)
  const scopedJobs = categoryFilter === 'all' ? allJobs : allJobs.filter((j) => j.serviceId === categoryFilter)
  const activeJobs = scopedJobs.filter((j) => ACTIVE_STATUS_SET.has(j.status))
  const unassignedJobs = activeJobs.filter((j) => !j.assignedProviderId)

  const products = (state.products || []).filter((p) => p.oemId === oemId && !p.archived)
  const scopedProducts = categoryFilter === 'all' ? products : products.filter((p) => p.serviceId === categoryFilter)
  const productIds = new Set(scopedProducts.map((p) => p.id))
  const spareParts = (state.spareParts || []).filter((sp) => productIds.has(sp.productId))
  const partsUsage = (state.partsUsage || []).filter(
    (u) => u.oemId === oemId && (categoryFilter === 'all' || productIds.has(u.productId)),
  )

  const warrantyCounts = { in_warranty: 0, out_of_warranty: 0, pending_verification: 0 }
  let overdueCount = 0
  let atRiskCount = 0
  for (const job of scopedJobs) {
    const bucket = classifyOemWarranty(job)
    if (bucket in warrantyCounts) warrantyCounts[bucket] += 1
    const tat = computeTicketTat(job, now)
    if (tat.state === 'overdue') overdueCount += 1
    else if (tat.state === 'at_risk') atRiskCount += 1
  }

  if (intent === 'greeting') {
    const oemName = oem?.companyName || session.name || ''
    return {
      intent,
      text: oemName
        ? `Hi ${oemName}! How can I help with your products and service tickets${scopeTag}?`
        : 'How can I help with your products and service tickets?',
      cards: [],
      quickReplies: OEM_QUICK_REPLIES,
      context: mergeAssistantContext(context, { lastIntent: intent, pendingAction: '', unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_create_ticket') {
    return {
      intent,
      text: `Ready to create a product service ticket${scopeTag}. Open the ticket wizard or review existing Service Tickets.`,
      cards: [
        {
          type: 'role_nav',
          title: 'Create a service ticket',
          stats: [
            { label: 'Active products', value: scopedProducts.length },
            { label: 'Open tickets', value: activeJobs.length },
          ],
          actions: [
            { label: 'Create Ticket', portalAction: { role: 'oem', action: 'create_ticket' }, primary: true },
            { label: 'Service Tickets', to: '/oem/tickets' },
          ],
        },
      ],
      quickReplies: ['Check warranty status', 'View overdue tickets', 'Manage technician allocation'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_warranty') {
    return {
      intent,
      text: `Here is the warranty classification snapshot${scopeTag}: ${warrantyCounts.in_warranty} in warranty, ${warrantyCounts.pending_verification} pending verification, and ${warrantyCounts.out_of_warranty} out of warranty.`,
      cards: [
        {
          type: 'role_nav',
          title: `Warranty status${scopeTag}`,
          stats: [
            { label: 'In warranty', value: warrantyCounts.in_warranty },
            { label: 'Pending verify', value: warrantyCounts.pending_verification },
            { label: 'Expired', value: warrantyCounts.out_of_warranty },
          ],
          actions: [
            { label: 'Open Warranty Management', to: '/oem/warranty', primary: true },
            { label: 'Service Tickets', to: '/oem/tickets' },
          ],
        },
      ],
      quickReplies: ['View overdue tickets', 'Manage technician allocation', 'Check spare parts and materials'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_overdue') {
    return {
      intent,
      text: `TAT monitoring${scopeTag} shows ${overdueCount} overdue ticket${overdueCount === 1 ? '' : 's'} and ${atRiskCount} approaching deadline.`,
      cards: [
        {
          type: 'role_nav',
          title: `TAT monitoring${scopeTag}`,
          stats: [
            { label: 'Overdue', value: overdueCount },
            { label: 'At risk', value: atRiskCount },
            { label: 'Active tickets', value: activeJobs.length },
          ],
          actions: [
            { label: 'View TAT Monitoring', to: '/oem/tat', primary: true },
            { label: 'Technician Allocation', to: '/oem/allocation' },
          ],
        },
      ],
      quickReplies: ['Manage technician allocation', 'Check warranty status', 'Create a service ticket'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_allocation') {
    return {
      intent,
      text: `There ${unassignedJobs.length === 1 ? 'is' : 'are'} ${unassignedJobs.length} active ticket${unassignedJobs.length === 1 ? '' : 's'}${scopeTag} awaiting technician assignment.`,
      cards: [
        {
          type: 'role_nav',
          title: `Technician allocation${scopeTag}`,
          stats: [
            { label: 'Unassigned', value: unassignedJobs.length },
            { label: 'Active tickets', value: activeJobs.length },
          ],
          actions: [
            { label: 'Open Technician Allocation', to: '/oem/allocation', primary: true },
            { label: 'Service Coverage', to: '/oem/coverage' },
          ],
        },
      ],
      quickReplies: ['View overdue tickets', 'Check spare parts and materials', 'Create a service ticket'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_parts') {
    return {
      intent,
      text: `Tracking ${spareParts.length} compatible spare part${spareParts.length === 1 ? '' : 's'} and ${partsUsage.length} consumption record${partsUsage.length === 1 ? '' : 's'}${scopeTag}.`,
      cards: [
        {
          type: 'role_nav',
          title: `Parts & materials${scopeTag}`,
          stats: [
            { label: 'Spare parts', value: spareParts.length },
            { label: 'Usage records', value: partsUsage.length },
          ],
          actions: [
            { label: 'Open Parts & Materials', to: '/oem/parts', primary: true },
            { label: 'Products', to: '/oem/products' },
          ],
        },
      ],
      quickReplies: ['Check warranty status', 'View overdue tickets', 'Create a service ticket'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_invoices') {
    const oemInvoices = selectInvoicesForSession(state, session)
    const scopedJobIds = new Set(scopedJobs.map((j) => j.id))
    const scopedInvoices =
      categoryFilter === 'all' ? oemInvoices : oemInvoices.filter((inv) => scopedJobIds.has(inv.jobId))
    const unpaid = scopedInvoices.filter((inv) => inv.status !== 'paid' && inv.status !== 'void')
    const outstanding = unpaid.reduce((sum, inv) => sum + Math.max(0, Number(inv.balanceDue ?? inv.total ?? 0) || 0), 0)
    return {
      intent,
      text: `Found ${unpaid.length} unpaid/overdue OEM invoice${unpaid.length === 1 ? '' : 's'}${scopeTag} totaling ${formatInr(outstanding)}.`,
      cards: [
        {
          type: 'role_nav',
          title: `Invoices & payments${scopeTag}`,
          stats: [
            { label: 'Outstanding', value: formatInr(outstanding) },
            { label: 'Open invoices', value: unpaid.length },
          ],
          actions: [
            { label: 'Open Invoices', to: '/oem/invoices', primary: true },
            { label: 'MIS Reports', to: '/oem/reports' },
          ],
        },
      ],
      quickReplies: ['Check spare parts and materials', 'View overdue tickets', 'Check warranty status'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_coverage') {
    const activeAreas = (state.pincodeCoverage || []).filter((p) => p.active).length
    return {
      intent,
      text: entities.pincode
        ? `Check product category support and eligible technicians for PIN ${entities.pincode} in Service Coverage.`
        : `Review product eligibility across ${activeAreas} active demo PIN area${activeAreas === 1 ? '' : 's'}.`,
      cards: [
        {
          type: 'role_nav',
          title: 'Service Coverage',
          stats: [{ label: 'Active areas', value: activeAreas }],
          actions: [
            { label: 'Open Service Coverage', to: '/oem/coverage', primary: true },
            { label: 'Technician Allocation', to: '/oem/allocation' },
          ],
        },
      ],
      quickReplies: ['Manage technician allocation', 'Create a service ticket', 'Check warranty status'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_products') {
    return {
      intent,
      text: `You have ${scopedProducts.length} active registered product model${scopedProducts.length === 1 ? '' : 's'}${scopeTag}.`,
      cards: [
        {
          type: 'role_nav',
          title: `Product catalogue${scopeTag}`,
          stats: [
            { label: 'Models', value: scopedProducts.length },
            { label: 'Compatible parts', value: spareParts.length },
          ],
          actions: [
            { label: 'Open Products', to: '/oem/products', primary: true },
            { label: 'Parts & Materials', to: '/oem/parts' },
          ],
        },
      ],
      quickReplies: ['Create a service ticket', 'Check warranty status', 'Check spare parts and materials'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_bulk_tickets') {
    return {
      intent,
      text: 'Upload multiple product service tickets together in the Bulk Tickets workspace.',
      cards: [
        {
          type: 'role_nav',
          title: 'Bulk Tickets',
          stats: [{ label: 'Active models', value: scopedProducts.length }],
          actions: [
            { label: 'Open Bulk Tickets', to: '/oem/bulk-tickets', primary: true },
            { label: 'Service Tickets', to: '/oem/tickets' },
          ],
        },
      ],
      quickReplies: ['Create a service ticket', 'View overdue tickets', 'Manage technician allocation'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_reports') {
    return {
      intent,
      text: `Explore service volumes, warranty breakdown, TAT performance, and parts spend${scopeTag} in MIS Reports.`,
      cards: [
        {
          type: 'role_nav',
          title: 'MIS Reports',
          stats: [
            { label: 'Tickets in scope', value: scopedJobs.length },
            { label: 'Overdue', value: overdueCount },
          ],
          actions: [
            { label: 'Open MIS Reports', to: '/oem/reports', primary: true },
            { label: 'Invoices', to: '/oem/invoices' },
          ],
        },
      ],
      quickReplies: ['View overdue tickets', 'Check warranty status', 'Check spare parts and materials'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'oem_tickets') {
    return {
      intent,
      text: `You have ${activeJobs.length} active ticket${activeJobs.length === 1 ? '' : 's'}${scopeTag} (${unassignedJobs.length} unassigned, ${overdueCount} overdue).`,
      cards: [
        {
          type: 'role_nav',
          title: `Service Tickets${scopeTag}`,
          stats: [
            { label: 'Active', value: activeJobs.length },
            { label: 'Unassigned', value: unassignedJobs.length },
            { label: 'Overdue', value: overdueCount },
          ],
          actions: [
            { label: 'Open Service Tickets', to: '/oem/tickets', primary: true },
            { label: 'Create Ticket', portalAction: { role: 'oem', action: 'create_ticket' } },
          ],
        },
      ],
      quickReplies: ['Check warranty status', 'View overdue tickets', 'Manage technician allocation'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'human_support') {
    return {
      intent,
      text: 'Here are OniT’s verified support contact details.',
      cards: [
        {
          type: 'support',
          phoneDisplay: COMPANY_FACTS.phoneDisplay,
          phoneHref: COMPANY_FACTS.phoneHref,
          email: COMPANY_FACTS.email,
          address: COMPANY_FACTS.address,
          isCustomer: false,
        },
      ],
      quickReplies: OEM_QUICK_REPLIES,
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  return {
    intent: 'unknown',
    text: 'I can help create OEM tickets, check warranty status, flag overdue TAT tickets, allocate technicians, or review spare parts.',
    cards: [
      {
        type: 'role_nav',
        title: 'OEM quick links',
        stats: [],
        actions: [
          { label: 'Service Tickets', to: '/oem/tickets', primary: true },
          { label: 'Warranty', to: '/oem/warranty' },
          { label: 'TAT Monitoring', to: '/oem/tat' },
        ],
      },
    ],
    quickReplies: OEM_QUICK_REPLIES,
    context: mergeAssistantContext(context, { lastIntent: 'unknown', unknownStreak: (context.unknownStreak || 0) + 1 }),
  }
}

function processProviderMessage({ intent, context, state, session, now }) {
  const providerId = session.userId
  const provider = (state.serviceProviders || []).find((p) => p.id === providerId) || null
  const firstName = (provider?.name || session.name || '').trim().split(/\s+/)[0] || ''

  const allAssignedJobs = (state.jobs || []).filter((j) => j.assignedProviderId === providerId)
  const pendingRequests = allAssignedJobs.filter((j) => j.status === 'assigned')
  const activeJobs = allAssignedJobs.filter((j) => ['accepted', 'in_progress'].includes(j.status))
  const todayKey = toLocalDateKey(now)
  const todayJobs = activeJobs.filter((j) => {
    if (typeof j.scheduledAt === 'number' && Number.isFinite(j.scheduledAt)) {
      return toLocalDateKey(j.scheduledAt) === todayKey
    }
    return false
  })

  const myEarnings = selectEarningsForSession(state, session)
  const settledTotal = myEarnings
    .filter((e) => e.status === 'settled')
    .reduce((sum, e) => sum + (Number(e.payoutAmount) || 0), 0)
  const pendingTotal = myEarnings
    .filter((e) => e.status !== 'settled')
    .reduce((sum, e) => sum + (Number(e.payoutAmount) || 0), 0)

  const kycSummary = computeKycSummary(provider?.kyc)
  const skillCount = Array.isArray(provider?.skills) ? provider.skills.length : 0
  const areaCount = Array.isArray(provider?.pincodes) ? provider.pincodes.length : 0

  if (intent === 'greeting') {
    return {
      intent,
      text: firstName
        ? `Hi ${firstName}! Need help with your jobs or earnings?`
        : 'Need help with your jobs or earnings?',
      cards: [],
      quickReplies: PROVIDER_QUICK_REPLIES,
      context: mergeAssistantContext(context, { lastIntent: intent, pendingAction: '', unknownStreak: 0 }),
    }
  }

  if (intent === 'provider_requests') {
    return {
      intent,
      text:
        pendingRequests.length > 0
          ? `You have ${pendingRequests.length} new job request${pendingRequests.length === 1 ? '' : 's'} waiting for your response.`
          : 'You have no new job requests right now.',
      cards: [
        {
          type: 'role_nav',
          title: 'Job Requests',
          stats: [
            { label: 'Pending requests', value: pendingRequests.length },
            { label: 'Active jobs', value: activeJobs.length },
          ],
          actions: [
            { label: 'View Job Requests', to: '/provider/requests', primary: true },
            { label: 'My Jobs', to: '/provider/jobs' },
          ],
        },
      ],
      quickReplies: ["Check today's schedule", 'View earnings', 'Check KYC status'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'provider_schedule') {
    return {
      intent,
      text:
        todayJobs.length > 0
          ? `You have ${todayJobs.length} scheduled job${todayJobs.length === 1 ? '' : 's'} today and ${activeJobs.length} active job${activeJobs.length === 1 ? '' : 's'} overall.`
          : `No jobs are specifically dated for today. You have ${activeJobs.length} active job${activeJobs.length === 1 ? '' : 's'} in My Jobs.`,
      cards: [
        {
          type: 'role_nav',
          title: "Today's schedule",
          stats: [
            { label: 'Today', value: todayJobs.length },
            { label: 'Active jobs', value: activeJobs.length },
            { label: 'New requests', value: pendingRequests.length },
          ],
          actions: [
            { label: 'Open My Jobs', to: '/provider/jobs', primary: true },
            { label: 'Job Requests', to: '/provider/requests' },
          ],
        },
      ],
      quickReplies: ['View new job requests', 'View earnings', 'Manage skills and service areas'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'provider_earnings') {
    return {
      intent,
      text: `Your settled demo payouts total ${formatInr(settledTotal)}${pendingTotal > 0 ? ` with ${formatInr(pendingTotal)} pending payout` : ''}.`,
      cards: [
        {
          type: 'role_nav',
          title: 'Earnings & Payments',
          stats: [
            { label: 'Settled', value: formatInr(settledTotal) },
            { label: 'Pending', value: formatInr(pendingTotal) },
          ],
          actions: [
            { label: 'View Earnings', to: '/provider/earnings', primary: true },
            { label: 'My Jobs', to: '/provider/jobs' },
          ],
        },
      ],
      quickReplies: ['View new job requests', "Check today's schedule", 'Check KYC status'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'provider_kyc') {
    return {
      intent,
      text: `KYC status: ${kycSummary.verifiedCount} of ${kycSummary.total} documents verified (${kycSummary.submittedCount} submitted, ${kycSummary.awaitingCount} awaiting review).`,
      cards: [
        {
          type: 'role_nav',
          title: 'KYC & Documents',
          stats: [
            { label: 'Verified', value: `${kycSummary.verifiedCount}/${kycSummary.total}` },
            { label: 'Submitted', value: `${kycSummary.submittedCount}/${kycSummary.total}` },
          ],
          actions: [
            { label: 'Open KYC & Documents', to: '/provider/kyc', primary: true },
            { label: 'My Profile', to: '/provider/profile' },
          ],
        },
      ],
      quickReplies: ['View earnings', 'Manage skills and service areas', 'View new job requests'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'provider_skills_areas') {
    return {
      intent,
      text: `Your profile currently covers ${skillCount} service skill${skillCount === 1 ? '' : 's'} across ${areaCount} active PIN code${areaCount === 1 ? '' : 's'}.`,
      cards: [
        {
          type: 'role_nav',
          title: 'Skills & Service Areas',
          stats: [
            { label: 'Skills', value: skillCount },
            { label: 'Service areas', value: areaCount },
          ],
          actions: [
            { label: 'Manage Skills', to: '/provider/skills', primary: true },
            { label: 'Service Areas', to: '/provider/areas' },
          ],
        },
      ],
      quickReplies: ['View new job requests', 'Check KYC status', 'View earnings'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'provider_reviews') {
    const myReviews = selectReviewsForSession(state, session).filter((r) => !r.status || r.status === 'published')
    return {
      intent,
      text: `You have ${myReviews.length} published customer review${myReviews.length === 1 ? '' : 's'}.`,
      cards: [
        {
          type: 'role_nav',
          title: 'Ratings & Reviews',
          stats: [{ label: 'Published reviews', value: myReviews.length }],
          actions: [
            { label: 'View Ratings & Reviews', to: '/provider/reviews', primary: true },
            { label: 'My Profile', to: '/provider/profile' },
          ],
        },
      ],
      quickReplies: ['View earnings', "Check today's schedule", 'View new job requests'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'provider_profile') {
    return {
      intent,
      text: 'Update your personal details, bio, avatar, and review profile completeness in My Profile.',
      cards: [
        {
          type: 'role_nav',
          title: 'My Profile',
          stats: [
            { label: 'Skills', value: skillCount },
            { label: 'Service areas', value: areaCount },
          ],
          actions: [
            { label: 'Open My Profile', to: '/provider/profile', primary: true },
            { label: 'KYC & Documents', to: '/provider/kyc' },
          ],
        },
      ],
      quickReplies: ['Check KYC status', 'Manage skills and service areas', 'View earnings'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  if (intent === 'provider_support') {
    return {
      intent,
      text: 'Need help with a job, payout, or document? Open Partner Support to raise or track a request.',
      cards: [
        {
          type: 'role_nav',
          title: 'Partner Support',
          stats: [],
          actions: [
            { label: 'Open Support', to: '/provider/support', primary: true },
            { label: 'KYC & Documents', to: '/provider/kyc' },
          ],
        },
      ],
      quickReplies: ['View new job requests', 'View earnings', 'Check KYC status'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  return {
    intent: 'unknown',
    text: 'I can help you check new job requests, review your schedule, view earnings, check KYC status, or manage skills and service areas.',
    cards: [
      {
        type: 'role_nav',
        title: 'Partner quick links',
        stats: [],
        actions: [
          { label: 'Job Requests', to: '/provider/requests', primary: true },
          { label: 'My Jobs', to: '/provider/jobs' },
          { label: 'Earnings', to: '/provider/earnings' },
        ],
      },
    ],
    quickReplies: PROVIDER_QUICK_REPLIES,
    context: mergeAssistantContext(context, { lastIntent: 'unknown', unknownStreak: (context.unknownStreak || 0) + 1 }),
  }
}

export function processAssistantMessage({
  text,
  context,
  state,
  session,
  portalScope = null,
  now = Date.now(),
}) {
  const role = session?.role || ''
  const { intent, entities, ambiguous } = detectIntentAndEntities(text, context, role)

  // Dedicated role-isolated assistant flows for B2B Client, OEM, and Service Provider
  if (role === 'client') {
    return processClientMessage({ intent, entities, context, state, session, portalScope, now })
  }
  if (role === 'oem') {
    return processOemMessage({ intent, entities, context, state, session, portalScope, now })
  }
  if (role === 'provider') {
    return processProviderMessage({ intent, context, state, session, now })
  }

  const resolvedServiceId = entities.serviceId || context.serviceId || ''
  const resolvedPin = entities.pincode || context.pincode || ''
  const resolvedTaskIdx = entities.serviceId ? entities.taskIndex : (context.taskIndex || 0)

  const custJobs = customerBookingsForSession(state, session)
  const activeCustJobs = custJobs.filter(
    (j) => !['completed', 'cancelled'].includes(j.status),
  )
  const completedCustJobs = custJobs.filter((j) => j.status === 'completed')

  // Customer saved addresses
  if (intent === 'customer_addresses' && session?.role === 'customer') {
    const savedAddresses = selectAddressesForCustomer(state, session.userId)
    return {
      intent,
      text:
        savedAddresses.length > 0
          ? `You have ${savedAddresses.length} saved address${savedAddresses.length === 1 ? '' : 'es'}. Manage or update your default address below.`
          : 'You have no saved addresses yet. Add one to speed up future bookings.',
      cards: [
        {
          type: 'role_nav',
          title: 'Saved Addresses',
          stats: [{ label: 'Saved addresses', value: savedAddresses.length }],
          actions: [
            { label: 'Manage Saved Addresses', to: '/customer/addresses', primary: true },
            { label: 'My Profile', to: '/customer/profile' },
          ],
        },
      ],
      quickReplies: CUSTOMER_QUICK_REPLIES,
      context: mergeAssistantContext(context, { lastIntent: intent, pendingAction: '', unknownStreak: 0 }),
    }
  }

  // Greeting
  if (intent === 'greeting') {
    return {
      intent,
      text:
        session?.role === 'customer'
          ? `Hi ${(session.name || '').split(/\s+/)[0]}! Tell me what needs fixing, a PIN code to check, or ask about your bookings.`
          : 'Hello! Tell me what service you need, share a 6-digit PIN code, or ask about pricing and support.',
      cards: [],
      quickReplies: getQuickRepliesForRole(role),
      context: mergeAssistantContext(context, { lastIntent: intent, pendingAction: '', unknownStreak: 0 }),
    }
  }

  // Company / service catalog info
  if (intent === 'company_information') {
    return {
      intent,
      text: `${COMPANY_FACTS.originStory} We currently list ${serviceCatalog.length} service categories across active demo areas: ${pins.join(', ')}.`,
      cards: [
        {
          type: 'catalog_info',
          categories: mapCatalogSummary(),
        },
      ],
      quickReplies: ['Find a service', 'Check availability', 'Contact support'],
      context: mergeAssistantContext(context, { lastIntent: intent, pendingAction: '', unknownStreak: 0 }),
    }
  }

  // Specific AC gas refill query (never show unrelated AC cleaning/install charges as gas refill cost)
  if (intent === 'ac_gas_refill') {
    const svc = getServiceById('ac-services')
    const coolingCheck = svc?.tasks?.find((t) => t.id === 'ac-cooling') || svc?.tasks?.[0]
    return {
      intent,
      text: 'Gas refill pricing depends on the AC type, refrigerant and quantity required. A technician can confirm the final cost after inspection.',
      cards: svc
        ? [
            {
              type: 'service',
              serviceId: svc.id,
              name: svc.name,
              tasks: coolingCheck ? [coolingCheck] : [],
              selectedTaskIndex: 0,
              pincode: resolvedPin,
              issueText: entities.original,
            },
          ]
        : [],
      quickReplies: ['Book service', 'Check availability', 'Contact support'],
      context: mergeAssistantContext(context, {
        serviceId: 'ac-services',
        taskIndex: 0,
        lastIntent: intent,
        unknownStreak: 0,
      }),
    }
  }

  // Pricing
  if (intent === 'pricing') {
    if (resolvedServiceId) {
      const svc = getServiceById(resolvedServiceId)
      return {
        intent,
        text: `Here are the sample visit charges for ${svc.name}. Additional spare parts or labour are quoted only after inspection.`,
        cards: [
          {
            type: 'service',
            serviceId: svc.id,
            name: svc.name,
            tasks: svc.tasks,
            selectedTaskIndex: resolvedTaskIdx,
            pincode: resolvedPin,
            issueText: entities.original,
          },
        ],
        quickReplies: ['Check availability', 'Book service'],
        context: mergeAssistantContext(context, {
          serviceId: svc.id,
          taskIndex: resolvedTaskIdx,
          lastIntent: intent,
          unknownStreak: 0,
        }),
      }
    }
    return {
      intent,
      text: 'Sample starting charges across all 9 categories are listed below. Ask about any specific service for task-level estimates.',
      cards: [
        {
          type: 'catalog_info',
          categories: mapCatalogSummary(),
        },
      ],
      quickReplies: ['AC repair', 'Plumber', 'Electrician'],
      context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
    }
  }

  // Human support handoff
  if (intent === 'human_support') {
    return {
      intent,
      text: 'Here are OniT’s verified support options. In this frontend prototype, no live chat queue or wait time is simulated.',
      cards: [
        {
          type: 'support',
          phoneDisplay: COMPANY_FACTS.phoneDisplay,
          phoneHref: COMPANY_FACTS.phoneHref,
          email: COMPANY_FACTS.email,
          address: COMPANY_FACTS.address,
          isCustomer: session?.role === 'customer',
        },
      ],
      quickReplies: ['Track my booking', 'Find a service'],
      context: mergeAssistantContext(context, { lastIntent: intent, pendingAction: '', unknownStreak: 0 }),
    }
  }

  // Availability & PIN discovery
  if (intent === 'availability_check') {
    if (!entities.pincode && !resolvedPin) {
      return {
        intent,
        text: resolvedServiceId
          ? `Which 6-digit PIN code should I check for ${getServiceById(resolvedServiceId)?.name}?`
          : 'Please share a 6-digit PIN code (for example 201014, 201309, or 201010) to check availability.',
        cards: [],
        quickReplies: pins.map((p) => (resolvedServiceId ? p : `Check ${p}`)),
        context: mergeAssistantContext(context, {
          serviceId: resolvedServiceId,
          pendingAction: 'await_pin',
          lastIntent: intent,
          unknownStreak: 0,
        }),
      }
    }

    const pinToCheck = entities.pincode || resolvedPin
    const areaCheck = buildEligibleTechs(state, resolvedServiceId, pinToCheck)
    if (!areaCheck.covered) {
      return {
        intent,
        text: `PIN ${pinToCheck} is not currently covered in our active demo areas. Active demo PIN codes are ${pins.join(', ')}.`,
        cards: [
          {
            type: 'unsupported_pin',
            pincode: pinToCheck,
            supportedPins: pins.map((p, idx) => ({ pin: p, area: areas[idx] })),
          },
        ],
        quickReplies: ['201014', '201309', '201010', 'Contact support'],
        context: mergeAssistantContext(context, {
          pincode: '',
          pendingAction: 'await_pin',
          lastIntent: intent,
          unknownStreak: 0,
        }),
      }
    }

    if (!resolvedServiceId) {
      return {
        intent,
        text: `${areaCheck.areaName} (${pinToCheck}) is covered with ${areaCheck.technicians.length} available demo professional${areaCheck.technicians.length === 1 ? '' : 's'}. Which service do you need?`,
        cards: [
          {
            type: 'catalog_info',
            categories: mapCatalogSummary(),
          },
        ],
        quickReplies: ['AC repair', 'Plumber', 'Electrician', 'RO service'],
        context: mergeAssistantContext(context, {
          pincode: pinToCheck,
          pendingAction: 'await_service',
          lastIntent: intent,
          unknownStreak: 0,
        }),
      }
    }

    const svc = getServiceById(resolvedServiceId)
    return {
      intent,
      text:
        areaCheck.technicians.length > 0
          ? `Found ${areaCheck.technicians.length} eligible ${svc.name} professional${areaCheck.technicians.length === 1 ? '' : 's'} available in ${areaCheck.areaName} (${pinToCheck}) (sample data).`
          : `All ${svc.name} technicians in ${areaCheck.areaName} (${pinToCheck}) are currently unavailable or at capacity. You can still submit a request for manual assignment.`,
      cards: [
        {
          type: 'professionals',
          serviceId: svc.id,
          serviceName: svc.name,
          pincode: pinToCheck,
          areaName: areaCheck.areaName,
          areaIndex: areaCheck.areaIndex,
          technicians: areaCheck.technicians,
          issueText: context.issueText || entities.original,
        },
      ],
      quickReplies: ['Book service', 'Change area', 'Contact support'],
      context: mergeAssistantContext(context, {
        serviceId: svc.id,
        pincode: pinToCheck,
        pendingAction: '',
        lastIntent: intent,
        unknownStreak: 0,
      }),
    }
  }

  // Service discovery or booking request
  if (intent === 'service_discovery' || intent === 'booking_request') {
    if (ambiguous || !entities.serviceId) {
      return {
        intent: 'service_discovery',
        text: 'Which service category matches what you need?',
        cards: [],
        quickReplies: ['AC Services', 'Plumber', 'Electrician', 'RO Services', 'Carpenter', 'CCTV'],
        context: mergeAssistantContext(context, {
          pendingAction: 'await_service',
          lastIntent: 'service_discovery',
          unknownStreak: 0,
        }),
      }
    }
    const svc = getServiceById(entities.serviceId)
    const issueText = entities.original
    return {
      intent,
      text: `Got it — ${svc.name} (${svc.tasks[entities.taskIndex]?.name || svc.tasks[0]?.name}). You can check available professionals or open the booking wizard directly.`,
      cards: [
        {
          type: 'service',
          serviceId: svc.id,
          name: svc.name,
          tasks: svc.tasks,
          selectedTaskIndex: entities.taskIndex,
          pincode: resolvedPin,
          issueText,
          requestedDateOffset: entities.relativeDateOffset,
        },
      ],
      quickReplies: resolvedPin ? ['Check availability', 'Contact support'] : ['Check 201014', 'Check 201309', 'Check 201010'],
      context: mergeAssistantContext(context, {
        serviceId: svc.id,
        taskIndex: entities.taskIndex,
        pincode: resolvedPin,
        requestedDateOffset: entities.relativeDateOffset,
        issueText,
        pendingAction: '',
        lastIntent: intent,
        unknownStreak: 0,
      }),
    }
  }

  // Repeat issue & warranty check (strictly customer 30-day repeat window, distinct from OEM product warranty)
  if (intent === 'repeat_issue' || intent === 'warranty_check') {
    if (session?.role !== 'customer') {
      return {
        intent,
        text: 'Sign in with a demo customer account so I can check your completed visits and 30-day sample review window. For manufacturer product warranties, open the OEM portal.',
        cards: [{ type: 'auth_required', target: '/login/customer' }],
        quickReplies: ['Find a service', 'Contact support'],
        context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
      }
    }

    const matchingCompleted = completedCustJobs.filter((j) =>
      resolvedServiceId ? j.serviceId === resolvedServiceId : true,
    )
    const prior = matchingCompleted[0] || null
    if (!prior) {
      return {
        intent,
        text: resolvedServiceId
          ? `I didn’t find a completed ${getServiceById(resolvedServiceId)?.name} visit on your account. You can book a new inspection or reach support for manual help.`
          : 'I didn’t find any completed visits on your account yet. Book a service or contact support for manual assistance.',
        cards: resolvedServiceId
          ? [
              {
                type: 'service',
                serviceId: resolvedServiceId,
                name: getServiceById(resolvedServiceId)?.name,
                tasks: getServiceById(resolvedServiceId)?.tasks || [],
                selectedTaskIndex: 0,
                pincode: resolvedPin,
                issueText: entities.original,
              },
            ]
          : [],
        quickReplies: ['Find a service', 'Contact support'],
        context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
      }
    }

    const daysRemaining = prior.completedAt
      ? Math.max(0, warrantyDays - Math.floor((now - prior.completedAt) / DAY_MS))
      : 0
    const eligible = daysRemaining > 0
    return {
      intent,
      text: eligible
        ? `I found your completed ${getServiceById(prior.serviceId)?.name} visit #${prior.ref}. You have ${daysRemaining} days remaining in the ${warrantyDays}-day sample review window. Support confirms final eligibility — free repair is never guaranteed automatically.`
        : `Your completed ${getServiceById(prior.serviceId)?.name} visit #${prior.ref} is outside the ${warrantyDays}-day sample review window. You can request a manual review or book a new service.`,
      cards: [
        {
          type: 'warranty',
          job: prior,
          serviceName: getServiceById(prior.serviceId)?.name || prior.serviceId,
          daysRemaining,
          eligible,
          completedLabel: prior.completedAt
            ? new Date(prior.completedAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : prior.scheduledDate,
        },
      ],
      quickReplies: ['Contact support', 'Track my booking'],
      context: mergeAssistantContext(context, {
        serviceId: prior.serviceId,
        bookingId: prior.id,
        lastIntent: intent,
        unknownStreak: 0,
      }),
    }
  }

  // Booking status
  if (intent === 'booking_status') {
    if (session?.role !== 'customer') {
      return {
        intent,
        text: 'Sign in with a demo customer account to view your bookings and live status updates.',
        cards: [{ type: 'auth_required', target: '/login/customer' }],
        quickReplies: ['Find a service', 'Contact support'],
        context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
      }
    }

    if (entities.bookingRef) {
      const match = findCustomerBooking(custJobs, entities.bookingRef)
      if (!match) {
        return {
          intent,
          text: `I couldn’t find booking "${entities.bookingRef}" on your account. I can only display bookings owned by the signed-in customer.`,
          cards: [],
          quickReplies: ['Track my booking', 'Contact support'],
          context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
        }
      }
      return {
        intent,
        text: `Here is the latest recorded status for #${match.ref}. No live GPS or arrival time estimates are simulated.`,
        cards: [
          {
            type: 'booking',
            job: match,
            serviceName: getServiceById(match.serviceId)?.name || match.serviceId,
            providerName: match.assignedProviderId
              ? state.serviceProviders.find((p) => p.id === match.assignedProviderId)?.name || 'Assigned'
              : 'Awaiting assignment',
          },
        ],
        quickReplies: ['Reschedule booking', 'Cancel booking', 'Contact support'],
        context: mergeAssistantContext(context, { bookingId: match.id, lastIntent: intent, unknownStreak: 0 }),
      }
    }

    if (activeCustJobs.length === 0) {
      return {
        intent,
        text: custJobs.length
          ? 'You have no active bookings right now. Here is your most recent completed booking.'
          : 'You don’t have any bookings yet. Would you like to book a service?',
        cards: custJobs[0]
          ? [
              {
                type: 'booking',
                job: custJobs[0],
                serviceName: getServiceById(custJobs[0].serviceId)?.name || custJobs[0].serviceId,
                providerName: custJobs[0].assignedProviderId
                  ? state.serviceProviders.find((p) => p.id === custJobs[0].assignedProviderId)?.name || 'Assigned'
                  : 'Unassigned',
              },
            ]
          : [],
        quickReplies: ['Find a service', 'Report repeat issue'],
        context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
      }
    }

    return {
      intent,
      text:
        activeCustJobs.length === 1
          ? `Here is your active booking #${activeCustJobs[0].ref}.`
          : `You have ${activeCustJobs.length} active bookings. Select one to track or update:`,
      cards: activeCustJobs.map((job) => ({
        type: 'booking',
        job,
        serviceName: getServiceById(job.serviceId)?.name || job.serviceId,
        providerName: job.assignedProviderId
          ? state.serviceProviders.find((p) => p.id === job.assignedProviderId)?.name || 'Assigned'
          : 'Awaiting assignment',
      })),
      quickReplies: ['Reschedule booking', 'Cancel booking'],
      context: mergeAssistantContext(context, {
        bookingId: activeCustJobs[0].id,
        lastIntent: intent,
        unknownStreak: 0,
      }),
    }
  }

  // Cancel booking — ALWAYS requires explicit confirmation card (never cancels on text alone!)
  if (intent === 'cancel_booking') {
    if (session?.role !== 'customer') {
      return {
        intent,
        text: 'Please sign in as a demo customer to manage or cancel bookings.',
        cards: [{ type: 'auth_required', target: '/login/customer' }],
        quickReplies: ['Contact support'],
        context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
      }
    }
    const target =
      (entities.bookingRef && findCustomerBooking(activeCustJobs, entities.bookingRef)) ||
      (activeCustJobs.length === 1 ? activeCustJobs[0] : null)

    if (!target) {
      if (activeCustJobs.length > 1) {
        return {
          intent,
          text: 'Which active booking would you like to cancel? Confirm before any change is applied.',
          cards: activeCustJobs.map((j) => ({
            type: 'cancel_confirm',
            job: j,
            serviceName: getServiceById(j.serviceId)?.name || j.serviceId,
          })),
          quickReplies: ['Keep booking', 'Track my booking'],
          context: mergeAssistantContext(context, { pendingAction: 'cancel_confirm', lastIntent: intent, unknownStreak: 0 }),
        }
      }
      return {
        intent,
        text: 'You have no active bookings eligible for cancellation.',
        cards: [],
        quickReplies: ['Track my booking', 'Find a service'],
        context: mergeAssistantContext(context, { pendingAction: '', lastIntent: intent, unknownStreak: 0 }),
      }
    }

    return {
      intent,
      text: `Please confirm whether you want to cancel #${target.ref}. Nothing has been cancelled yet.`,
      cards: [
        {
          type: 'cancel_confirm',
          job: target,
          serviceName: getServiceById(target.serviceId)?.name || target.serviceId,
        },
      ],
      quickReplies: ['Track my booking'],
      context: mergeAssistantContext(context, {
        bookingId: target.id,
        pendingAction: 'cancel_confirm',
        lastIntent: intent,
        unknownStreak: 0,
      }),
    }
  }

  // Reschedule booking — valid future slots + explicit confirmation
  if (intent === 'reschedule_booking') {
    if (session?.role !== 'customer') {
      return {
        intent,
        text: 'Please sign in as a demo customer to reschedule an appointment.',
        cards: [{ type: 'auth_required', target: '/login/customer' }],
        quickReplies: ['Contact support'],
        context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
      }
    }
    const target =
      (entities.bookingRef && findCustomerBooking(activeCustJobs, entities.bookingRef)) ||
      activeCustJobs[0] ||
      null
    if (!target) {
      return {
        intent,
        text: 'There are no active bookings available to reschedule right now.',
        cards: [],
        quickReplies: ['Find a service', 'Track my booking'],
        context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
      }
    }
    const options = buildRescheduleOptions(new Date(now))
    return {
      intent,
      text: `Choose a new valid date and slot for #${target.ref} (${getServiceById(target.serviceId)?.name}). Confirmation is required before updating.`,
      cards: [
        {
          type: 'reschedule',
          job: target,
          serviceName: getServiceById(target.serviceId)?.name || target.serviceId,
          options,
        },
      ],
      quickReplies: ['Track my booking'],
      context: mergeAssistantContext(context, {
        bookingId: target.id,
        pendingAction: 'reschedule_select',
        lastIntent: intent,
        unknownStreak: 0,
      }),
    }
  }

  // Guided complaint registration
  if (intent === 'complaint') {
    if (session?.role !== 'customer') {
      return {
        intent,
        text: 'Sign in with a demo customer account to register a complaint against a booking, or use Contact Us.',
        cards: [{ type: 'auth_required', target: '/login/customer' }],
        quickReplies: ['Contact support'],
        context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
      }
    }
    if (!custJobs.length) {
      return {
        intent,
        text: 'There are no bookings on your account yet to attach a complaint. Contact support directly for help.',
        cards: [
          {
            type: 'support',
            phoneDisplay: COMPANY_FACTS.phoneDisplay,
            phoneHref: COMPANY_FACTS.phoneHref,
            email: COMPANY_FACTS.email,
            address: COMPANY_FACTS.address,
            isCustomer: true,
          },
        ],
        quickReplies: ['Find a service'],
        context: mergeAssistantContext(context, { lastIntent: intent, unknownStreak: 0 }),
      }
    }
    const preselected =
      (entities.bookingRef && findCustomerBooking(custJobs, entities.bookingRef)) || custJobs[0]
    return {
      intent,
      text: 'Complete and confirm the complaint details below. It will be saved through OniT’s shared complaint workflow.',
      cards: [
        {
          type: 'complaint_form',
          bookings: custJobs.map((j) => ({
            id: j.id,
            ref: j.ref,
            serviceName: getServiceById(j.serviceId)?.name || j.serviceId,
            taskLabel: j.taskLabel,
          })),
          defaultJobId: preselected.id,
        },
      ],
      quickReplies: ['Contact support', 'Track my booking'],
      context: mergeAssistantContext(context, {
        bookingId: preselected.id,
        pendingAction: 'complaint_flow',
        lastIntent: intent,
        unknownStreak: 0,
      }),
    }
  }

  // Unknown fallback (never traps user in repetitive clarification loop)
  const nextStreak = (context.unknownStreak || 0) + 1
  return {
    intent: 'unknown',
    text:
      nextStreak >= 2
        ? 'I still couldn’t match that request. Browse our 9 service categories directly or reach support.'
        : 'I couldn’t identify the service you need. Would you like to browse services or contact support?',
    cards: [
      {
        type: 'fallback',
        showCatalogLink: true,
      },
    ],
    quickReplies: ['Find a service', 'Check availability', 'Track my booking', 'Contact support'],
    context: mergeAssistantContext(context, {
      pendingAction: '',
      lastIntent: 'unknown',
      unknownStreak: nextStreak,
    }),
  }
}
