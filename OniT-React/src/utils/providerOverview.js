// Pure aggregator for the redesigned Partner Dashboard Overview.
// Reuses every canonical Partner Dashboard helper as the single source of truth.
// Zero duplicated calculations, zero hardcoded names, counts, dates, or fake insights.

import { getFirstName, getTimeBasedGreeting } from './customerOverview.js'
import { computeProviderReviews } from './providerAnalytics.js'
import {
  computeCalendarSnapshot,
  enrichProviderEarnings,
  formatInr,
} from './providerEarnings.js'
import {
  enrichProviderJobs,
  parseSlotStartMinutes,
  toLocalDateKey,
} from './providerJobs.js'
import { computeKycSummary } from './providerKyc.js'
import { computeProviderProfileCompleteness } from './providerProfile.js'
import {
  enrichIncomingRequests,
  findScheduleConflicts,
} from './providerRequests.js'
import { enrichProviderSupportRequests } from './providerSupport.js'

export { getFirstName, getTimeBasedGreeting, formatInr }

export function formatTodayHeaderDate(now = Date.now()) {
  return new Date(now).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// Audits full date + start/end slot timestamps strictly:
// 1. Currently in_progress job
// 2. Accepted job whose scheduled slot is currently active (start <= now < end)
// 3. Earliest upcoming accepted job (start > now)
// 4. Earliest uncompleted past-due accepted job (clearly flagged isPastSlot)
export function selectOverviewFeaturedJob(enrichedJobs = [], now = Date.now()) {
  const confirmed = (Array.isArray(enrichedJobs) ? enrichedJobs : []).filter(
    (j) => j && ['in_progress', 'accepted'].includes(j.status),
  )
  if (confirmed.length === 0) return null

  const inProgress = confirmed
    .filter((j) => j.status === 'in_progress')
    .sort((a, b) => (a.scheduledStartMs ?? 0) - (b.scheduledStartMs ?? 0))
  if (inProgress.length > 0) return { ...inProgress[0], featureKind: 'in_progress' }

  const accepted = confirmed.filter((j) => j.status === 'accepted')
  const currentlyActive = accepted
    .filter(
      (j) =>
        Number.isFinite(j.scheduledStartMs) &&
        Number.isFinite(j.scheduledEndMs) &&
        j.scheduledStartMs <= now &&
        now < j.scheduledEndMs,
    )
    .sort((a, b) => a.scheduledStartMs - b.scheduledStartMs)
  if (currentlyActive.length > 0) {
    return { ...currentlyActive[0], featureKind: 'active_slot' }
  }

  const upcoming = accepted
    .filter((j) => Number.isFinite(j.scheduledStartMs) && j.scheduledStartMs > now)
    .sort((a, b) => a.scheduledStartMs - b.scheduledStartMs)
  if (upcoming.length > 0) {
    return { ...upcoming[0], featureKind: 'upcoming' }
  }

  const overdueAccepted = accepted
    .sort((a, b) => (a.scheduledStartMs ?? 0) - (b.scheduledStartMs ?? 0))
  return { ...overdueAccepted[0], featureKind: 'past_due' }
}

export function buildOverviewDailySummary({
  isOnline = true,
  inProgressCount = 0,
  activeCount = 0,
  incomingCount = 0,
  todayConfirmedCount = 0,
  completedTodayCount = 0,
} = {}) {
  if (!isOnline) {
    return "You're offline. Update your availability to receive eligible job requests."
  }
  if (inProgressCount > 0) {
    return `You have ${inProgressCount} ${inProgressCount === 1 ? 'service' : 'services'} currently in progress.`
  }
  if (activeCount > 0 && incomingCount > 0) {
    return `You have ${activeCount} active ${activeCount === 1 ? 'job' : 'jobs'} and ${incomingCount} new ${incomingCount === 1 ? 'request' : 'requests'} to review.`
  }
  if (incomingCount > 0) {
    return `You have ${incomingCount} new ${incomingCount === 1 ? 'request' : 'requests'} to review.`
  }
  if (todayConfirmedCount > 0) {
    return `You have ${todayConfirmedCount} ${todayConfirmedCount === 1 ? 'appointment' : 'appointments'} scheduled today.`
  }
  if (completedTodayCount > 0) {
    return "You're all caught up for today."
  }
  return "You're ready for new requests."
}

export function computeProviderOverviewBundle({
  provider,
  jobs = [],
  earnings = [],
  reviews = [],
  providerKyc = {},
  providerSupport = [],
  pincodeCoverage = [],
  now = Date.now(),
} = {}) {
  const providerId = provider?.id
  const todayKey = toLocalDateKey(new Date(now))
  const isOnline = provider?.availability === 'available'

  const ownJobs = enrichProviderJobs({ jobs, earnings, providerId, provider, now })
  const incoming = enrichIncomingRequests({ jobs, provider, pincodeCoverage, todayKey })
  const allEarnings = enrichProviderEarnings({ earnings, jobs, providerId })
  const earningsSnapshot = computeCalendarSnapshot(allEarnings, now)
  const pendingEarnings = allEarnings.filter((e) => e.status === 'pending')
  const pendingAmount = pendingEarnings.reduce((s, e) => s + e.payoutAmount, 0)
  const settledAmount = allEarnings
    .filter((e) => e.status === 'settled')
    .reduce((s, e) => s + e.payoutAmount, 0)

  const reviewStats = computeProviderReviews(reviews, providerId)
  const kycRecord = providerKyc?.[providerId] || {}
  const kycSummary = computeKycSummary(kycRecord)
  const completeness = computeProviderProfileCompleteness({ provider, kycRecord })
  const supportReqs = enrichProviderSupportRequests({
    requests: providerSupport,
    jobs,
    providerId,
  })
  const openSupport = supportReqs.filter((s) => ['open', 'in_progress'].includes(s.status))

  const activeJobs = ownJobs.filter((j) => ['accepted', 'in_progress'].includes(j.status))
  const inProgressCount = ownJobs.filter((j) => j.status === 'in_progress').length
  const completedTodayJobs = ownJobs.filter((j) => {
    if (j.status !== 'completed') return false
    if (typeof j.completedAt === 'number' && Number.isFinite(j.completedAt)) {
      return toLocalDateKey(new Date(j.completedAt)) === todayKey
    }
    return false
  })

  // Today's confirmed schedule — sorted strictly chronologically (excludes unaccepted requests)
  const todaysSchedule = ownJobs
    .filter((j) => j.dateKey === todayKey && ['accepted', 'in_progress', 'completed'].includes(j.status))
    .sort((a, b) => parseSlotStartMinutes(a.scheduledSlot) - parseSlotStartMinutes(b.scheduledSlot))

  const featuredJob = selectOverviewFeaturedJob(ownJobs, now)

  // Recent completed/cancelled jobs (up to 5, never duplicating active/featured jobs)
  const recentJobs = ownJobs
    .filter((j) => ['completed', 'cancelled'].includes(j.status))
    .sort((a, b) => (b.completedAt || b.updatedAt || b.createdAt || 0) - (a.completedAt || a.updatedAt || a.createdAt || 0))
    .slice(0, 5)

  // Check for overlapping confirmed appointments
  let hasScheduleConflict = false
  for (const job of activeJobs) {
    if (findScheduleConflicts(job, activeJobs).conflicts.length > 0) {
      hasScheduleConflict = true
      break
    }
  }

  // Up to 3 genuine, data-backed attention items (avoid repeating KYC warning if profile card handles it)
  const attentionItems = []
  if (hasScheduleConflict) {
    attentionItems.push({
      key: 'conflict',
      tone: 'amber',
      title: 'Schedule conflict',
      desc: 'Two confirmed appointments have overlapping time slots.',
      cta: 'Review schedule',
      to: '/provider/jobs',
    })
  }
  if (pendingAmount > 0) {
    attentionItems.push({
      key: 'pending_payment',
      tone: 'amber',
      title: 'Pending payment',
      desc: null,
      amount: pendingAmount,
      cta: 'View payment',
      to: '/provider/earnings',
    })
  }
  if (openSupport.length > 0) {
    attentionItems.push({
      key: 'open_support',
      tone: 'blue',
      title: 'Open support request',
      desc: `Reference #${openSupport[0].id} is currently ${openSupport[0].statusMeta.label.toLowerCase()}.`,
      cta: 'View request',
      to: '/provider/support',
    })
  }
  if (kycSummary.awaitingCount > 0 && kycSummary.remainingCount === 0 && attentionItems.length < 3) {
    attentionItems.push({
      key: 'kyc_review',
      tone: 'teal',
      title: 'Pending KYC verification',
      desc: `${kycSummary.awaitingCount} submitted sample ${kycSummary.awaitingCount === 1 ? 'document is' : 'documents are'} awaiting verification.`,
      cta: 'View documents',
      to: '/provider/kyc',
    })
  }

  // Determine dashboard state (A–F)
  let dashState = 'ready_empty'
  if (inProgressCount > 0) dashState = 'active_service'
  else if (featuredJob) dashState = 'upcoming_appointments'
  else if (incoming.length > 0) dashState = 'incoming_only'
  else if (!isOnline) dashState = 'offline'
  else if (completedTodayJobs.length > 0) dashState = 'done_today'

  return {
    todayKey,
    todayLabel: formatTodayHeaderDate(now),
    isOnline,
    dashState,
    summarySentence: buildOverviewDailySummary({
      isOnline,
      inProgressCount,
      activeCount: activeJobs.length,
      incomingCount: incoming.length,
      todayConfirmedCount: todaysSchedule.filter((j) => ['accepted', 'in_progress'].includes(j.status)).length,
      completedTodayCount: completedTodayJobs.length,
    }),
    kpis: {
      newRequests: incoming.length,
      activeJobs: activeJobs.length,
      completedToday: completedTodayJobs.length,
      rating: reviewStats.average,
      reviewCount: reviewStats.count,
    },
    featuredJob,
    incomingTop3: incoming.slice(0, 3),
    incomingTotal: incoming.length,
    todaysSchedule,
    recentJobs,
    earningsSnapshot,
    pendingAmount,
    settledAmount,
    totalEarningsAll: pendingAmount + settledAmount,
    attentionItems: attentionItems.slice(0, 3),
    completeness,
    kycSummary,
    showProfileCard: completeness.pct < 100,
  }
}
