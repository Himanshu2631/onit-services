// Pure provider analytics, payout policy, OTP verification, and KYC progress helpers.
// All financial figures and OTP codes are fictional demonstration values.

const DAY_MS = 86400000

// Separate completion OTP — strictly decoupled from login DEMO_OTP (123456)
export const PROVIDER_COMPLETION_OTP = '482910'

export const DECLINE_REASONS = Object.freeze([
  'Schedule conflict',
  'Outside current service area',
  'Missing required tools or parts',
  'Current workload full',
  'Other',
])

export const DEFAULT_DEMO_PAYOUT_POLICY = Object.freeze({
  label: 'Illustrative demo payout share (70%–75% of sample visit charge)',
  defaultRatio: 0.72,
  note: 'Sample prototype calculation only — not an official OniT commission policy.',
})

export function validateCompletionOtp(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 6)
  if (digits.length !== 6) return 'Enter all 6 digits of the customer confirmation OTP.'
  if (digits !== PROVIDER_COMPLETION_OTP) {
    return `Incorrect demo OTP. Use ${PROVIDER_COMPLETION_OTP} to confirm completion.`
  }
  return ''
}

export function computeProviderReviews(reviews = [], providerId) {
  // Strictly include ONLY approved reviews belonging to this provider
  const eligible = (reviews || []).filter(
    (r) => r.providerId === providerId && r.moderationStatus === 'approved',
  )
  const count = eligible.length
  const average =
    count > 0
      ? Number((eligible.reduce((sum, r) => sum + (Number(r.stars) || 0), 0) / count).toFixed(1))
      : null
  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const hits = eligible.filter((r) => Math.round(Number(r.stars)) === stars).length
    return {
      stars,
      count: hits,
      pct: count > 0 ? Math.round((hits / count) * 100) : 0,
    }
  })
  return { eligible, count, average, distribution }
}

function isSameLocalDay(ts, refMs) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return false
  const a = new Date(ts)
  const b = new Date(refMs)
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function computeProviderSummary(
  providerId,
  jobs = [],
  earnings = [],
  reviews = [],
  now = Date.now(),
) {
  const assignedJobs = jobs.filter((j) => j.assignedProviderId === providerId)
  const pendingRequests = assignedJobs.filter((j) => j.status === 'assigned').length
  const acceptedCount = assignedJobs.filter((j) => j.status === 'accepted').length
  const inProgressCount = assignedJobs.filter((j) => j.status === 'in_progress').length
  const activeJobs = acceptedCount + inProgressCount
  const completedJobs = assignedJobs.filter((j) => j.status === 'completed')
  const completedToday = completedJobs.filter((j) => isSameLocalDay(j.completedAt, now)).length
  const cancelledJobs = assignedJobs.filter((j) => j.status === 'cancelled').length

  const ownEarnings = earnings.filter((e) => e.providerId === providerId)
  const weekCutoff = now - 7 * DAY_MS
  const monthCutoff = now - 30 * DAY_MS

  const todayEarnings = ownEarnings
    .filter((e) => isSameLocalDay(e.recordedAt, now))
    .reduce((sum, e) => sum + (e.payoutAmount || 0), 0)
  const weekEarnings = ownEarnings
    .filter((e) => typeof e.recordedAt === 'number' && e.recordedAt >= weekCutoff && e.recordedAt <= now)
    .reduce((sum, e) => sum + (e.payoutAmount || 0), 0)
  const monthEarnings = ownEarnings
    .filter((e) => typeof e.recordedAt === 'number' && e.recordedAt >= monthCutoff && e.recordedAt <= now)
    .reduce((sum, e) => sum + (e.payoutAmount || 0), 0)
  const pendingSettlements = ownEarnings
    .filter((e) => e.status === 'pending')
    .reduce((sum, e) => sum + (e.payoutAmount || 0), 0)
  const paidSettlements = ownEarnings
    .filter((e) => e.status === 'settled')
    .reduce((sum, e) => sum + (e.payoutAmount || 0), 0)
  const totalEarnings = ownEarnings.reduce((sum, e) => sum + (e.payoutAmount || 0), 0)

  const reviewStats = computeProviderReviews(reviews, providerId)

  return {
    pendingRequests,
    acceptedCount,
    inProgressCount,
    activeJobs,
    completedToday,
    totalCompleted: completedJobs.length,
    cancelledJobs,
    todayEarnings,
    weekEarnings,
    monthEarnings,
    pendingSettlements,
    paidSettlements,
    totalEarnings,
    avgRating: reviewStats.average,
    reviewCount: reviewStats.count,
    ratingDistribution: reviewStats.distribution,
  }
}

export function computeProviderEarningsSeries(earnings = [], rangeDays = 30, now = Date.now()) {
  const bucketCount = rangeDays <= 7 ? 7 : 6
  const span = rangeDays / bucketCount
  const start = now - rangeDays * DAY_MS
  const buckets = Array.from({ length: bucketCount }, (_, idx) => {
    const bStart = start + idx * span * DAY_MS
    const bEnd = idx === bucketCount - 1 ? now + 1 : start + (idx + 1) * span * DAY_MS
    return {
      label: new Date(bStart).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      start: bStart,
      end: bEnd,
      payout: 0,
      gross: 0,
    }
  })

  for (const entry of earnings) {
    if (typeof entry.recordedAt !== 'number' || entry.recordedAt < start || entry.recordedAt > now) {
      continue
    }
    const target = buckets.find((b) => entry.recordedAt >= b.start && entry.recordedAt < b.end)
    if (target) {
      target.payout += entry.payoutAmount || 0
      target.gross += entry.grossAmount || 0
    }
  }

  return buckets.map(({ label, payout, gross }) => ({ label, payout, gross }))
}

export const KYC_DOC_SLOTS = Object.freeze([
  { key: 'identity', label: 'Identity check (sample)', description: 'Fictional ID placeholder — do not upload real Aadhaar or PAN.' },
  { key: 'address', label: 'Address proof (sample)', description: 'Simulated local utility placeholder — no real bills required.' },
  { key: 'skills', label: 'Skill certificate (sample)', description: 'Placeholder trade training record for demo display.' },
])

export function computeKycProgress(kycRecord = {}) {
  const statuses = KYC_DOC_SLOTS.map((slot) => kycRecord?.[slot.key]?.status || 'not_submitted')
  const completedCount = statuses.filter((s) => s === 'sample_submitted' || s === 'demo_verified').length
  const pct = Math.round((completedCount / KYC_DOC_SLOTS.length) * 100)
  return { completedCount, total: KYC_DOC_SLOTS.length, pct }
}
