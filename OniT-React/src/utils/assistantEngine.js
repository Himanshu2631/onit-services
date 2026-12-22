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

const DAY_MS = 86400000

const DEFAULT_QUICK_REPLIES = [
  'Find a service',
  'Check availability',
  'Track my booking',
  'Reschedule booking',
  'Report repeat issue',
  'Contact support',
]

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

export function buildWelcomeMessage(session) {
  const isCust = session?.role === 'customer'
  const firstName = isCust ? (session.name || '').split(/\s+/)[0] : ''
  return {
    id: 'welcome',
    role: 'assistant',
    intent: 'greeting',
    text: firstName
      ? `Hi ${firstName}! How can I help you today?`
      : 'Welcome to OniT Assist! How can I help you today?',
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

export function processAssistantMessage({
  text,
  context,
  state,
  session,
  now = Date.now(),
}) {
  const { intent, entities, ambiguous } = detectIntentAndEntities(text, context)
  const resolvedServiceId = entities.serviceId || context.serviceId || ''
  const resolvedPin = entities.pincode || context.pincode || ''
  const resolvedTaskIdx = entities.serviceId ? entities.taskIndex : (context.taskIndex || 0)

  const custJobs = customerBookingsForSession(state, session)
  const activeCustJobs = custJobs.filter(
    (j) => !['completed', 'cancelled'].includes(j.status),
  )
  const completedCustJobs = custJobs.filter((j) => j.status === 'completed')

  // Greeting
  if (intent === 'greeting') {
    return {
      intent,
      text:
        session?.role === 'customer'
          ? `Hi ${(session.name || '').split(/\s+/)[0]}! Tell me what needs fixing, a PIN code to check, or ask about your bookings.`
          : 'Hello! Tell me what service you need, share a 6-digit PIN code, or ask about pricing and support.',
      cards: [],
      quickReplies: DEFAULT_QUICK_REPLIES,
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
