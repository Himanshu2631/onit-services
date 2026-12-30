// Shared multi-role business workflow reducer, actions, and derived selectors.
// Pure functions — fully unit-testable in Node without React or DOM.

import {
  areas,
  getServiceById,
  pins,
  seed,
  serviceCatalog,
  warrantyDays,
} from '../data/catalog.js'
import { buildDemoSessionForRole, isSessionIdValidForRole } from './auth.js'
import { selectAutoAssignedProvider } from './scheduling.js'
import {
  corporateClients,
  customers,
  DEMO_SEED_VERSION,
  getDefaultDemoUser,
  initialClientSites,
  initialComplaints,
  initialEarnings,
  initialInvoices,
  initialJobs,
  initialNotifications,
  initialPartsUsage,
  initialProviderKyc,
  initialProviderSupport,
  initialRegisteredUnits,
  initialReviews,
  initialSavedAddresses,
  initialWarranties,
  oemCompanies,
  pincodeCoverage,
  products,
  serviceProviders,
  spareParts,
} from '../data/mockData.js'
import { checkProviderEligibility, rankEligibleProviders } from './dispatch.js'
import { validateCompletionOtp } from './providerAnalytics.js'
import { computeProviderPayout } from './providerEarnings.js'

const DAY_MS = 86400000

