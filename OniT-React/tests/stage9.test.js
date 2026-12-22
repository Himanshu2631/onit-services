import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEMO_SEED_VERSION } from '../src/data/mockData.js'
import { DEMO_OTP } from '../src/utils/auth.js'
import { checkProviderEligibility, searchPublicTechnicians } from '../src/utils/dispatch.js'
import { computeClientKpis } from '../src/utils/clientAnalytics.js'
import { computeTicketTat } from '../src/utils/oemAnalytics.js'
import {
  computeKycProgress,
  computeProviderReviews,
  computeProviderSummary,
  PROVIDER_COMPLETION_OTP,
  validateCompletionOtp,
} from '../src/utils/providerAnalytics.js'
import { sanitizeV2State } from '../src/utils/migration.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectEarningsForSession,
  selectJobsForSession,
  selectPendingReviewsForCustomer,
} from '../src/utils/workflow.js'

test('Provider record filtering and demo account switching isolate records cleanly', () => {
  let state = buildInitialPlatformState()
  const arjunSession = { role: 'provider', userId: 'prov-401', name: 'Arjun Mehta' }
  const ajaySession = { role: 'provider', userId: 'prov-405', name: 'Ajay Verma' }

  const arjunJobs = selectJobsForSession(state, arjunSession)
  const ajayJobs = selectJobsForSession(state, ajaySession)
  assert.ok(arjunJobs.length >= 4)
  assert.ok(arjunJobs.every((j) => j.assignedProviderId === 'prov-401' || j.rejectedByProviderIds?.includes('prov-401')))
  assert.ok(ajayJobs.every((j) => j.assignedProviderId === 'prov-405' || j.rejectedByProviderIds?.includes('prov-405')))

  // Demo switch preserves shared jobs across all roles
  const jobCount = state.jobs.length
  state = platformReducer(state, { type: 'DEMO_LOGIN', role: 'provider', session: ajaySession })
  assert.equal(state.session?.userId, 'prov-405')
  assert.equal(state.jobs.length, jobCount)
})

test('Availability toggle blocks new assignments without cancelling existing active jobs', () => {
  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'SET_PROVIDER_AVAILABILITY',
    payload: { providerId: 'prov-401', availability: 'offline' },
  })
  // Existing accepted job remains intact
  assert.equal(state.jobs.find((j) => j.id === 'job-401')?.status, 'accepted')
  // Offline provider excluded from public discovery & eligibility checks
  assert.equal(
    searchPublicTechnicians(state.serviceProviders, { availability: 'available' }).some(
      (p) => p.id === 'prov-401',
    ),
    false,
  )
  const draft = { serviceId: 'ro-services', pincode: '201014', areaIndex: 0, rejectedByProviderIds: [] }
  const arjun = state.serviceProviders.find((p) => p.id === 'prov-401')
  assert.equal(checkProviderEligibility(arjun, draft, state.jobs).eligible, false)

  // Toggle back online restores eligibility
  state = platformReducer(state, {
    type: 'SET_PROVIDER_AVAILABILITY',
    payload: { providerId: 'prov-401', availability: 'available' },
  })
  const arjunOnline = state.serviceProviders.find((p) => p.id === 'prov-401')
  assert.equal(checkProviderEligibility(arjunOnline, draft, state.jobs).eligible, true)
})

test('Skill and service area updates adjust eligibility without altering historical jobs', () => {
  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'UPDATE_PROVIDER_SKILLS',
    payload: { providerId: 'prov-403', skills: ['electrician'], primarySkill: 'electrician' },
  })
  state = platformReducer(state, {
    type: 'UPDATE_PROVIDER_AREAS',
    payload: { providerId: 'prov-403', pincodes: ['201309'] },
  })
  const vikram = state.serviceProviders.find((p) => p.id === 'prov-403')
  assert.equal(
    checkProviderEligibility(vikram, { serviceId: 'carpenter', pincode: '201309', rejectedByProviderIds: [] }, state.jobs).eligible,
    false,
  )
  assert.equal(
    checkProviderEligibility(vikram, { serviceId: 'electrician', pincode: '201014', rejectedByProviderIds: [] }, state.jobs).eligible,
    false,
  )
  // Historical completed job retains original snapshot
  assert.equal(state.jobs.find((j) => j.id === 'job-208')?.assignedProviderId, 'prov-403')
})

test('Job accept, decline reason and reassignment keep customer request active without bouncing back', () => {
  let state = buildInitialPlatformState()
  // prov-401 declines newly assigned job-502
  state = platformReducer(state, {
    type: 'REJECT_JOB',
    payload: { jobId: 'job-502', providerId: 'prov-401', reason: 'Schedule conflict' },
    now: 1000,
  })
  const declined = state.jobs.find((j) => j.id === 'job-502')
  assert.equal(declined.status, 'requested')
  assert.equal(declined.assignedProviderId, null)
  assert.ok(declined.rejectedByProviderIds.includes('prov-401'))

  // Re-assigning back to prov-401 must be rejected by eligibility guard
  state = platformReducer(state, {
    type: 'ASSIGN_TECHNICIAN',
    payload: { jobId: 'job-502', providerId: 'prov-401' },
    now: 2000,
  })
  assert.equal(state.jobs.find((j) => j.id === 'job-502')?.assignedProviderId, null)
  assert.ok(state.lastError)

  // Another eligible provider (prov-403) can be assigned and accept it
  state = platformReducer(state, {
    type: 'ASSIGN_TECHNICIAN',
    payload: { jobId: 'job-502', providerId: 'prov-403' },
    now: 3000,
  })
  state = platformReducer(state, {
    type: 'ACCEPT_JOB',
    payload: { jobId: 'job-502', providerId: 'prov-403' },
    now: 4000,
  })
  assert.equal(state.jobs.find((j) => j.id === 'job-502')?.status, 'accepted')
  assert.ok(state.jobs.find((j) => j.id === 'job-502')?.acceptedAt === 4000)
})

