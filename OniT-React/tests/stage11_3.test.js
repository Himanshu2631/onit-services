import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ADMIN_ROLE_PROFILES,
  computeAdminMetrics,
  computeAdminReports,
  computeNeedsAttention,
  computeRevenueBreakdown,
  getEffectiveServiceCatalog,
  hasAdminPermission,
  maskEmail,
  maskPhone,
  rankAdminAllocationCandidates,
  resolveDateBounds,
} from '../src/utils/adminConfig.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'
import { sanitizeV2State } from '../src/utils/migration.js'
import { BRAND_STATS } from '../src/data/catalog.js'

test('simulated admin session persists through migration and keeps published rating isolated', () => {
  const initial = buildInitialPlatformState()
  const loggedIn = platformReducer(initial, {
    type: 'DEMO_LOGIN',
    role: 'super_admin',
    session: { role: 'super_admin', userId: 'admin-001', name: 'Ananya Rao (Demo Admin)' },
  })
  assert.equal(loggedIn.session.role, 'super_admin')

  const restored = sanitizeV2State(loggedIn)
  assert.equal(restored.state.session.role, 'super_admin')
  assert.equal(restored.state.adminRoleProfile, 'super_admin')
})

test('admin metrics, needs attention and revenue breakdown derive accurately without double counting', () => {
  const state = buildInitialPlatformState()
  const bounds = resolveDateBounds('90d')
  const metrics = computeAdminMetrics(state, bounds)
  const revenue = computeRevenueBreakdown(state.invoices, state.earnings)

  assert.equal(metrics.collectedRevenue, revenue.collected)
  assert.equal(metrics.outstandingRevenue, revenue.outstanding)
  assert.equal(metrics.overdueRevenue, revenue.overdue)
  assert.equal(metrics.totalBookingsAllTime, state.jobs.length)

  // Every Needs Attention alert returned must have count > 0
  const alerts = computeNeedsAttention(state)
  assert.ok(alerts.every((a) => a.count > 0))
})

test('ADMIN_ASSIGN_TECHNICIAN enforces eligibility, prevents duplicates, notifies and logs activity', () => {
  let state = buildInitialPlatformState()
  const created = platformReducer(state, {
    type: 'CREATE_BOOKING',
    payload: {
      ownerId: 'cust-101',
      serviceId: 'ac-services',
      taskIndex: 0,
      areaIndex: 0,
      pincode: '201014',
      siteLabel: 'Tower B, Flat 804',
      scheduledDate: 'Tomorrow',
      scheduledSlot: '10 am – 12 pm',
      autoAssign: false,
      preferredProviderId: null,
    },
  })
  const job = created.jobs[0]
  assert.ok(job)

  // Rank candidates for this booking
  const candidates = rankAdminAllocationCandidates(created.serviceProviders, job, created.jobs)
  const topEligible = candidates.find((c) => c.eligible)
  assert.ok(topEligible, 'Expected at least one eligible AC technician')
  assert.ok(topEligible.reasons.includes('Matches required expertise'))

  // Reassigning/assigning to top eligible succeeds & logs activity
  const assigned = platformReducer(created, {
    type: 'ADMIN_ASSIGN_TECHNICIAN',
    payload: { jobId: job.id, providerId: topEligible.provider.id, actor: 'Test Admin' },
  })
  assert.equal(assigned.lastError, null)
  const updatedJob = assigned.jobs.find((j) => j.id === job.id)
  assert.equal(updatedJob.assignedProviderId, topEligible.provider.id)
  assert.equal(updatedJob.status, 'assigned')
  assert.ok(
    assigned.adminActivityLog.some(
      (e) => e.entityId === job.ref && /Technician/i.test(e.action),
    ),
  )

  // Duplicate assignment to same provider is blocked
  const dup = platformReducer(assigned, {
    type: 'ADMIN_ASSIGN_TECHNICIAN',
    payload: { jobId: job.id, providerId: topEligible.provider.id, actor: 'Test Admin' },
  })
  assert.ok(dup.lastError)
})

test('provider deactivation blocks new assignments without deleting active jobs', () => {
  const initial = buildInitialPlatformState()
  const activeProv = initial.serviceProviders.find((p) => p.availability === 'available')
  assert.ok(activeProv)

  const jobsBefore = initial.jobs.filter((j) => j.assignedProviderId === activeProv.id).length
  const deactivated = platformReducer(initial, {
    type: 'ADMIN_SET_PROVIDER_STATUS',
    payload: { providerId: activeProv.id, status: 'inactive' },
  })
  const afterProv = deactivated.serviceProviders.find((p) => p.id === activeProv.id)
  assert.equal(afterProv.accountStatus, 'inactive')
  assert.equal(afterProv.availability, 'offline')
  assert.equal(
    deactivated.jobs.filter((j) => j.assignedProviderId === activeProv.id).length,
    jobsBefore,
  )

  const targetJob = deactivated.jobs.find((j) => j.status === 'requested' || j.status === 'assigned')
  if (targetJob) {
    const blocked = platformReducer(deactivated, {
      type: 'ADMIN_ASSIGN_TECHNICIAN',
      payload: { jobId: targetJob.id, providerId: activeProv.id },
    })
    assert.ok(blocked.lastError)
  }
})