// Explicit job status transition state machine — prevents invalid jumps.
export const ALLOWED_TRANSITIONS = Object.freeze({
  requested: ['under_review', 'assigned', 'cancelled'],
  under_review: ['assigned', 'cancelled'],
  assigned: ['accepted', 'requested', 'cancelled'],
  accepted: ['in_progress', 'completed', 'requested', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
})

export function canTransition(fromStatus, toStatus) {
  return Boolean(ALLOWED_TRANSITIONS[fromStatus]?.includes(toStatus))
}

export function buildInitialPlatformState() {
  return {
    version: 2,
    demoSeedVersion: DEMO_SEED_VERSION,
    area: null,
    locationSelected: false,
    session: null, // { role, userId, name } — strictly demo frontend role switch
    legacyRecords: [],
    legacyReviews: {},
    customers,
    corporateClients,
    oemCompanies,
    serviceProviders,
    pincodeCoverage,
    products,
    registeredUnits: initialRegisteredUnits,
    partsUsage: initialPartsUsage,
    spareParts,
    jobs: initialJobs,
    warranties: initialWarranties,
    reviews: initialReviews,
    complaints: initialComplaints,
    invoices: initialInvoices,
    earnings: initialEarnings,
    notifications: initialNotifications,
    savedAddresses: initialSavedAddresses,
    clientSites: initialClientSites,
    clientCustomers: [],
    providerKyc: initialProviderKyc,
    providerSupport: initialProviderSupport,
    seenSubmissionKeys: [],
    seenBatchKeys: [],
    lastBatchResult: null,
    adminActivityLog: [],
    serviceConfigOverrides: {},
    adminRoleProfile: 'super_admin',
    counters: {
      job: 600,
      warranty: 800,
      review: 900,
      complaint: 1000,
      invoice: 2100,
      earning: 1200,
      notification: 1300,
      address: 200,
      site: 300,
      clientCustomer: 100,
      product: 550,
      partUsage: 250,
      support: 1450,
      activity: 1600,
    },
    lastError: null,
  }
}

function extractMaxNumericSuffix(list = [], prefix = '') {
  let max = 0
  const re = new RegExp(`^${prefix}-(\\d+)$`)
  for (const item of list) {
    const match = typeof item?.id === 'string' ? item.id.match(re) : null
    if (match) {
      const n = Number(match[1])
      if (Number.isFinite(n) && n > max) max = n
    }
  }
  return max
}

const COUNTER_COLLECTION_MAP = {
  job: ['jobs', 'job'],
  warranty: ['warranties', 'war'],
  review: ['reviews', 'rev'],
  complaint: ['complaints', 'cmp'],
  invoice: ['invoices', 'inv'],
  earning: ['earnings', 'earn'],
  notification: ['notifications', 'noti'],
  address: ['savedAddresses', 'addr'],
  site: ['clientSites', 'site'],
  clientCustomer: ['clientCustomers', 'ccust'],
  product: ['products', 'prod'],
  partUsage: ['partsUsage', 'pu'],
  support: ['providerSupport', 'sup'],
  activity: ['adminActivityLog', 'act'],
}

function appendAdminActivity(state, counters, { actor, action, entityType, entityId, previousValue = '', newValue = '' }, now) {
  const aid = nextId({ ...state, counters }, 'activity', 'act')
  const entry = {
    id: aid.id,
    actor: actor || state.session?.name || 'Demo Admin',
    action,
    entityType,
    entityId: String(entityId || ''),
    previousValue: String(previousValue ?? ''),
    newValue: String(newValue ?? ''),
    timestamp: now,
  }
  return {
    counters: aid.counters,
    adminActivityLog: [entry, ...(state.adminActivityLog || [])].slice(0, 300),
  }
}

function nextId(state, bucket, prefix) {
  const mapped = COUNTER_COLLECTION_MAP[bucket]
  const existingMax =
    mapped && Array.isArray(state[mapped[0]])
      ? extractMaxNumericSuffix(state[mapped[0]], mapped[1] || prefix)
      : 0
  const nextNum = Math.max(state.counters?.[bucket] || 1000, existingMax) + 1
  return {
    id: `${prefix}-${nextNum}`,
    num: nextNum,
    counters: { ...(state.counters || {}), [bucket]: nextNum },
  }
}

function pushNotification(state, counters, targetRole, targetUserId, jobId, title, message, now) {
  const num = (counters.notification || 1300) + 1
  const entry = {
    id: `noti-${num}`,
    targetRole,
    targetUserId,
    jobId,
    title,
    message,
    read: false,
    createdAt: now,
  }
  return {
    counters: { ...counters, notification: num },
    notifications: [entry, ...state.notifications],
  }
}

function computePayout(amount, provider) {
  return computeProviderPayout(amount, provider) ?? 0
}

function makeJobEntry(state, source, payload, now = Date.now()) {
  const svc = getServiceById(payload.serviceId)
  const taskIdx = Number.isInteger(payload.taskIndex) ? payload.taskIndex : 0
  const taskObj = svc?.tasks[taskIdx] || svc?.tasks[0]
  const areaIndex = Number.isInteger(payload.areaIndex)
    ? payload.areaIndex
    : Number.isInteger(state.area)
      ? state.area
      : 0
  const pincode = payload.pincode || pins[areaIndex] || '201014'
  const amount = Number.isFinite(payload.amount) ? payload.amount : (taskObj?.price ?? 299)
  const advance =
    source === 'customer' && payload.type !== 1 && payload.type !== 2
      ? Math.min(amount, payload.advance ?? 99)
      : 0

  // Duplicate submission guard via submissionKey
  if (payload.submissionKey && state.seenSubmissionKeys?.includes(payload.submissionKey)) {
    return state
  }

  const { id, num, counters } = nextId(state, 'job', 'job')
  const refPrefix = source === 'client' ? 'CL' : source === 'oem' ? 'OEM' : 'CU'

  // Preserve requested preferred technician; never silently swap an ineligible choice.
  let assignedProviderId = null
  let status = payload.type === 1 || payload.type === 2 ? 'under_review' : 'requested'
  let preferredProviderNote = ''
  const preferredId = payload.preferredProviderId || payload.originalProviderId || null
  const draftForCheck = {
    serviceId: payload.serviceId,
    pincode,
    areaIndex,
    rejectedByProviderIds: [],
  }

  if (preferredId && payload.type !== 1 && payload.type !== 2) {
    const preferred = state.serviceProviders.find((p) => p.id === preferredId)
    if (preferred && checkProviderEligibility(preferred, draftForCheck, state.jobs).eligible) {
      assignedProviderId = preferred.id
      status = 'assigned'
    } else if (preferred) {
      preferredProviderNote = `${preferred.name} is currently unavailable for this service/PIN. Pending manual assignment.`
    }
  } else if (payload.autoAssign && payload.type !== 1 && payload.type !== 2) {
    const best = selectAutoAssignedProvider({
      providers: state.serviceProviders,
      jobDraft: draftForCheck,
      jobs: state.jobs,
      scheduledDate: payload.scheduledDate,
      scheduledSlot: payload.scheduledSlot,
      now,
    })
    if (best) {
      assignedProviderId = best.provider.id
      status = 'assigned'
    }
  }

  const assignedProvider = assignedProviderId
    ? state.serviceProviders.find((p) => p.id === assignedProviderId)
    : null

  const job = {
    id,
    ref: `${refPrefix}-${num}`,
    source,
    ownerRole: source,
    ownerId: payload.ownerId,
    serviceId: payload.serviceId,
    taskIndex: taskIdx,
    taskLabel: payload.taskLabel || taskObj?.name || svc?.name || 'Service visit',
    description: (payload.description || '').trim(),
    serviceDetails: payload.serviceDetails || null,
    areaIndex,
    pincode,
    siteId: payload.siteId || null,
    siteLabel: payload.siteLabel || areas[areaIndex] || 'Service address',
    serviceType: payload.serviceType || 'Repair',
    serialNumber: payload.serialNumber || '',
    purchaseDate: payload.purchaseDate || '',
    warrantyStatus: payload.warrantyStatus || (payload.type === 1 ? 'in_warranty' : 'out_of_warranty'),
    warrantyReason: payload.warrantyReason || '',
    priority: ['Low', 'Medium', 'High', 'Urgent'].includes(payload.priority)
      ? payload.priority
      : 'Medium',
    customerId: payload.customerId || null,
    customerName: payload.customerName || '',
    customerPhone: payload.customerPhone || '',
    productId: payload.productId || null,
    priorJobId: payload.priorJobId || null,
    assignedProviderId,
    originalProviderId: preferredId,
    preferredProviderNote,
    rejectedByProviderIds: [],
    status,
    type: payload.type ?? 0,
    scheduledDate: payload.scheduledDate || 'Tomorrow',
    scheduledSlot: payload.scheduledSlot || '9 am – 11 am',
    amount,
    advance,
    payoutAmount: computePayout(amount, assignedProvider),
    submissionKey: payload.submissionKey || null,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
  }

  let nextCounters = counters
  let nextNotifications = state.notifications
  const noti = pushNotification(
    state,
    nextCounters,
    source,
    payload.ownerId,
    job.id,
    status === 'assigned'
      ? 'Booking confirmed & assigned'
      : status === 'under_review'
        ? 'Follow-up under review'
        : 'Booking requested',
    status === 'assigned'
      ? `${job.ref} (${job.taskLabel}) assigned to ${assignedProvider.name} for ${job.scheduledDate} · ${job.scheduledSlot}.`
      : `${job.ref} (${job.taskLabel}) created for ${job.scheduledDate} · ${job.scheduledSlot}.`,
    now,
  )
  nextCounters = noti.counters
  nextNotifications = noti.notifications

  if (assignedProviderId) {
    const pNoti = pushNotification(
      { ...state, notifications: nextNotifications },
      nextCounters,
      'provider',
      assignedProviderId,
      job.id,
      'New job assigned',
      `${job.ref} (${job.taskLabel}) scheduled in ${job.pincode} for ${job.scheduledDate} · ${job.scheduledSlot}.`,
      now,
    )
    nextCounters = pNoti.counters
    nextNotifications = pNoti.notifications
  }

  const seenSubmissionKeys = payload.submissionKey
    ? [...(state.seenSubmissionKeys || []).slice(-40), payload.submissionKey]
    : state.seenSubmissionKeys || []

  return {
    ...state,
    lastError: null,
    jobs: [job, ...state.jobs],
    notifications: nextNotifications,
    seenSubmissionKeys,
    counters: nextCounters,
  }
}

export function platformReducer(state, action) {
  const now = action.now ?? Date.now()
  switch (action.type) {
    case 'SET_AREA': {
      const hasValidArea = [0, 1, 2].includes(action.area)
      return {
        ...state,
        area: hasValidArea ? action.area : null,
        locationSelected: hasValidArea,
        lastError: null,
      }
    }

    case 'SET_ERROR':
      return { ...state, lastError: action.error || 'Action unavailable right now.' }

    case 'CLEAR_ERROR':
      return { ...state, lastError: null }

    case 'DEMO_LOGIN': {
      const targetRole = action.role || action.session?.role
      const liveDefault = buildDemoSessionForRole(targetRole, state) || getDefaultDemoUser(targetRole)
      if (!liveDefault) return state
      const candidate =
        action.session && action.session.role === targetRole
          ? action.session
          : liveDefault
      const session = isSessionIdValidForRole(candidate, state) ? candidate : liveDefault
      if (!session) return state
      return { ...state, session, lastError: null }
    }

    case 'DEMO_LOGOUT':
      return { ...state, session: null, lastError: null }

    case 'CREATE_BOOKING':
      return makeJobEntry(
        state,
        'customer',
        {
          ownerId: action.payload.ownerId || state.customers[0].id,
          ...action.payload,
        },
        now,
      )

    case 'CREATE_CLIENT_TICKET':
      return makeJobEntry(
        state,
        'client',
        {
          ownerId: action.payload.ownerId || state.corporateClients[0].id,
          ...action.payload,
        },
        now,
      )

    case 'CREATE_OEM_TICKET':
      return makeJobEntry(
        state,
        'oem',
        {
          ownerId: action.payload.ownerId || state.oemCompanies[0].id,
          ...action.payload,
        },
        now,
      )

    case 'CREATE_SERVICE_TICKET': {
      const ticketSource = action.payload.source === 'oem' ? 'oem' : 'client'
      const defaultOwner =
        ticketSource === 'oem' ? state.oemCompanies[0].id : state.corporateClients[0].id
      return makeJobEntry(
        state,
        ticketSource,
        {
          ownerId: action.payload.ownerId || defaultOwner,
          ...action.payload,
        },
        now,
      )
    }

    case 'ASSIGN_TECHNICIAN': {
      const { jobId, providerId } = action.payload
      const job = state.jobs.find((j) => j.id === jobId)
      const provider = state.serviceProviders.find((p) => p.id === providerId)
      if (!job || !provider) {
        return { ...state, lastError: 'Unable to find job or provider for assignment.' }
      }
      if (!canTransition(job.status, 'assigned')) {
        return { ...state, lastError: `Cannot assign a technician when status is "${job.status}".` }
      }
      const check = checkProviderEligibility(provider, job, state.jobs)
      if (!check.eligible) {
        return { ...state, lastError: check.reasons[0] || 'Provider is not eligible for this job.' }
      }
      const updatedJobs = state.jobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              assignedProviderId: provider.id,
              payoutAmount: computePayout(j.amount, provider),
              status: 'assigned',
              updatedAt: now,
            }
          : j,
      )
      let noti = pushNotification(
        { ...state, notifications: state.notifications },
        state.counters,
        'provider',
        provider.id,
        job.id,
        'New job assigned',
        `${job.ref} (${job.taskLabel}) assigned in ${job.pincode}.`,
        now,
      )
      noti = pushNotification(
        { ...state, notifications: noti.notifications },
        noti.counters,
        job.ownerRole,
        job.ownerId,
        job.id,
        'Technician assigned',
        `${provider.name} assigned to ${job.ref}.`,
        now,
      )
      return {
        ...state,
        lastError: null,
        jobs: updatedJobs,
        notifications: noti.notifications,
        counters: noti.counters,
      }
    }

    case 'ACCEPT_JOB': {
      const { jobId, providerId } = action.payload
      const job = state.jobs.find((j) => j.id === jobId)
      if (!job || job.assignedProviderId !== providerId || !canTransition(job.status, 'accepted')) {
        return { ...state, lastError: 'Only an assigned provider can accept this job.' }
      }
      const provider = state.serviceProviders.find((p) => p.id === providerId)
      const updatedJobs = state.jobs.map((j) =>
        j.id === jobId ? { ...j, status: 'accepted', acceptedAt: now, updatedAt: now } : j,
      )
      const noti = pushNotification(
        state,
        state.counters,
        job.ownerRole,
        job.ownerId,
        job.id,
        'Job accepted',
        `${provider?.name || 'Your provider'} accepted ${job.ref}.`,
        now,
      )
      return {
        ...state,
        lastError: null,
        jobs: updatedJobs,
        notifications: noti.notifications,
        counters: noti.counters,
      }
    }

    case 'REJECT_JOB': {
      const { jobId, providerId, reason = '' } = action.payload
      const job = state.jobs.find((j) => j.id === jobId)
      if (!job || job.assignedProviderId !== providerId || !canTransition(job.status, 'requested')) {
        return { ...state, lastError: 'Only an assigned provider can reject this job.' }
      }
      const provider = state.serviceProviders.find((p) => p.id === providerId)
      const updatedJobs = state.jobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              assignedProviderId: null,
              rejectedByProviderIds: [...new Set([...(j.rejectedByProviderIds || []), providerId])],
              status: 'requested',
              lastRejectionReason: reason.trim(),
              updatedAt: now,
            }
          : j,
      )
      const noti = pushNotification(
        state,
        state.counters,
        job.ownerRole,
        job.ownerId,
        job.id,
        'Reassignment needed',
        `${provider?.name || 'Provider'} declined ${job.ref}. Returning to queue.`,
        now,
      )
      return {
        ...state,
        lastError: null,
        jobs: updatedJobs,
        notifications: noti.notifications,
        counters: noti.counters,
      }
    }

    case 'START_JOB': {
      const { jobId, providerId } = action.payload
      const job = state.jobs.find((j) => j.id === jobId)
      if (!job || job.assignedProviderId !== providerId || !canTransition(job.status, 'in_progress')) {
        return { ...state, lastError: 'Accept the job before starting work.' }
      }
      const updatedJobs = state.jobs.map((j) =>
        j.id === jobId ? { ...j, status: 'in_progress', startedAt: now, updatedAt: now } : j,
      )
      const noti = pushNotification(
        state,
        state.counters,
        job.ownerRole,
        job.ownerId,
        job.id,
        'Work started',
        `Service has started for ${job.ref}.`,
        now,
      )
      return {
        ...state,
        lastError: null,
        jobs: updatedJobs,
        notifications: noti.notifications,
        counters: noti.counters,
      }
    }

    case 'COMPLETE_JOB': {
      const { jobId, providerId } = action.payload
      const job = state.jobs.find((j) => j.id === jobId)
      if (!job) return { ...state, lastError: 'Job not found.' }
      // Strict idempotency — prevent duplicate completion and duplicate earnings!
      if (job.status === 'completed') {
        return { ...state, lastError: 'Job is already completed.' }
      }
      if (job.status === 'cancelled') {
        return { ...state, lastError: 'Cancelled jobs cannot be completed.' }
      }
      if (!canTransition(job.status, 'completed')) {
        return { ...state, lastError: `Accept or start the job before completing (current: "${job.status}").` }
      }
      const effectiveProviderId = providerId || job.assignedProviderId
      if (!effectiveProviderId || job.assignedProviderId !== effectiveProviderId) {
        return { ...state, lastError: 'Only the assigned provider can complete this job.' }
      }
      // Enforce completion OTP verification when invoked via execution flow or with an OTP field
      if (action.payload.requireOtp || action.payload.completionOtp !== undefined) {
        const otpErr = validateCompletionOtp(action.payload.completionOtp)
        if (otpErr) {
          return { ...state, lastError: otpErr }
        }
      }
      const provider = state.serviceProviders.find((p) => p.id === effectiveProviderId)
      const hasValidRecordedPayout =
        Number.isFinite(job.payoutAmount) &&
        job.payoutAmount >= 0 &&
        (job.payoutAmount > 0 || Number(job.amount) === 0)
      const payoutAmount = hasValidRecordedPayout
        ? Math.round(job.payoutAmount)
        : computePayout(job.amount, provider)

      const updatedJobs = state.jobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              status: 'completed',
              payoutAmount,
              completedAt: now,
              updatedAt: now,
              ...(action.payload.completionMeta ? { completionMeta: action.payload.completionMeta } : {}),
            }
          : j,
      )

      let counters = state.counters
      // Prevent duplicate earning entry even if action is replayed
      let earnings = state.earnings
      if (!earnings.some((e) => e.jobId === job.id)) {
        const eid = nextId({ counters }, 'earning', 'earn')
        counters = eid.counters
        earnings = [
          {
            id: eid.id,
            jobId: job.id,
            providerId: effectiveProviderId,
            grossAmount: job.amount,
            payoutAmount,
            status: 'pending',
            recordedAt: now,
          },
          ...earnings,
        ]
      }

      // Generate invoice if missing (idempotent by jobId)
      let invoices = state.invoices
      if (!invoices.some((inv) => inv.jobId === job.id)) {
        const iid = nextId({ counters, invoices }, 'invoice', 'inv')
        counters = iid.counters
        invoices = [
          {
            id: iid.id,
            jobId: job.id,
            billedRole: job.ownerRole,
            billedToId: job.ownerId,
            total: job.amount,
            advancePaid: job.advance || 0,
            balanceDue: Math.max(0, job.amount - (job.advance || 0)),
            status: 'issued',
            issuedAt: now,
          },
          ...invoices,
        ]
      }

      // Create warranty record if missing (idempotent by jobId)
      let warranties = state.warranties
      if (!warranties.some((w) => w.jobId === job.id)) {
        const wid = nextId({ counters, warranties }, 'warranty', 'war')
        counters = wid.counters
        warranties = [
          {
            id: wid.id,
            jobId: job.id,
            ownerRole: job.ownerRole,
            ownerId: job.ownerId,
            serviceId: job.serviceId,
            productId: job.productId || null,
            startsAt: now,
            expiresAt: now + warrantyDays * DAY_MS,
            windowDays: warrantyDays,
            status: 'active',
          },
          ...warranties,
        ]
      }

      let noti = pushNotification(
        { ...state, notifications: state.notifications },
        counters,
        job.ownerRole,
        job.ownerId,
        job.id,
        'Job completed',
        `${job.ref} is complete. Invoice and warranty window updated.`,
        now,
      )
      noti = pushNotification(
        { ...state, notifications: noti.notifications },
        noti.counters,
        'provider',
        effectiveProviderId,
        job.id,
        'Earning recorded',
        `₹${payoutAmount} recorded (pending payout) for ${job.ref}.`,
        now,
      )

      return {
        ...state,
        lastError: null,
        jobs: updatedJobs,
        earnings,
        invoices,
        warranties,
        notifications: noti.notifications,
        counters: noti.counters,
      }
    }

    case 'CANCEL_BOOKING': {
      const { jobId, reason = '' } = action.payload
      const job = state.jobs.find((j) => j.id === jobId)
      if (!job) return { ...state, lastError: 'Job not found.' }
      if (!canTransition(job.status, 'cancelled')) {
        return { ...state, lastError: 'Completed or already cancelled jobs cannot be cancelled.' }
      }
      const updatedJobs = state.jobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              status: 'cancelled',
              cancelReason: reason.trim(),
              updatedAt: now,
            }
          : j,
      )
      const invoices = state.invoices.map((inv) =>
        inv.jobId === jobId ? { ...inv, status: 'void', balanceDue: 0 } : inv,
      )
      const noti = pushNotification(
        state,
        state.counters,
        job.ownerRole,
        job.ownerId,
        job.id,
        'Booking cancelled',
        `${job.ref} has been cancelled.`,
        now,
      )
      return {
        ...state,
        lastError: null,
        jobs: updatedJobs,
        invoices,
        notifications: noti.notifications,
        counters: noti.counters,
      }
    }

    case 'RESCHEDULE_BOOKING': {
      const { jobId, scheduledDate, scheduledSlot } = action.payload
      const job = state.jobs.find((j) => j.id === jobId)
      if (!job || job.status === 'completed' || job.status === 'cancelled') {
        return { ...state, lastError: 'Only active jobs can be rescheduled.' }
      }
      const updatedJobs = state.jobs.map((j) =>
        j.id === jobId
          ? { ...j, scheduledDate, scheduledSlot, updatedAt: now }
          : j,
      )
      const noti = pushNotification(
        state,
        state.counters,
        job.ownerRole,
        job.ownerId,
        job.id,
        'Schedule updated',
        `${job.ref} moved to ${scheduledDate} · ${scheduledSlot}.`,
        now,
      )
      return {
        ...state,
        lastError: null,
        jobs: updatedJobs,
        notifications: noti.notifications,
        counters: noti.counters,
      }
    }

    case 'SUBMIT_REVIEW': {
      const { jobId, customerId, stars, comment, tags = [], allowUpdate = false } = action.payload
      const job = state.jobs.find((j) => j.id === jobId)
      if (!job || job.status !== 'completed') {
        return { ...state, lastError: 'Only completed jobs can be reviewed.' }
      }
      if (job.ownerRole === 'customer' && customerId && job.ownerId !== customerId) {
        return { ...state, lastError: 'You can only review your own completed bookings.' }
      }
      const ratingNum = Number(stars)
      if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        return { ...state, lastError: 'Choose a rating from 1 to 5 stars.' }
      }
      const trimmedComment = typeof comment === 'string' ? comment.trim() : ''
      if (!trimmedComment) {
        return { ...state, lastError: 'Add a short comment about your visit.' }
      }
      if (trimmedComment.length > 400) {
        return { ...state, lastError: 'Keep your review comment within 400 characters.' }
      }
      const cleanTags = Array.isArray(tags)
        ? [...new Set(tags.map((t) => (typeof t === 'string' ? t.trim().slice(0, 40) : '')).filter(Boolean))].slice(0, 10)
        : []
      const existing = state.reviews.find((r) => r.jobId === jobId)
      if (existing && !allowUpdate) {
        return { ...state, lastError: 'A review has already been submitted for this booking.' }
      }
      let reviews
      let counters = state.counters
      if (existing) {
        reviews = state.reviews.map((r) =>
          r.jobId === jobId
            ? {
                ...r,
                stars: ratingNum,
                comment: trimmedComment,
                tags: cleanTags,
                moderationStatus: 'pending_review',
                updatedAt: now,
              }
            : r,
        )
      } else {
        const rid = nextId({ counters }, 'review', 'rev')
        counters = rid.counters
        reviews = [
          {
            id: rid.id,
            jobId,
            customerId: customerId || job.ownerId,
            providerId: job.assignedProviderId,
            serviceId: job.serviceId,
            stars: ratingNum,
            comment: trimmedComment,
            tags: cleanTags,
            moderationStatus: 'pending_review',
            createdAt: now,
          },
          ...state.reviews,
        ]
      }
      const noti = pushNotification(
        { ...state, notifications: state.notifications },
        counters,
        job.ownerRole,
        customerId || job.ownerId,
        jobId,
        'Review submitted',
        `Your ${ratingNum}-star review for ${job.ref} is pending moderation.`,
        now,
      )
      return {
        ...state,
        lastError: null,
        reviews,
        notifications: noti.notifications,
        counters: noti.counters,
      }
    }

    case 'ADD_ADDRESS': {
      const { ownerId, label, addressLine, parts, pincode, areaIndex, isDefault } = action.payload
      if (!addressLine?.trim() || !/^\d{6}$/.test(String(pincode || ''))) {
        return { ...state, lastError: 'Enter a valid address and 6-digit PIN code.' }
      }
      const aid = nextId(state, 'address', 'addr')
      const entry = {
        id: aid.id,
        ownerId,
        label: ['Home', 'Work', 'Other'].includes(label) ? label : 'Other',
        addressLine: addressLine.trim().slice(0, 240),
        ...(parts && typeof parts === 'object' ? { parts } : {}),
        pincode: String(pincode),
        areaIndex: Number.isInteger(areaIndex) ? areaIndex : null,
        isDefault: Boolean(isDefault),
      }
      const existing = state.savedAddresses || []
      const hasOwnerDefault = existing.some((a) => a.ownerId === ownerId && a.isDefault)
      if (!hasOwnerDefault) entry.isDefault = true
      const nextAddresses = entry.isDefault
        ? existing.map((a) => (a.ownerId === ownerId ? { ...a, isDefault: false } : a))
        : existing
      return {
        ...state,
        lastError: null,
        savedAddresses: [entry, ...nextAddresses],
        counters: aid.counters,
      }
    }

    case 'UPDATE_ADDRESS': {
      const { id, ownerId, label, addressLine, parts, pincode, areaIndex, isDefault } = action.payload
      if (!addressLine?.trim() || !/^\d{6}$/.test(String(pincode || ''))) {
        return { ...state, lastError: 'Enter a valid address and 6-digit PIN code.' }
      }
      const current = state.savedAddresses || []
      const target = current.find((a) => a.id === id && (!ownerId || a.ownerId === ownerId))
      if (!target) return state
      const promoteDefault = isDefault === true
      return {
        ...state,
        lastError: null,
        savedAddresses: current.map((a) => {
          if (a.id === target.id) {
            return {
              ...a,
              label: ['Home', 'Work', 'Other'].includes(label) ? label : a.label,
              addressLine: addressLine.trim().slice(0, 240),
              ...(parts && typeof parts === 'object' ? { parts } : {}),
              pincode: String(pincode),
              areaIndex: Number.isInteger(areaIndex) ? areaIndex : a.areaIndex,
              ...(promoteDefault ? { isDefault: true } : {}),
            }
          }
          if (promoteDefault && a.ownerId === target.ownerId) {
            return { ...a, isDefault: false }
          }
          return a
        }),
      }
    }

    case 'DELETE_ADDRESS': {
      const { id, ownerId } = action.payload
      const remaining = (state.savedAddresses || []).filter((a) => a.id !== id)
      const ownerRemaining = remaining.filter((a) => a.ownerId === ownerId)
      const needsDefault = ownerRemaining.length > 0 && !ownerRemaining.some((a) => a.isDefault)
      const firstId = needsDefault ? ownerRemaining[0].id : null
      return {
        ...state,
        lastError: null,
        savedAddresses: remaining.map((a) => (a.id === firstId ? { ...a, isDefault: true } : a)),
      }
    }

    case 'SET_DEFAULT_ADDRESS': {
      const { id, ownerId } = action.payload
      return {
        ...state,
        lastError: null,
        savedAddresses: (state.savedAddresses || []).map((a) =>
          a.ownerId === ownerId ? { ...a, isDefault: a.id === id } : a,
        ),
      }
    }

    case 'UPDATE_CUSTOMER_PROFILE': {
      const { customerId, name, phone, email, address } = action.payload
      const cleanName = typeof name === 'string' ? name.trim().slice(0, 80) : ''
      if (cleanName.length < 2) {
        return { ...state, lastError: 'Enter a valid display name.' }
      }
      const customers = state.customers.map((c) =>
        c.id === customerId
          ? {
              ...c,
              name: cleanName,
              phone: typeof phone === 'string' ? phone.trim().slice(0, 20) : c.phone,
              email: typeof email === 'string' ? email.trim().slice(0, 120) : c.email,
              address: typeof address === 'string' ? address.trim().slice(0, 240) : c.address,
            }
          : c,
      )
      const session =
        state.session?.role === 'customer' && state.session?.userId === customerId
          ? { ...state.session, name: cleanName }
          : state.session
      return { ...state, lastError: null, customers, session }
    }

    case 'BULK_CREATE_CLIENT_TICKETS': {
      const { batchKey, ownerId, rows = [] } = action.payload
      if (batchKey && state.seenBatchKeys?.includes(batchKey)) {
        return {
          ...state,
          lastError: 'This bulk import batch was already submitted.',
        }
      }
      if (!rows.length) {
        return { ...state, lastError: 'No valid rows available to import.' }
      }
      let nextState = { ...state, lastError: null }
      const createdRefs = []
      const createdIds = []
      for (const row of rows) {
        const beforeTop = nextState.jobs[0]?.id
        nextState = makeJobEntry(
          nextState,
          'client',
          {
            ownerId,
            serviceId: row.serviceId,
            taskIndex: 0,
            areaIndex: row.areaIndex,
            pincode: row.pincode,
            siteId: row.siteId || null,
            siteLabel: row.siteName || row.address,
            priority: row.priority || 'Medium',
            description: row.issue || 'Bulk uploaded service request',
            scheduledDate: row.scheduledDate || 'Tomorrow',
            scheduledSlot: row.scheduledSlot || '9 am – 11 am',
            autoAssign: false,
            type: 0,
          },
          now,
        )
        const newest = nextState.jobs[0]
        if (newest && newest.id !== beforeTop) {
          createdIds.push(newest.id)
          createdRefs.push(newest.ref)
        }
      }
      return {
        ...nextState,
        seenBatchKeys: batchKey
          ? [...(state.seenBatchKeys || []).slice(-40), batchKey]
          : state.seenBatchKeys || [],
        lastBatchResult: {
          batchKey,
          count: createdIds.length,
          createdIds,
          createdRefs,
          importedAt: now,
        },
      }
    }

    case 'ADD_CLIENT_SITE': {
      const { clientId, name, city, address, pincode, areaIndex, contactName, contactPhone, isDefault } =
        action.payload
      if (!name?.trim() || !address?.trim() || !/^\d{6}$/.test(String(pincode || ''))) {
        return { ...state, lastError: 'Enter site name, address and a 6-digit PIN code.' }
      }
      const sid = nextId(state, 'site', 'site')
      const existing = state.clientSites || []
      const hasDefault = existing.some((s) => s.clientId === clientId && !s.archived && s.isDefault)
      const site = {
        id: sid.id,
        clientId,
        name: name.trim().slice(0, 80),
        city: (city || '').trim().slice(0, 50),
        address: address.trim().slice(0, 220),
        pincode: String(pincode),
        areaIndex: Number.isInteger(areaIndex) ? areaIndex : 0,
        contactName: (contactName || '').trim().slice(0, 80),
        contactPhone: (contactPhone || '').trim().slice(0, 20),
        isDefault: Boolean(isDefault) || !hasDefault,
        archived: false,
      }
      const updated = site.isDefault
        ? existing.map((s) => (s.clientId === clientId ? { ...s, isDefault: false } : s))
        : existing
      return {
        ...state,
        lastError: null,
        clientSites: [site, ...updated],
        counters: sid.counters,
      }
    }

    case 'UPDATE_CLIENT_SITE': {
      const { id, name, city, address, pincode, areaIndex, contactName, contactPhone } = action.payload
      if (!name?.trim() || !address?.trim() || !/^\d{6}$/.test(String(pincode || ''))) {
        return { ...state, lastError: 'Enter site name, address and a 6-digit PIN code.' }
      }
      // Only updates the site record; historical jobs keep their own address/PIN snapshots.
      return {
        ...state,
        lastError: null,
        clientSites: (state.clientSites || []).map((s) =>
          s.id === id
            ? {
                ...s,
                name: name.trim().slice(0, 80),
                city: (city || s.city || '').trim().slice(0, 50),
                address: address.trim().slice(0, 220),
                pincode: String(pincode),
                areaIndex: Number.isInteger(areaIndex) ? areaIndex : s.areaIndex,
                contactName: (contactName ?? s.contactName).trim().slice(0, 80),
                contactPhone: (contactPhone ?? s.contactPhone).trim().slice(0, 20),
              }
            : s,
        ),
      }
    }

    case 'ARCHIVE_CLIENT_SITE': {
      const { id, clientId, archived = true } = action.payload
      const updated = (state.clientSites || []).map((s) =>
        s.id === id && s.clientId === clientId
          ? { ...s, archived, isDefault: archived ? false : s.isDefault }
          : s,
      )
      const activeForClient = updated.filter((s) => s.clientId === clientId && !s.archived)
      const needsDefault = activeForClient.length > 0 && !activeForClient.some((s) => s.isDefault)
      const firstId = needsDefault ? activeForClient[0].id : null
      return {
        ...state,
        lastError: null,
        clientSites: updated.map((s) => (s.id === firstId ? { ...s, isDefault: true } : s)),
      }
    }

    case 'SET_DEFAULT_CLIENT_SITE': {
      const { id, clientId } = action.payload
      return {
        ...state,
        lastError: null,
        clientSites: (state.clientSites || []).map((s) =>
          s.clientId === clientId ? { ...s, isDefault: s.id === id && !s.archived } : s,
        ),
      }
    }

    case 'ADD_CLIENT_CUSTOMER': {
      const { clientId, name, phone, email, city, pincode, address, siteId } = action.payload
      const cleanName = typeof name === 'string' ? name.trim().slice(0, 80) : ''
      const cleanPhone = typeof phone === 'string' ? phone.trim().slice(0, 20) : ''
      const cleanPin = String(pincode || '').trim()
      const cleanAddr = typeof address === 'string' ? address.trim().slice(0, 220) : ''
      if (cleanName.length < 2 || !cleanAddr || !/^\d{6}$/.test(cleanPin)) {
        return { ...state, lastError: 'Enter customer name, service address and a valid 6-digit PIN code.' }
      }
      const cid = nextId(state, 'clientCustomer', 'ccust')
      const customer = {
        id: cid.id,
        clientId,
        name: cleanName,
        phone: cleanPhone,
        email: typeof email === 'string' ? email.trim().slice(0, 120) : '',
        city: typeof city === 'string' ? city.trim().slice(0, 60) : '',
        pincode: cleanPin,
        address: cleanAddr,
        siteId: siteId || null,
        archived: false,
        createdAt: now,
        updatedAt: now,
      }
      return {
        ...state,
        lastError: null,
        clientCustomers: [customer, ...(state.clientCustomers || [])],
        counters: cid.counters,
      }
    }

    case 'UPDATE_CLIENT_CUSTOMER': {
      const { id, clientId, name, phone, email, city, pincode, address, siteId } = action.payload
      const cleanName = typeof name === 'string' ? name.trim().slice(0, 80) : ''
      const cleanPin = String(pincode || '').trim()
      const cleanAddr = typeof address === 'string' ? address.trim().slice(0, 220) : ''
      if (cleanName.length < 2 || !cleanAddr || !/^\d{6}$/.test(cleanPin)) {
        return { ...state, lastError: 'Enter customer name, service address and a valid 6-digit PIN code.' }
      }
      // Only updates the customer record; historical jobs keep their own customer/address snapshots.
      return {
        ...state,
        lastError: null,
        clientCustomers: (state.clientCustomers || []).map((c) =>
          c.id === id && (!clientId || c.clientId === clientId)
            ? {
                ...c,
                name: cleanName,
                phone: typeof phone === 'string' ? phone.trim().slice(0, 20) : c.phone,
                email: typeof email === 'string' ? email.trim().slice(0, 120) : c.email,
                city: typeof city === 'string' ? city.trim().slice(0, 60) : c.city,
                pincode: cleanPin,
                address: cleanAddr,
                siteId: siteId === undefined ? c.siteId : (siteId || null),
                updatedAt: now,
              }
            : c,
        ),
      }
    }

    case 'ARCHIVE_CLIENT_CUSTOMER': {
      const { id, clientId, archived = true } = action.payload
      return {
        ...state,
        lastError: null,
        clientCustomers: (state.clientCustomers || []).map((c) =>
          c.id === id && (!clientId || c.clientId === clientId)
            ? { ...c, archived: Boolean(archived), updatedAt: now }
            : c,
        ),
      }
    }

    case 'UPDATE_CLIENT_PROFILE': {
      const { clientId, companyName, contactName, email, phone, registeredAddress, defaultSiteId } =
        action.payload
      const cleanName = typeof companyName === 'string' ? companyName.trim().slice(0, 100) : ''
      if (cleanName.length < 2) {
        return { ...state, lastError: 'Enter a valid company name.' }
      }
      const corporateClients = state.corporateClients.map((c) =>
        c.id === clientId
          ? {
              ...c,
              companyName: cleanName,
              contactName: typeof contactName === 'string' ? contactName.trim().slice(0, 80) : c.contactName,
              email: typeof email === 'string' ? email.trim().slice(0, 120) : c.email,
              phone: typeof phone === 'string' ? phone.trim().slice(0, 20) : c.phone,
              registeredAddress:
                typeof registeredAddress === 'string'
                  ? registeredAddress.trim().slice(0, 240)
                  : c.registeredAddress,
              defaultSiteId: defaultSiteId || c.defaultSiteId,
            }
          : c,
      )
      const session =
        state.session?.role === 'client' && state.session?.userId === clientId
          ? { ...state.session, name: cleanName }
          : state.session
      return { ...state, lastError: null, corporateClients, session }
    }

    case 'RAISE_COMPLAINT': {
      const { jobId, raisedByRole, raisedById, category, description, submissionKey } = action.payload
      if (submissionKey && state.seenSubmissionKeys?.includes(submissionKey)) {
        return state
      }
      const job = state.jobs.find((j) => j.id === jobId)
      if (!job) return { ...state, lastError: 'Related job not found.' }
      const cid = nextId(state, 'complaint', 'cmp')
      const entry = {
        id: cid.id,
        jobId,
        raisedByRole: raisedByRole || job.ownerRole,
        raisedById: raisedById || job.ownerId,
        category: category || 'Service quality',
        description: (description || '').trim(),
        submissionKey: submissionKey || null,
        status: 'open',
        createdAt: now,
        updatedAt: now,
      }
      const noti = pushNotification(
        { ...state, notifications: state.notifications },
        cid.counters,
        entry.raisedByRole,
        entry.raisedById,
        jobId,
        'Complaint logged',
        `Complaint ${entry.id} raised for ${job.ref}.`,
        now,
      )
      const seenSubmissionKeys = submissionKey
        ? [...(state.seenSubmissionKeys || []).slice(-60), submissionKey]
        : state.seenSubmissionKeys || []
      return {
        ...state,
        lastError: null,
        complaints: [entry, ...state.complaints],
        notifications: noti.notifications,
        seenSubmissionKeys,
        counters: noti.counters,
      }
    }

    case 'UPDATE_NOTIFICATIONS': {
      const { notificationId, markAll, targetRole, targetUserId, restoreMap } = action.payload
      const notifications = state.notifications.map((n) => {
        if (
          restoreMap &&
          typeof restoreMap === 'object' &&
          Object.prototype.hasOwnProperty.call(restoreMap, n.id) &&
          (!targetRole || n.targetRole === targetRole) &&
          (!targetUserId || n.targetUserId === targetUserId)
        ) {
          return { ...n, read: Boolean(restoreMap[n.id]) }
        }
        if (markAll && n.targetRole === targetRole && n.targetUserId === targetUserId) {
          return { ...n, read: true }
        }
        if (
          notificationId &&
          n.id === notificationId &&
          (!targetRole || n.targetRole === targetRole) &&
          (!targetUserId || n.targetUserId === targetUserId)
        ) {
          return { ...n, read: action.payload.read ?? true }
        }
        return n
      })
      return { ...state, notifications }
    }

    case 'UPDATE_EARNINGS': {
      const { earningId, status } = action.payload
      if (!['pending', 'settled'].includes(status)) return state
      const earnings = state.earnings.map((e) =>
        e.id === earningId ? { ...e, status, updatedAt: now } : e,
      )
      return { ...state, lastError: null, earnings }
    }

    // Legacy v1 compatibility actions — keeps existing Booking.jsx, Requests.jsx, Feedback.jsx working!
    case 'LEGACY_MAKE_CASE': {
      return {
        ...state,
        legacyRecords: [action.record, ...state.legacyRecords],
      }
    }

    case 'LEGACY_UPDATE_RECORD': {
      return {
        ...state,
        legacyRecords: state.legacyRecords.map((r) =>
          r.id === action.id ? { ...r, ...action.changes } : r,
        ),
      }
    }

    case 'LEGACY_RATE': {
      return {
        ...state,
        legacyReviews: { ...state.legacyReviews, [action.id]: action.entry },
      }
    }

    case 'ADD_OEM_PRODUCT': {
      const { oemId, name, sku, serviceId, warrantyMonths, supportedServiceTypes } = action.payload
      if (!name?.trim() || !sku?.trim() || !serviceId) {
        return { ...state, lastError: 'Enter product name, model/SKU and category.' }
      }
      const pid = nextId(state, 'product', 'prod')
      const product = {
        id: pid.id,
        oemId,
        name: name.trim().slice(0, 120),
        sku: sku.trim().toUpperCase().slice(0, 40),
        serviceId,
        warrantyMonths: Math.max(0, Number(warrantyMonths) || 0),
        supportedServiceTypes:
          Array.isArray(supportedServiceTypes) && supportedServiceTypes.length
            ? supportedServiceTypes
            : ['Installation', 'Repair', 'Maintenance', 'Inspection'],
        status: 'active',
        archived: false,
      }
      return { ...state, lastError: null, products: [product, ...state.products], counters: pid.counters }
    }

    case 'UPDATE_OEM_PRODUCT': {
      const { id, name, sku, warrantyMonths, supportedServiceTypes } = action.payload
      if (!name?.trim() || !sku?.trim()) {
        return { ...state, lastError: 'Enter product name and model/SKU.' }
      }
      return {
        ...state,
        lastError: null,
        products: state.products.map((p) =>
          p.id === id
            ? {
                ...p,
                name: name.trim().slice(0, 120),
                sku: sku.trim().toUpperCase().slice(0, 40),
                warrantyMonths: Math.max(0, Number(warrantyMonths) ?? p.warrantyMonths),
                supportedServiceTypes:
                  Array.isArray(supportedServiceTypes) && supportedServiceTypes.length
                    ? supportedServiceTypes
                    : p.supportedServiceTypes,
              }
            : p,
        ),
      }
    }

    case 'ARCHIVE_OEM_PRODUCT': {
      const { id, archived = true } = action.payload
      return {
        ...state,
        lastError: null,
        products: state.products.map((p) =>
          p.id === id ? { ...p, archived, status: archived ? 'archived' : 'active' } : p,
        ),
      }
    }

    case 'BULK_CREATE_OEM_TICKETS': {
      const { batchKey, ownerId, rows = [] } = action.payload
      if (batchKey && state.seenBatchKeys?.includes(batchKey)) {
        return { ...state, lastError: 'This bulk OEM batch was already imported.' }
      }
      if (!rows.length) return { ...state, lastError: 'No valid rows to import.' }
      let nextState = { ...state, lastError: null }
      const createdIds = []
      const createdRefs = []
      for (const row of rows) {
        const beforeTop = nextState.jobs[0]?.id
        nextState = makeJobEntry(
          nextState,
          'oem',
          {
            ownerId,
            serviceId: row.serviceId,
            serviceType: row.serviceType,
            productId: row.productId,
            serialNumber: row.serialNumber,
            purchaseDate: row.purchaseDate,
            warrantyStatus: row.warrantyStatus,
            warrantyReason: row.warrantyReason,
            customerName: row.customerName,
            siteLabel: row.address,
            areaIndex: row.areaIndex,
            pincode: row.pincode,
            priority: row.priority,
            description: row.issue,
            type: row.warrantyStatus === 'in_warranty' ? 1 : row.warrantyStatus === 'pending_verification' ? 2 : 0,
          },
          now,
        )
        const newest = nextState.jobs[0]
        if (newest && newest.id !== beforeTop) {
          createdIds.push(newest.id)
          createdRefs.push(newest.ref)
        }
      }
      return {
        ...nextState,
        seenBatchKeys: batchKey
          ? [...(state.seenBatchKeys || []).slice(-40), batchKey]
          : state.seenBatchKeys || [],
        lastBatchResult: { batchKey, count: createdIds.length, createdIds, createdRefs, importedAt: now },
      }
    }

    case 'ADD_PARTS_USAGE': {
      const { oemId, jobId, partId, quantity, unitCost } = action.payload
      const job = state.jobs.find((j) => j.id === jobId && j.ownerRole === 'oem' && j.ownerId === oemId)
      const part = state.spareParts.find((sp) => sp.id === partId)
      if (!job) return { ...state, lastError: 'Select a valid OEM ticket.' }
      if (job.status === 'cancelled') return { ...state, lastError: 'Cannot add parts to a cancelled ticket.' }
      if (!part) return { ...state, lastError: 'Select a valid spare part.' }
      if (job.productId && part.productId && part.productId !== job.productId) {
        return { ...state, lastError: 'Selected spare part is not compatible with this product model.' }
      }
      const qty = Number(quantity)
      const cost = Number(unitCost ?? part.price)
      if (!Number.isInteger(qty) || qty <= 0) return { ...state, lastError: 'Quantity must be a positive integer.' }
      if (!Number.isFinite(cost) || cost < 0) return { ...state, lastError: 'Unit cost must be non-negative.' }

      const uid = nextId(state, 'partUsage', 'pu')
      const entry = {
        id: uid.id,
        oemId,
        jobId,
        productId: job.productId || part.productId,
        partId: part.id,
        partName: part.name,
        quantity: qty,
        unitCost: cost,
        totalCost: qty * cost,
        usedAt: now,
      }
      const nextPartsUsage = [entry, ...(state.partsUsage || [])]

      // Recompute related OEM invoice partsCost cleanly from all partsUsage entries (no double-counting!)
      const totalPartsForJob = nextPartsUsage
        .filter((u) => u.jobId === jobId)
        .reduce((sum, u) => sum + u.totalCost, 0)
      const invoices = state.invoices.map((inv) => {
        if (inv.jobId !== jobId) return inv
        const baseService = Number.isFinite(inv.serviceCharge) ? inv.serviceCharge : job.amount || 0
        const total = baseService + totalPartsForJob
        const balanceDue = inv.status === 'paid' ? 0 : Math.max(0, total - (inv.advancePaid || 0))
        return { ...inv, serviceCharge: baseService, partsCost: totalPartsForJob, total, balanceDue }
      })

      return {
        ...state,
        lastError: null,
        partsUsage: nextPartsUsage,
        invoices,
        counters: uid.counters,
      }
    }

    case 'UPDATE_OEM_PROFILE': {
      const { oemId, companyName, contactName, email, phone, address } = action.payload
      const cleanName = typeof companyName === 'string' ? companyName.trim().slice(0, 100) : ''
      if (cleanName.length < 2) return { ...state, lastError: 'Enter a valid manufacturer name.' }
      const oemCompanies = state.oemCompanies.map((o) =>
        o.id === oemId
          ? {
              ...o,
              companyName: cleanName,
              contactName: typeof contactName === 'string' ? contactName.trim().slice(0, 80) : o.contactName,
              email: typeof email === 'string' ? email.trim().slice(0, 120) : o.email,
              phone: typeof phone === 'string' ? phone.trim().slice(0, 20) : o.phone,
              address: typeof address === 'string' ? address.trim().slice(0, 240) : o.address,
            }
          : o,
      )
      const session =
        state.session?.role === 'oem' && state.session?.userId === oemId
          ? { ...state.session, name: cleanName }
          : state.session
      return { ...state, lastError: null, oemCompanies, session }
    }

    case 'SET_PROVIDER_AVAILABILITY': {
      const { providerId, availability } = action.payload
      if (!['available', 'offline'].includes(availability)) {
        return { ...state, lastError: 'Invalid availability state.' }
      }
      const serviceProviders = state.serviceProviders.map((p) =>
        p.id === providerId ? { ...p, availability } : p,
      )
      return { ...state, lastError: null, serviceProviders }
    }

    case 'UPDATE_PROVIDER_SKILLS': {
      const { providerId, skills, primarySkill } = action.payload
      const validIds = new Set(serviceCatalog.map((s) => s.id))
      const cleanSkills = [...new Set((skills || []).filter((id) => validIds.has(id)))]
      if (!cleanSkills.length) {
        return { ...state, lastError: 'Select at least one supported service skill.' }
      }
      const nextPrimary = cleanSkills.includes(primarySkill) ? primarySkill : cleanSkills[0]
      const serviceProviders = state.serviceProviders.map((p) =>
        p.id === providerId ? { ...p, skills: cleanSkills, primarySkill: nextPrimary } : p,
      )
      return { ...state, lastError: null, serviceProviders }
    }

    case 'UPDATE_PROVIDER_AREAS': {
      const { providerId, pincodes } = action.payload
      const activePins = new Set(
        state.pincodeCoverage.filter((entry) => entry.active).map((entry) => entry.pincode),
      )
      const cleanPins = [...new Set((pincodes || []).filter((pin) => activePins.has(pin)))]
      if (!cleanPins.length) {
        return { ...state, lastError: 'Keep at least one active service area PIN.' }
      }
      const serviceProviders = state.serviceProviders.map((p) =>
        p.id === providerId ? { ...p, pincodes: cleanPins } : p,
      )
      return { ...state, lastError: null, serviceProviders }
    }

    case 'UPDATE_PROVIDER_PROFILE': {
      const { providerId, name, phone, email, bio, avatarId } = action.payload
      const cleanName = typeof name === 'string' ? name.trim().slice(0, 80) : ''
      if (cleanName.length < 2) {
        return { ...state, lastError: 'Enter a valid display name.' }
      }
      const allowedAvatars = ['initials', 'teal', 'emerald', 'slate', 'amber', 'forest']
      const nextAvatarId =
        typeof avatarId === 'string' && allowedAvatars.includes(avatarId) ? avatarId : null
      const serviceProviders = state.serviceProviders.map((p) =>
        p.id === providerId
          ? {
              ...p,
              name: cleanName,
              phone: typeof phone === 'string' ? phone.trim().slice(0, 20) : p.phone,
              email: typeof email === 'string' ? email.trim().slice(0, 120) : p.email,
              bio: typeof bio === 'string' ? bio.trim().slice(0, 240) : (p.bio || ''),
              ...(nextAvatarId ? { avatarId: nextAvatarId } : {}),
            }
          : p,
      )
      const session =
        state.session?.role === 'provider' && state.session?.userId === providerId
          ? { ...state.session, name: cleanName }
          : state.session
      return { ...state, lastError: null, serviceProviders, session }
    }

    case 'UPDATE_PROVIDER_KYC': {
      const { providerId, docKey, status, fileName } = action.payload
      if (!providerId || !docKey) return state
      const current = state.providerKyc?.[providerId] || {}
      return {
        ...state,
        lastError: null,
        providerKyc: {
          ...(state.providerKyc || {}),
          [providerId]: {
            ...current,
            [docKey]: {
              status: status || 'sample_submitted',
              fileName: String(fileName || 'sample-placeholder.pdf').slice(0, 80),
              updatedAt: now,
            },
          },
        },
      }
    }

    case 'RAISE_PROVIDER_SUPPORT': {
      const { providerId, jobId, category, description } = action.payload
      const cleanDesc = String(description || '').trim()
      if (!cleanDesc) return { ...state, lastError: 'Describe the issue before submitting.' }
      const sid = nextId(state, 'support', 'sup')
      const entry = {
        id: sid.id,
        providerId,
        jobId: jobId || null,
        category: category || 'General help',
        description: cleanDesc.slice(0, 400),
        status: 'open',
        createdAt: now,
      }
      const noti = pushNotification(
        { ...state, notifications: state.notifications },
        sid.counters,
        'provider',
        providerId,
        jobId || null,
        'Support request logged',
        `Reference #${entry.id} (${entry.category}) saved locally.`,
        now,
      )
      return {
        ...state,
        lastError: null,
        providerSupport: [entry, ...(state.providerSupport || [])],
        notifications: noti.notifications,
        counters: noti.counters,
      }
    }

    case 'ADMIN_SET_ROLE_PROFILE': {
      const valid = ['super_admin', 'ops_manager', 'support_exec', 'finance_manager']
      const profileId = action.payload?.profileId
      if (!valid.includes(profileId)) return state
      const log = appendAdminActivity(
        state,
        state.counters,
        {
          action: 'Permission preview switched',
          entityType: 'settings',
          entityId: profileId,
          previousValue: state.adminRoleProfile || 'super_admin',
          newValue: profileId,
        },
        now,
      )
      return {
        ...state,
        lastError: null,
        adminRoleProfile: profileId,
        adminActivityLog: log.adminActivityLog,
        counters: log.counters,
      }
    }

    case 'ADMIN_ASSIGN_TECHNICIAN': {
      const { jobId, providerId, actor } = action.payload || {}
      const job = state.jobs.find((j) => j.id === jobId)
      const provider = state.serviceProviders.find((p) => p.id === providerId)
      if (!job || !provider) {
        return { ...state, lastError: 'Unable to find job or provider for assignment.' }
      }
      if (['completed', 'cancelled', 'in_progress'].includes(job.status)) {
        return { ...state, lastError: `Cannot reassign a booking while status is "${job.status}".` }
      }
      if (job.assignedProviderId === providerId) {
        return { ...state, lastError: 'This technician is already assigned to this booking.' }
      }
      if (provider.accountStatus === 'inactive') {
        return { ...state, lastError: 'Cannot assign a deactivated provider.' }
      }
      const check = checkProviderEligibility(provider, job, state.jobs)
      if (!check.eligible) {
        return { ...state, lastError: check.reasons[0] || 'Provider is not eligible for this job.' }
      }
      const prevProName = job.assignedProviderId
        ? state.serviceProviders.find((p) => p.id === job.assignedProviderId)?.name || job.assignedProviderId
        : 'Unassigned'
      const isReassign = Boolean(job.assignedProviderId)
      const updatedJobs = state.jobs.map((j) =>
        j.id === jobId
          ? { ...j, assignedProviderId: providerId, status: 'assigned', updatedAt: now }
          : j,
      )
      let noti = pushNotification(
        { ...state, notifications: state.notifications },
        state.counters,
        'provider',
        providerId,
        jobId,
        isReassign ? 'Job reassigned to you' : 'New job assigned',
        `${job.ref} — ${job.taskLabel} (${job.pincode}) assigned by admin.`,
        now,
      )
      noti = pushNotification(
        { ...state, notifications: noti.notifications },
        noti.counters,
        job.ownerRole,
        job.ownerId,
        jobId,
        isReassign ? 'Technician updated' : 'Technician assigned',
        `${provider.name} is assigned to ${job.ref}.`,
        now,
      )
      const log = appendAdminActivity(
        state,
        noti.counters,
        {
          actor,
          action: isReassign ? 'Technician reassigned' : 'Technician assigned',
          entityType: 'booking',
          entityId: job.ref,
          previousValue: prevProName,
          newValue: provider.name,
        },
        now,
      )
      return {
        ...state,
        lastError: null,
        jobs: updatedJobs,
        notifications: noti.notifications,
        adminActivityLog: log.adminActivityLog,
        counters: log.counters,
      }
    }

    case 'ADMIN_CANCEL_BOOKING': {
      const { jobId, reason = 'Cancelled by administrator', actor } = action.payload || {}
      const job = state.jobs.find((j) => j.id === jobId)
      if (!job) return { ...state, lastError: 'Booking not found.' }
      if (!canTransition(job.status, 'cancelled')) {
        return { ...state, lastError: 'Completed or already cancelled bookings cannot be cancelled.' }
      }
      const prevStatus = job.status
      const updatedJobs = state.jobs.map((j) =>
        j.id === jobId
          ? { ...j, status: 'cancelled', cancelReason: String(reason).trim() || 'Cancelled by admin', updatedAt: now }
          : j,
      )
      let noti = pushNotification(
        { ...state, notifications: state.notifications },
        state.counters,
        job.ownerRole,
        job.ownerId,
        jobId,
        'Booking cancelled',
        `${job.ref} was cancelled by administration.`,
        now,
      )
      if (job.assignedProviderId) {
        noti = pushNotification(
          { ...state, notifications: noti.notifications },
          noti.counters,
          'provider',
          job.assignedProviderId,
          jobId,
          'Assigned job cancelled',
          `${job.ref} was cancelled by administration.`,
          now,
        )
      }
      const log = appendAdminActivity(
        state,
        noti.counters,
        {
          actor,
          action: 'Booking cancelled',
          entityType: 'booking',
          entityId: job.ref,
          previousValue: prevStatus,
          newValue: 'cancelled',
        },
        now,
      )
      return {
        ...state,
        lastError: null,
        jobs: updatedJobs,
        notifications: noti.notifications,
        adminActivityLog: log.adminActivityLog,
        counters: log.counters,
      }
    }

    case 'ADMIN_UPDATE_JOB': {
      const { jobId, priority, scheduledDate, scheduledSlot, actor } = action.payload || {}
      const job = state.jobs.find((j) => j.id === jobId)
      if (!job) return { ...state, lastError: 'Booking not found.' }
      if (['completed', 'cancelled'].includes(job.status)) {
        return { ...state, lastError: 'Completed or cancelled bookings cannot be edited.' }
      }
      const allowedPriorities = ['Low', 'Medium', 'High', 'Urgent']
      const nextPriority = priority && allowedPriorities.includes(priority) ? priority : job.priority
      const nextDate = scheduledDate || job.scheduledDate
      const nextSlot = scheduledSlot || job.scheduledSlot
      const updatedJobs = state.jobs.map((j) =>
        j.id === jobId
          ? { ...j, priority: nextPriority, scheduledDate: nextDate, scheduledSlot: nextSlot, updatedAt: now }
          : j,
      )
      const log = appendAdminActivity(
        state,
        state.counters,
        {
          actor,
          action: 'Booking details updated',
          entityType: 'booking',
          entityId: job.ref,
          previousValue: `${job.priority || 'Medium'} · ${job.scheduledDate}`,
          newValue: `${nextPriority || 'Medium'} · ${nextDate}`,
        },
        now,
      )
      return {
        ...state,
        lastError: null,
        jobs: updatedJobs,
        adminActivityLog: log.adminActivityLog,
        counters: log.counters,
      }
    }

    case 'ADMIN_UPDATE_CUSTOMER_STATUS': {
      const { customerId, status, actor } = action.payload || {}
      if (!['active', 'inactive'].includes(status)) return state
      const cust = state.customers.find((c) => c.id === customerId)
      if (!cust) return { ...state, lastError: 'Customer not found.' }
      const prevStatus = cust.accountStatus || 'active'
      const customers = state.customers.map((c) =>
        c.id === customerId ? { ...c, accountStatus: status } : c,
      )
      const log = appendAdminActivity(
        state,
        state.counters,
        {
          actor,
          action: status === 'inactive' ? 'Customer deactivated' : 'Customer activated',
          entityType: 'customer',
          entityId: customerId,
          previousValue: prevStatus,
          newValue: status,
        },
        now,
      )
      return {
        ...state,
        lastError: null,
        customers,
        adminActivityLog: log.adminActivityLog,
        counters: log.counters,
      }
    }

    case 'ADMIN_SET_PROVIDER_STATUS': {
      const { providerId, status, actor } = action.payload || {}
      if (!['active', 'inactive'].includes(status)) return state
      const prov = state.serviceProviders.find((p) => p.id === providerId)
      if (!prov) return { ...state, lastError: 'Provider not found.' }
      const prevStatus = prov.accountStatus || 'active'
      const serviceProviders = state.serviceProviders.map((p) =>
        p.id === providerId
          ? {
              ...p,
              accountStatus: status,
              availability: status === 'inactive' ? 'offline' : p.availability,
            }
          : p,
      )
      const log = appendAdminActivity(
        state,
        state.counters,
        {
          actor,
          action: status === 'inactive' ? 'Provider deactivated' : 'Provider activated',
          entityType: 'provider',
          entityId: providerId,
          previousValue: prevStatus,
          newValue: status,
        },
        now,
      )
      return {
        ...state,
        lastError: null,
        serviceProviders,
        adminActivityLog: log.adminActivityLog,
        counters: log.counters,
      }
    }

    case 'ADMIN_REVIEW_KYC': {
      const { providerId, docKey, status, actor } = action.payload || {}
      if (!['approved', 'rejected', 'pending'].includes(status)) return state
      const existingRec = state.providerKyc?.[providerId] || { docs: {} }
      const prevStatus = existingRec.docs?.[docKey]?.status || 'missing'
      const nextKyc = {
        ...state.providerKyc,
        [providerId]: {
          ...existingRec,
          docs: {
            ...(existingRec.docs || {}),
            [docKey]: { ...(existingRec.docs?.[docKey] || {}), status, reviewedAt: now },
          },
        },
      }
      const log = appendAdminActivity(
        state,
        state.counters,
        {
          actor,
          action: 'Provider KYC reviewed',
          entityType: 'provider',
          entityId: `${providerId}:${docKey}`,
          previousValue: prevStatus,
          newValue: status,
        },
        now,
      )
      return {
        ...state,
        lastError: null,
        providerKyc: nextKyc,
        adminActivityLog: log.adminActivityLog,
        counters: log.counters,
      }
    }

    case 'ADMIN_UPDATE_SERVICE_CONFIG': {
      const { serviceId, description, active, taskId, taskName, taskPrice, taskActive, actor } = action.payload || {}
      const baseSvc = getServiceById(serviceId)
      if (!baseSvc) return { ...state, lastError: 'Service category not found.' }
      const currentOverrides = state.serviceConfigOverrides || {}
      const prevSvcOv = currentOverrides[serviceId] || {}
      let nextSvcOv = { ...prevSvcOv }
      let prevVal = ''
      let newVal = ''
      let label = 'Service updated'

      if (taskId) {
        const baseTask = baseSvc.tasks.find((t) => t.id === taskId)
        if (!baseTask) return { ...state, lastError: 'Task not found.' }
        const prevTaskOv = prevSvcOv.tasks?.[taskId] || {}
        const cleanPrice =
          taskPrice !== undefined && Number.isFinite(Number(taskPrice)) && Number(taskPrice) >= 0
            ? Math.round(Number(taskPrice))
            : (prevTaskOv.price ?? baseTask.price)
        const cleanName =
          typeof taskName === 'string' && taskName.trim()
            ? taskName.trim().slice(0, 80)
            : (prevTaskOv.name ?? baseTask.name)
        const cleanActive = taskActive !== undefined ? Boolean(taskActive) : (prevTaskOv.active !== false)

        prevVal = `${prevTaskOv.name ?? baseTask.name} · ₹${prevTaskOv.price ?? baseTask.price} (${prevTaskOv.active !== false ? 'active' : 'inactive'})`
        newVal = `${cleanName} · ₹${cleanPrice} (${cleanActive ? 'active' : 'inactive'})`
        label = 'Service price / task updated'
        nextSvcOv = {
          ...prevSvcOv,
          tasks: {
            ...(prevSvcOv.tasks || {}),
            [taskId]: { name: cleanName, price: cleanPrice, active: cleanActive },
          },
        }
      } else {
        if (typeof description === 'string' && description.trim()) {
          prevVal = prevSvcOv.description ?? baseSvc.summary
          newVal = description.trim().slice(0, 180)
          nextSvcOv.description = newVal
        }
        if (active !== undefined) {
          prevVal = prevSvcOv.active !== false ? 'active' : 'inactive'
          newVal = active ? 'active' : 'inactive'
          label = active ? 'Service category activated' : 'Service category deactivated'
          nextSvcOv.active = Boolean(active)
        }
      }

      const log = appendAdminActivity(
        state,
        state.counters,
        {
          actor,
          action: label,
          entityType: 'service',
          entityId: taskId ? `${serviceId}/${taskId}` : serviceId,
          previousValue: prevVal,
          newValue: newVal,
        },
        now,
      )
      return {
        ...state,
        lastError: null,
        serviceConfigOverrides: { ...currentOverrides, [serviceId]: nextSvcOv },
        adminActivityLog: log.adminActivityLog,
        counters: log.counters,
      }
    }

    case 'ADMIN_UPDATE_COMPLAINT': {
      const { complaintId, status, internalNotes, resolutionRemarks, actor } = action.payload || {}
      const cmp = state.complaints.find((c) => c.id === complaintId)
      if (!cmp) return { ...state, lastError: 'Complaint not found.' }
      const allowed = ['open', 'under_review', 'escalated', 'resolved', 'closed']
      const nextStatus = status && allowed.includes(status) ? status : cmp.status
      const prevStatus = cmp.status
      const isResolving = nextStatus === 'resolved' && prevStatus !== 'resolved'
      const complaints = state.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status: nextStatus,
              internalNotes: internalNotes !== undefined ? String(internalNotes).slice(0, 500) : c.internalNotes,
              resolutionRemarks:
                resolutionRemarks !== undefined ? String(resolutionRemarks).slice(0, 500) : c.resolutionRemarks,
              resolvedAt: isResolving ? now : c.resolvedAt,
              updatedAt: now,
            }
          : c,
      )
      let noti = { notifications: state.notifications, counters: state.counters }
      if (nextStatus !== prevStatus) {
        noti = pushNotification(
          { ...state, notifications: state.notifications },
          state.counters,
          cmp.raisedByRole || 'customer',
          cmp.raisedById,
          cmp.jobId,
          `Complaint ${nextStatus.replace('_', ' ')}`,
          `Complaint #${cmp.id} status updated to ${nextStatus.replace('_', ' ')}.`,
          now,
        )
      }
      const log = appendAdminActivity(
        state,
        noti.counters,
        {
          actor,
          action:
            nextStatus === 'escalated'
              ? 'Complaint escalated'
              : nextStatus === 'resolved'
                ? 'Complaint resolved'
                : 'Complaint updated',
          entityType: 'complaint',
          entityId: cmp.id,
          previousValue: prevStatus,
          newValue: nextStatus,
        },
        now,
      )
      return {
        ...state,
        lastError: null,
        complaints,
        notifications: noti.notifications,
        adminActivityLog: log.adminActivityLog,
        counters: log.counters,
      }
    }

    case 'ADMIN_MODERATE_REVIEW': {
      const { reviewId, decision, rejectionReason = '', actor } = action.payload || {}
      if (!['approved', 'rejected'].includes(decision)) return state
      const rev = state.reviews.find((r) => r.id === reviewId)
      if (!rev) return { ...state, lastError: 'Review not found.' }
      const currentStatus = rev.moderationStatus || 'pending_review'
      if (currentStatus === decision) {
        return { ...state, lastError: `Review is already ${decision}.` }
      }
      const reviews = state.reviews.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              moderationStatus: decision,
              rejectionReason: decision === 'rejected' ? String(rejectionReason).trim().slice(0, 240) : '',
              moderatedAt: now,
              updatedAt: now,
            }
          : r,
      )
      const noti = pushNotification(
        { ...state, notifications: state.notifications },
        state.counters,
        'customer',
        rev.customerId,
        rev.jobId,
        decision === 'approved' ? 'Review approved (demo)' : 'Review update',
        decision === 'approved'
          ? 'Your demonstration review has been approved in demo moderation.'
          : 'Your demonstration review was not approved during moderation.',
        now,
      )
      const log = appendAdminActivity(
        state,
        noti.counters,
        {
          actor,
          action: decision === 'approved' ? 'Review approved' : 'Review rejected',
          entityType: 'review',
          entityId: rev.id,
          previousValue: currentStatus,
          newValue: decision,
        },
        now,
      )
      return {
        ...state,
        lastError: null,
        reviews,
        notifications: noti.notifications,
        adminActivityLog: log.adminActivityLog,
        counters: log.counters,
      }
    }

    case 'RESET_DEMO':
      return buildInitialPlatformState()

    default:
      return state
  }
}