test('Completion OTP is separate from login OTP, blocks invalid codes and prevents duplicate earnings', () => {
  assert.notEqual(PROVIDER_COMPLETION_OTP, DEMO_OTP)
  assert.ok(validateCompletionOtp('000000'))
  assert.ok(validateCompletionOtp(DEMO_OTP))
  assert.equal(validateCompletionOtp(PROVIDER_COMPLETION_OTP), '')

  let state = buildInitialPlatformState()
  // Wrong OTP must NOT complete job
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: {
      jobId: 'job-401',
      providerId: 'prov-401',
      requireOtp: true,
      completionOtp: '111111',
    },
    now: 5000,
  })
  assert.equal(state.jobs.find((j) => j.id === 'job-401')?.status, 'accepted')
  assert.ok(state.lastError)

  // Valid completion OTP completes job and records earning once
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: {
      jobId: 'job-401',
      providerId: 'prov-401',
      requireOtp: true,
      completionOtp: PROVIDER_COMPLETION_OTP,
      completionMeta: { workPerformed: 'Replaced filter cartridge' },
    },
    now: 6000,
  })
  assert.equal(state.jobs.find((j) => j.id === 'job-401')?.status, 'completed')
  assert.equal(state.earnings.filter((e) => e.jobId === 'job-401').length, 1)

  // Replay completion fails safely with zero duplicate earnings
  const before = state.earnings.length
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: { jobId: 'job-401', providerId: 'prov-401', requireOtp: true, completionOtp: PROVIDER_COMPLETION_OTP },
    now: 7000,
  })
  assert.equal(state.earnings.length, before)
})

test('Cross-role completion syncs Customer review eligibility, Corporate KPIs and OEM TAT metrics', () => {
  let state = buildInitialPlatformState()

  // A. Customer job-205 completed by prov-401 -> appears in customer pending reviews
  state = platformReducer(state, {
    type: 'START_JOB',
    payload: { jobId: 'job-205', providerId: 'prov-401' },
    now: 10000,
  })
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: { jobId: 'job-205', providerId: 'prov-401', requireOtp: true, completionOtp: PROVIDER_COMPLETION_OTP },
    now: 12000,
  })
  assert.ok(selectPendingReviewsForCustomer(state, 'cust-101').some((j) => j.id === 'job-205'))

  // B. Corporate job-307 completed by prov-403 -> increments corporate resolved KPI
  const corpBefore = computeClientKpis(
    selectJobsForSession(state, { role: 'client', userId: 'client-201' }),
    state.invoices,
  )
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: { jobId: 'job-307', providerId: 'prov-403', requireOtp: true, completionOtp: PROVIDER_COMPLETION_OTP },
    now: Date.now(),
  })
  const corpAfter = computeClientKpis(
    selectJobsForSession(state, { role: 'client', userId: 'client-201' }),
    state.invoices,
  )
  assert.equal(corpAfter.resolved, corpBefore.resolved + 1)

  // C. OEM job-401 completed -> TAT freezes cleanly as resolved
  const oemJob = state.jobs.find((j) => j.id === 'job-401')
  const finishTs = oemJob.createdAt + 4 * 3600000
  state = platformReducer(state, {
    type: 'COMPLETE_JOB',
    payload: { jobId: 'job-401', providerId: 'prov-401', requireOtp: true, completionOtp: PROVIDER_COMPLETION_OTP },
    now: finishTs,
  })
  const tat = computeTicketTat(state.jobs.find((j) => j.id === 'job-401'), finishTs + 999 * 3600000)
  assert.equal(tat.state, 'resolved_within_target')
})

test('Provider earnings, settlements, approved-only ratings, KYC progress and seed migration stay accurate', () => {
  const state = buildInitialPlatformState()
  const arjunSession = { role: 'provider', userId: 'prov-401' }
  const summary = computeProviderSummary('prov-401', state.jobs, state.earnings, state.reviews)
  assert.equal(summary.totalEarnings, summary.pendingSettlements + summary.paidSettlements)
  assert.ok(selectEarningsForSession(state, arjunSession).length >= 3)

  // Pending moderation review must NOT alter approved provider rating
  const reviewsWithPending = [
    ...state.reviews,
    { id: 'rev-pend', jobId: 'job-x', providerId: 'prov-401', stars: 1, moderationStatus: 'pending_review' },
  ]
  const cleanStats = computeProviderReviews(state.reviews, 'prov-401')
  const withPendingStats = computeProviderReviews(reviewsWithPending, 'prov-401')
  assert.equal(withPendingStats.average, cleanStats.average)
  assert.equal(withPendingStats.count, cleanStats.count)

  // KYC progress tracks fictional placeholder slots accurately
  const kycProg = computeKycProgress(state.providerKyc['prov-401'])
  assert.equal(kycProg.completedCount, 3)
  assert.equal(kycProg.pct, 100)

  // Migrating from v2 to v3 preserves existing records and updates seed version cleanly
  const migrated = sanitizeV2State({ ...state, demoSeedVersion: 2 })
  assert.equal(migrated.state.demoSeedVersion, DEMO_SEED_VERSION)
  assert.equal(
    new Set(migrated.state.jobs.map((j) => j.id)).size,
    migrated.state.jobs.length,
  )
})