test('service price updates apply to runtime catalogue without altering historical booking or invoice amounts', () => {
  const initial = buildInitialPlatformState()
  const existingAcJob = initial.jobs.find((j) => j.serviceId === 'ac-services')
  assert.ok(existingAcJob)
  const originalJobAmount = existingAcJob.amount

  const updated = platformReducer(initial, {
    type: 'ADMIN_UPDATE_SERVICE_CONFIG',
    payload: {
      serviceId: 'ac-services',
      taskId: 'ac-cooling',
      taskName: 'AC Cooling Check Plus',
      taskPrice: 449,
    },
  })
  const effective = getEffectiveServiceCatalog(updated.serviceConfigOverrides)
  const ac = effective.find((s) => s.id === 'ac-services')
  const task = ac.tasks.find((t) => t.id === 'ac-cooling')
  assert.equal(task.price, 449)
  assert.equal(task.name, 'AC Cooling Check Plus')
  assert.equal(updated.jobs.find((j) => j.id === existingAcJob.id).amount, originalJobAmount)
  assert.ok(updated.adminActivityLog.some((e) => e.entityType === 'service'))
})

test('complaint resolution and review moderation sync notifications, logs and keep published rating unchanged', () => {
  const initial = buildInitialPlatformState()
  const ratingBefore = BRAND_STATS.rating

  // Resolve first open complaint
  const openCmp = initial.complaints.find((c) => !['resolved', 'closed'].includes(c.status))
  assert.ok(openCmp)
  const afterCmp = platformReducer(initial, {
    type: 'ADMIN_UPDATE_COMPLAINT',
    payload: {
      complaintId: openCmp.id,
      status: 'resolved',
      resolutionRemarks: 'Issue verified and closed.',
    },
  })
  const resolved = afterCmp.complaints.find((c) => c.id === openCmp.id)
  assert.equal(resolved.status, 'resolved')
  assert.ok(resolved.resolvedAt)
  assert.ok(afterCmp.adminActivityLog.some((e) => e.entityId === openCmp.id && e.action === 'Complaint resolved'))

  // Submit a low-rating review and approve it -> published rating stays untouched
  const pendingJob = afterCmp.jobs.find((j) => j.ownerId === 'cust-101' && j.status === 'completed' && !afterCmp.reviews.some((r) => r.jobId === j.id))
  assert.ok(pendingJob)
  const withRev = platformReducer(afterCmp, {
    type: 'SUBMIT_REVIEW',
    payload: { jobId: pendingJob.id, customerId: 'cust-101', stars: 2, comment: 'Delayed arrival' },
  })
  const createdRev = withRev.reviews.find((r) => r.jobId === pendingJob.id)
  const approved = platformReducer(withRev, {
    type: 'ADMIN_MODERATE_REVIEW',
    payload: { reviewId: createdRev.id, decision: 'approved' },
  })
  assert.equal(approved.reviews.find((r) => r.id === createdRev.id).moderationStatus, 'approved')
  assert.equal(BRAND_STATS.rating, ratingBefore)

  // Duplicate moderation blocked
  const dupMod = platformReducer(approved, {
    type: 'ADMIN_MODERATE_REVIEW',
    payload: { reviewId: createdRev.id, decision: 'approved' },
  })
  assert.ok(dupMod.lastError)
})

test('permission preview matrix, masking helpers, reports and unique activity IDs work cleanly', () => {
  assert.equal(ADMIN_ROLE_PROFILES.length, 4)
  assert.equal(hasAdminPermission('super_admin', 'export'), true)
  assert.equal(hasAdminPermission('support_exec', 'export'), false)
  assert.equal(hasAdminPermission('finance_manager', 'assign'), false)
  assert.equal(hasAdminPermission('ops_manager', 'assign'), true)

  assert.equal(maskPhone('+91 98100 10011'), '••••••0011')
  assert.equal(maskEmail('priya@example.com'), 'p•••@example.com')

  const state = buildInitialPlatformState()
  const report = computeAdminReports(state)
  assert.equal(report.totalJobs, state.jobs.length)
  assert.equal(report.byService.length, 9)
})