// ---------- Derived Role-Scoped Selectors (No Hardcoded Stats) ----------

export function selectJobsForSession(state, session) {
  if (!session) return []
  switch (session.role) {
    case 'customer':
    case 'client':
    case 'oem':
      return state.jobs.filter((j) => j.ownerRole === session.role && j.ownerId === session.userId)
    case 'provider':
      return state.jobs.filter(
        (j) =>
          j.assignedProviderId === session.userId ||
          j.rejectedByProviderIds?.includes(session.userId),
      )
    default:
      return []
  }
}

export function selectWarrantiesForSession(state, session) {
  if (!session) return []
  return state.warranties.filter(
    (w) => w.ownerRole === session.role && w.ownerId === session.userId,
  )
}

export function selectComplaintsForSession(state, session) {
  if (!session) return []
  return state.complaints.filter(
    (c) => c.raisedByRole === session.role && c.raisedById === session.userId,
  )
}

export function selectInvoicesForSession(state, session) {
  if (!session) return []
  return state.invoices.filter(
    (inv) => inv.billedRole === session.role && inv.billedToId === session.userId,
  )
}

export function selectReviewsForSession(state, session) {
  if (!session) return []
  if (session.role === 'customer') {
    return state.reviews.filter((r) => r.customerId === session.userId)
  }
  if (session.role === 'provider') {
    return state.reviews.filter((r) => r.providerId === session.userId)
  }
  return []
}

