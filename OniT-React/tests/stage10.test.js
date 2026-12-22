import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createAssistantContext,
  resetContextForIdentityChange,
} from '../src/utils/assistantContext.js'
import {
  detectIntentAndEntities,
  extractBookingRef,
  extractPincode,
} from '../src/utils/assistantIntents.js'
import {
  buildRescheduleOptions,
  processAssistantMessage,
} from '../src/utils/assistantEngine.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

const REF_NOW = new Date('2026-12-21T10:00:00+05:30').getTime()

test('Intent detection handles English, Hinglish, spelling variants, PIN and booking ID extraction', () => {
  assert.equal(detectIntentAndEntities('Kitchen tap leaking').entities.serviceId, 'plumber')
  assert.equal(detectIntentAndEntities('AC cooling nahi kar raha').entities.serviceId, 'ac-services')
  assert.equal(detectIntentAndEntities('Paani leak ho raha hai').entities.serviceId, 'plumber')
  assert.equal(detectIntentAndEntities('Kal electricain chahiye').entities.serviceId, 'electrician')
  assert.equal(detectIntentAndEntities('Kal electricain chahiye').entities.relativeDateOffset, 1)
  assert.equal(extractPincode('201014 mein plumber available hai'), '201014')
  assert.equal(extractBookingRef('Meri booking #CU-205 ka status'), 'CU-205')
  assert.equal(detectIntentAndEntities('AC phir se kharab ho gaya').intent, 'repeat_issue')
  assert.equal(detectIntentAndEntities('Warranty check karo').intent, 'warranty_check')
  assert.equal(detectIntentAndEntities('Booking cancel karni hai').intent, 'cancel_booking')
  assert.equal(detectIntentAndEntities('Appointment reschedule karo').intent, 'reschedule_booking')
  assert.equal(detectIntentAndEntities('Complaint register karni hai').intent, 'complaint')
  assert.equal(detectIntentAndEntities('Human agent se baat karni hai').intent, 'human_support')
})

test('Multi-turn context remembers selected service when user replies with a PIN code', () => {
  const state = buildInitialPlatformState()
  const turn1 = processAssistantMessage({
    text: 'I need a plumber',
    context: createAssistantContext(),
    state,
    session: null,
    now: REF_NOW,
  })
  assert.equal(turn1.context.serviceId, 'plumber')

  // Ask availability without repeating "plumber"
  const turn2 = processAssistantMessage({
    text: 'Check availability',
    context: turn1.context,
    state,
    session: null,
    now: REF_NOW,
  })
  assert.equal(turn2.context.pendingAction, 'await_pin')

  // Reply only with PIN -> retrieves eligible plumbers without asking service again!
  const turn3 = processAssistantMessage({
    text: '201014',
    context: turn2.context,
    state,
    session: null,
    now: REF_NOW,
  })
  assert.equal(turn3.intent, 'availability_check')
  const proCard = turn3.cards.find((c) => c.type === 'professionals')
  assert.ok(proCard)
  assert.equal(proCard.serviceId, 'plumber')
  assert.equal(proCard.pincode, '201014')
  assert.ok(proCard.technicians.length >= 1)
  // Personal contact info strictly stripped
  for (const pro of proCard.technicians) {
    assert.equal('phone' in pro, false)
    assert.equal('email' in pro, false)
  }
})

test('Unsupported PIN code, ambiguous query and unknown intents fall back honestly', () => {
  const state = buildInitialPlatformState()
  const unsupported = processAssistantMessage({
    text: '201001 mein plumber available hai',
    context: createAssistantContext(),
    state,
    session: null,
    now: REF_NOW,
  })
  assert.ok(unsupported.cards.some((c) => c.type === 'unsupported_pin'))

  const ambiguous = processAssistantMessage({
    text: 'find a service',
    context: createAssistantContext(),
    state,
    session: null,
    now: REF_NOW,
  })
  assert.equal(ambiguous.intent, 'service_discovery')
  assert.ok(ambiguous.quickReplies.length >= 3)

  const unknown = processAssistantMessage({
    text: 'xyzzy qwerty 99',
    context: createAssistantContext(),
    state,
    session: null,
    now: REF_NOW,
  })
  assert.equal(unknown.intent, 'unknown')
  assert.ok(unknown.cards.some((c) => c.type === 'fallback'))
})

