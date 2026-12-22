import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeSupportCounts,
  enrichProviderSupportRequests,
  filterProviderJobsForSupport,
  filterSupportRequests,
  SUPPORT_CATEGORIES,
  SUPPORT_DESC_MAX,
  validateSupportDraft,
} from '../src/utils/providerSupport.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Support categories preserve exact stored values and enforce validation limits', () => {
  assert.deepEqual(
    SUPPORT_CATEGORIES.map((c) => c.value),
    ['Job escalation', 'Sample payout question', 'Parts clarification', 'Customer unreachable'],
  )

  assert.equal(validateSupportDraft({ category: 'Job escalation', description: '' }).valid, false)
  assert.equal(validateSupportDraft({ category: 'Unknown', description: 'Issue' }).valid, false)
  assert.equal(
    validateSupportDraft({ category: 'Parts clarification', description: 'x'.repeat(SUPPORT_DESC_MAX + 1) }).valid,
    false,
  )
  assert.equal(
    validateSupportDraft({ category: 'Parts clarification', description: 'Need capacitor SKU' }).valid,
    true,
  )
})

test('Support requests and job dropdown strictly isolate records by technician', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id
  const p2 = state.serviceProviders[1].id

  const p1Jobs = filterProviderJobsForSupport(state.jobs, p1)
  const p2Jobs = filterProviderJobsForSupport(state.jobs, p2)
  assert.ok(p1Jobs.every((opt) => state.jobs.find((j) => j.id === opt.id)?.assignedProviderId === p1))
  assert.ok(p2Jobs.every((opt) => state.jobs.find((j) => j.id === opt.id)?.assignedProviderId === p2))

  const p1Reqs = enrichProviderSupportRequests({
    requests: state.providerSupport,
    jobs: state.jobs,
    providerId: p1,
  })
  const p2Reqs = enrichProviderSupportRequests({
    requests: state.providerSupport,
    jobs: state.jobs,
    providerId: p2,
  })
  assert.ok(p1Reqs.length >= 1)
  assert.equal(p2Reqs.length, 0)
})

test('Unresolved requests sort first, filter counts match, and RAISE_PROVIDER_SUPPORT persists new ID', () => {
  let state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id

  state = platformReducer(state, {
    type: 'RAISE_PROVIDER_SUPPORT',
    payload: {
      providerId: p1,
      jobId: null,
      category: 'Sample payout question',
      description: 'Checking sample payout breakdown for recent visit.',
    },
  })

  const enriched = enrichProviderSupportRequests({
    requests: state.providerSupport,
    jobs: state.jobs,
    providerId: p1,
  })
  const counts = computeSupportCounts(enriched)
  assert.equal(counts.all, 2)
  assert.equal(counts.open, 1)
  assert.equal(counts.resolved, 1)
  // Unresolved (open) appears before resolved
  assert.equal(enriched[0].status, 'open')
  assert.match(enriched[0].id, /^sup-/)

  assert.equal(filterSupportRequests(enriched, { statusFilter: 'open' }).length, 1)
  assert.equal(filterSupportRequests(enriched, { search: 'capacitor' }).length, 1)
  assert.equal(filterSupportRequests(enriched, { search: 'no-match-xyz' }).length, 0)
})