export function selectEarningsForSession(state, session) {
  if (!session || session.role !== 'provider') return []
  return state.earnings.filter((e) => e.providerId === session.userId)
}

export function selectNotificationsForSession(state, session) {
  if (!session) return []
  return state.notifications.filter(
    (n) => n.targetRole === session.role && n.targetUserId === session.userId,
  )
}

export function selectProductsForOem(state, oemId) {
  return state.products.filter((p) => p.oemId === oemId)
}

export function selectSparePartsForOem(state, oemId) {
  const productIds = new Set(selectProductsForOem(state, oemId).map((p) => p.id))
  return state.spareParts.filter((sp) => productIds.has(sp.productId))
}

export function selectSitesForClient(state, clientId) {
  return (state.clientSites || []).filter((s) => s.clientId === clientId)
}

export function selectCustomersForClient(state, clientId) {
  return (state.clientCustomers || []).filter((c) => c.clientId === clientId)
}

export function selectAddressesForCustomer(state, customerId) {
  return (state.savedAddresses || []).filter((a) => a.ownerId === customerId)
}

export function selectPendingReviewsForCustomer(state, customerId) {
  const reviewedJobIds = new Set(
    state.reviews.filter((r) => r.customerId === customerId).map((r) => r.jobId),
  )
  return state.jobs.filter(
    (j) =>
      j.ownerRole === 'customer' &&
      j.ownerId === customerId &&
      j.status === 'completed' &&
      !reviewedJobIds.has(j.id),
  )
}

