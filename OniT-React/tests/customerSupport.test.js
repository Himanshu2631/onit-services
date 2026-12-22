import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CUSTOMER_ASSIST_CARDS,
  CUSTOMER_COMPLAINT_CATEGORIES,
  CUSTOMER_COMPLAINT_MAX,
  CUSTOMER_SUPPORT_FAQS,
  computeCustomerComplaintCounts,
  enrichCustomerComplaints,
  filterCustomerComplaints,
  filterCustomerJobsForComplaint,
  getFirstName,
  getRepeatServiceEligibility,
  validateCustomerComplaintDraft,
} from '../src/utils/customerSupport.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

const DAY = 86400000

test('getFirstName, assist cards, categories and FAQs match existing supported schema', () => {
  assert.equal(getFirstName('Priya Nair'), 'Priya')
  assert.equal(getFirstName('  Aarav  '), 'Aarav')
  assert.equal(getFirstName(''), 'there')

  assert.equal(CUSTOMER_ASSIST_CARDS.length, 4)
  for (const card of CUSTOMER_ASSIST_CARDS) {
    assert.ok(CUSTOMER_COMPLAINT_CATEGORIES.includes(card.category))
  }
  assert.equal(CUSTOMER_SUPPORT_FAQS.length, 4)
  assert.equal(CUSTOMER_COMPLAINT_MAX, 300)
})

test('enrichCustomerComplaints isolates customer records, computes counts, and filters accurately', () => {
  const state = buildInitialPlatformState()
  const cust1 = state.customers[0].id
  const enriched = enrichCustomerComplaints({
    complaints: state.complaints,
    jobs: state.jobs,
    customerId: cust1,
  })
  assert.ok(enriched.length >= 1)
  assert.ok(enriched.every((c) => c.raisedByRole === 'customer' && c.raisedById === cust1))
  assert.ok(enriched.some((c) => c.id === 'cmp-902' && c.relatedJob?.ref === 'CU-207'))

  const counts = computeCustomerComplaintCounts(enriched)
  assert.equal(counts.all, enriched.length)
  assert.equal(counts.open + counts.investigating + counts.resolved, enriched.length)

  assert.equal(filterCustomerComplaints(enriched, { search: 'CU-207' }).length, 1)
  assert.equal(filterCustomerComplaints(enriched, { statusFilter: 'open' }).length, counts.open)
  assert.equal(filterCustomerComplaints(enriched, { search: 'zzzz-no-match' }).length, 0)
})

test('getRepeatServiceEligibility separates 30-day eligible vs expired bookings and links complaints', () => {
  const now = Date.UTC(2026, 11, 22, 10, 0, 0)
  const jobs = [
    {
      id: 'j-fresh',
      ref: 'CU-501',
      ownerRole: 'customer',
      ownerId: 'cust-101',
      serviceId: 'plumber',
      taskLabel: 'Tap leak',
      status: 'completed',
      completedAt: now - 10 * DAY,
    },
    {
      id: 'j-old',
      ref: 'CU-500',
      ownerRole: 'customer',
      ownerId: 'cust-101',
      serviceId: 'ac-services',
      taskLabel: 'Cooling check',
      status: 'completed',
      completedAt: now - 45 * DAY,
    },
  ]
  const complaints = [
    { id: 'cmp-1', jobId: 'j-fresh', raisedByRole: 'customer', raisedById: 'cust-101', status: 'open' },
  ]
  const res = getRepeatServiceEligibility(jobs, complaints, {
    customerId: 'cust-101',
    warrantyDays: 30,
    now,
  })
  assert.equal(res.eligible.length, 1)
  assert.equal(res.eligible[0].remainingDays, 20)
  assert.equal(res.eligible[0].relatedComplaints.length, 1)
  assert.equal(res.expired.length, 1)
  assert.equal(res.expired[0].job.id, 'j-old')
})

test('validateCustomerComplaintDraft and RAISE_COMPLAINT enforce rules and prevent duplicates', () => {
  assert.equal(validateCustomerComplaintDraft({ jobId: '', category: 'Service quality', description: 'Too short' }).valid, false)
  assert.equal(
    validateCustomerComplaintDraft({
      jobId: 'job-207',
      category: 'Follow-up check',
      description: 'Kitchen valve started dripping again after service.',
    }).valid,
    true,
  )

  let state = buildInitialPlatformState()
  const cust1 = state.customers[0].id
  const ownJobs = filterCustomerJobsForComplaint(state.jobs, cust1)
  assert.ok(ownJobs.length > 0)

  const before = state.complaints.length
  const payload = {
    jobId: ownJobs[0].id,
    raisedByRole: 'customer',
    raisedById: cust1,
    category: 'Service quality',
    description: 'Unit airflow is still uneven after cleaning.',
    submissionKey: 'cust-cmp-dup-guard-1',
  }
  state = platformReducer(state, { type: 'RAISE_COMPLAINT', payload, now: 5000 })
  assert.equal(state.complaints.length, before + 1)

  // Duplicate submissionKey is ignored
  state = platformReducer(state, { type: 'RAISE_COMPLAINT', payload, now: 5001 })
  assert.equal(state.complaints.length, before + 1)
})
