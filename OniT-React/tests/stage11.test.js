import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sanitizeV2State } from '../src/utils/migration.js'
import { createAssistantContext } from '../src/utils/assistantContext.js'
import { processAssistantMessage } from '../src/utils/assistantEngine.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Complaint submissionKey resolves exact created complaint ID and prevents duplicates', () => {
  let state = buildInitialPlatformState()
  const subKey = 'cmp-sub-stage11-unique'
  state = platformReducer(state, {
    type: 'RAISE_COMPLAINT',
    payload: {
      jobId: 'job-204',
      raisedByRole: 'customer',
      raisedById: 'cust-101',
      category: 'Service quality',
      description: 'Verification complaint for Stage 11',
      submissionKey: subKey,
    },
    now: 5000,
  })
  const created = state.complaints.find((c) => c.submissionKey === subKey)
  assert.ok(created)
  assert.ok(created.id.startsWith('cmp-'))

  // Replay exact submissionKey — must NOT duplicate complaint
  const beforeCount = state.complaints.length
  state = platformReducer(state, {
    type: 'RAISE_COMPLAINT',
    payload: {
      jobId: 'job-204',
      raisedByRole: 'customer',
      raisedById: 'cust-101',
      category: 'Service quality',
      description: 'Duplicate replay attempt',
      submissionKey: subKey,
    },
    now: 6000,
  })
  assert.equal(state.complaints.length, beforeCount)
})

test('nextId safely avoids ID collisions even when migrated state has lagging counters', () => {
  const base = buildInitialPlatformState()
  // Simulate migrated state whose counters lagged behind high existing IDs
  const lagged = {
    ...base,
    counters: {
      ...base.counters,
      job: 100,
      complaint: 100,
      invoice: 100,
    },
    jobs: [{ ...base.jobs[0], id: 'job-950', ref: 'CU-950' }, ...base.jobs],
    complaints: [{ ...base.complaints[0], id: 'cmp-980' }, ...base.complaints],
    invoices: [{ ...base.invoices[0], id: 'inv-2500' }, ...base.invoices],
  }
  const sanitized = sanitizeV2State(lagged).state

  const afterJob = platformReducer(sanitized, {
    type: 'CREATE_BOOKING',
    payload: { ownerId: 'cust-101', serviceId: 'ac-services', pincode: '201014', areaIndex: 0 },
    now: 10000,
  })
  assert.equal(new Set(afterJob.jobs.map((j) => j.id)).size, afterJob.jobs.length)
  assert.ok(Number(afterJob.jobs[0].id.split('-')[1]) > 950)

  const afterCmp = platformReducer(afterJob, {
    type: 'RAISE_COMPLAINT',
    payload: { jobId: afterJob.jobs[0].id, category: 'Follow-up check', description: 'Collision guard test' },
    now: 11000,
  })
  assert.equal(new Set(afterCmp.complaints.map((c) => c.id)).size, afterCmp.complaints.length)
  assert.ok(Number(afterCmp.complaints[0].id.split('-')[1]) > 980)
})

test('All seeded records across collections maintain globally unique IDs', () => {
  const state = buildInitialPlatformState()
  const collections = [
    'jobs',
    'warranties',
    'reviews',
    'complaints',
    'invoices',
    'earnings',
    'notifications',
    'savedAddresses',
    'clientSites',
    'products',
    'registeredUnits',
    'partsUsage',
    'providerSupport',
  ]
  for (const key of collections) {
    const items = state[key] || []
    const ids = new Set(items.map((item) => item.id))
    assert.equal(ids.size, items.length, `Duplicate ID found in ${key}`)
  }
  assert.ok(state.counters.invoice >= 2100)
})

test('OniT Assist catalog info card populates finite starting prices for all 9 categories', () => {
  const state = buildInitialPlatformState()
  const res = processAssistantMessage({
    text: 'What services do you provide?',
    context: createAssistantContext(),
    state,
    session: null,
  })
  const card = res.cards.find((c) => c.type === 'catalog_info')
  assert.ok(card)
  assert.equal(card.categories.length, 9)
  for (const cat of card.categories) {
    assert.ok(Number.isFinite(cat.startingPrice) && cat.startingPrice > 0, `Missing price on ${cat.id}`)
  }
})