export function selectRoleMetrics(state, session) {
  const jobs = selectJobsForSession(state, session)
  const warranties = selectWarrantiesForSession(state, session)
  const complaints = selectComplaintsForSession(state, session)
  const invoices = selectInvoicesForSession(state, session)
  const earnings = selectEarningsForSession(state, session)
  const notifications = selectNotificationsForSession(state, session)
  const pendingReviews =
    session?.role === 'customer' ? selectPendingReviewsForCustomer(state, session.userId).length : 0

  return {
    totalJobs: jobs.length,
    openJobs: jobs.filter((j) =>
      ['requested', 'under_review', 'assigned', 'accepted', 'in_progress'].includes(j.status),
    ).length,
    completedJobs: jobs.filter((j) => j.status === 'completed').length,
    cancelledJobs: jobs.filter((j) => j.status === 'cancelled').length,
    activeWarranties: warranties.filter((w) => w.status === 'active').length,
    openComplaints: complaints.filter((c) => c.status !== 'resolved').length,
    pendingReviews,
    totalBilled: invoices
      .filter((inv) => inv.status !== 'void')
      .reduce((sum, inv) => sum + inv.total, 0),
    unpaidInvoices: invoices.filter((inv) => inv.status === 'issued' && inv.balanceDue > 0).length,
    totalEarnings: earnings.reduce((sum, e) => sum + e.payoutAmount, 0),
    pendingEarnings: earnings
      .filter((e) => e.status === 'pending')
      .reduce((sum, e) => sum + e.payoutAmount, 0),
    settledEarnings: earnings
      .filter((e) => e.status === 'settled')
      .reduce((sum, e) => sum + e.payoutAmount, 0),
    unreadNotifications: notifications.filter((n) => !n.read).length,
  }
}