test('Booking status enforces customer ownership and hides other users tickets', () => {
  const state = buildInitialPlatformState()
  const custSession = { role: 'customer', userId: 'cust-101', name: 'Priya Nair' }

  // Guest gets auth prompt
  const guestRes = processAssistantMessage({
    text: 'Where is my technician',
    context: createAssistantContext(),
    state,
    session: null,
    now: REF_NOW,
  })
  assert.ok(guestRes.cards.some((c) => c.type === 'auth_required'))

  // Customer sees own active bookings
  const ownRes = processAssistantMessage({
    text: 'Meri booking ka status',
    context: createAssistantContext(),
    state,
    session: custSession,
    now: REF_NOW,
  })
  assert.ok(ownRes.cards.filter((c) => c.type === 'booking').length >= 2)

  // Customer attempting to read another customer's booking (job-501 / CU-501) is blocked
  const otherRes = processAssistantMessage({
    text: 'Status of CU-501',
    context: createAssistantContext(),
    state,
    session: custSession,
    now: REF_NOW,
  })
  assert.equal(otherRes.cards.length, 0)
  assert.ok(otherRes.text.toLowerCase().includes('couldn’t find'))
})

test('Cancellation and rescheduling return explicit confirmation cards and never mutate from text alone', () => {
  const state = buildInitialPlatformState()
  const custSession = { role: 'customer', userId: 'cust-101', name: 'Priya Nair' }

  const cancelRes = processAssistantMessage({
    text: 'Cancel #CU-205',
    context: createAssistantContext(),
    state,
    session: custSession,
    now: REF_NOW,
  })
  assert.ok(cancelRes.cards.some((c) => c.type === 'cancel_confirm'))
  // Original job MUST still be accepted (never cancelled by text message alone)
  assert.equal(state.jobs.find((j) => j.id === 'job-205')?.status, 'accepted')

  const reschedRes = processAssistantMessage({
    text: 'Reschedule #CU-205',
    context: createAssistantContext(),
    state,
    session: custSession,
    now: REF_NOW,
  })
  const rCard = reschedRes.cards.find((c) => c.type === 'reschedule')
  assert.ok(rCard)
  assert.ok(buildRescheduleOptions(new Date(REF_NOW)).length >= 1)
})

test('Repeat issue detects eligible vs expired review window and complaint flow guides submission', () => {
  const state = buildInitialPlatformState()
  const custSession = { role: 'customer', userId: 'cust-101', name: 'Priya Nair' }

  // Eligible AC repeat issue (job-204 completed 8 days ago)
  const eligible = processAssistantMessage({
    text: 'AC phir se kharab ho gaya',
    context: createAssistantContext(),
    state,
    session: custSession,
    now: REF_NOW,
  })
  const wCard = eligible.cards.find((c) => c.type === 'warranty')
  assert.ok(wCard)
  assert.equal(wCard.eligible, true)
  assert.ok(wCard.daysRemaining > 0)

  // Expired kitchen-appliances visit (job-209 completed 42 days ago)
  const expired = processAssistantMessage({
    text: 'chimney warranty check',
    context: createAssistantContext(),
    state,
    session: custSession,
    now: REF_NOW,
  })
  const expCard = expired.cards.find((c) => c.type === 'warranty')
  assert.ok(expCard)
  assert.equal(expCard.eligible, false)

  // Guided complaint card
  const complaint = processAssistantMessage({
    text: 'Complaint register karni hai',
    context: createAssistantContext(),
    state,
    session: custSession,
    now: REF_NOW,
  })
  assert.ok(complaint.cards.some((c) => c.type === 'complaint_form'))
})

test('Identity switching clears sensitive assistant context and respects live booking status changes', () => {
  const ctx = { ...createAssistantContext(), bookingId: 'job-205', pincode: '201014', serviceId: 'ro-services' }
  const same = resetContextForIdentityChange('customer:cust-101', 'customer:cust-101', ctx)
  assert.equal(same.bookingId, 'job-205')
  const cleared = resetContextForIdentityChange('customer:cust-101', 'customer:cust-102', ctx)
  assert.equal(cleared.bookingId, '')
  assert.equal(cleared.pincode, '')

  // After job-205 is cancelled externally, cancel_booking no longer lists it as active
  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'CANCEL_BOOKING',
    payload: { jobId: 'job-205', reason: 'External change' },
    now: REF_NOW,
  })
  const afterRes = processAssistantMessage({
    text: 'Cancel #CU-205',
    context: createAssistantContext(),
    state,
    session: { role: 'customer', userId: 'cust-101', name: 'Priya Nair' },
    now: REF_NOW,
  })
  assert.equal(
    afterRes.cards.some((c) => c.type === 'cancel_confirm' && c.job.id === 'job-205'),
    false,
  )
})