export function selectEligibleProvidersForJob(state, job) {
  return rankEligibleProviders(state.serviceProviders, job, state.jobs)
}

export function selectPrimaryAndUpcomingJobs(jobs = []) {
  const rankStatus = (status) => {
    if (status === 'in_progress') return 0
    if (status === 'accepted') return 1
    if (status === 'assigned') return 2
    if (status === 'requested' || status === 'under_review') return 3
    return 99
  }
  const parseSchedule = (job) => {
    const parsed = Date.parse(job.scheduledDate || '')
    return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER
  }
  const active = (jobs || [])
    .filter((j) => rankStatus(j.status) < 99)
    .sort((a, b) => {
      const diff = rankStatus(a.status) - rankStatus(b.status)
      if (diff !== 0) return diff
      const schedDiff = parseSchedule(a) - parseSchedule(b)
      if (schedDiff !== 0) return schedDiff
      return (a.createdAt || 0) - (b.createdAt || 0)
    })

  const primary = active[0] || null
  // Upcoming visits exclude in_progress, completed, cancelled, AND the primary tracking record
  const upcoming = active.filter(
    (j) =>
      j.id !== primary?.id &&
      ['accepted', 'assigned', 'requested', 'under_review'].includes(j.status),
  )
  return { primary, upcoming }
}

export function selectProviderName(state, providerId) {
  if (!providerId) return 'Unassigned'
  return state.serviceProviders.find((p) => p.id === providerId)?.name || 'Unknown provider'
}

export { seed }
