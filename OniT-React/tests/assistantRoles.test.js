import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createAssistantContext,
  resetContextForIdentityChange,
} from '../src/utils/assistantContext.js'
import {
  buildWelcomeMessage,
  processAssistantMessage,
} from '../src/utils/assistantEngine.js'
import { buildInitialPlatformState } from '../src/utils/workflow.js'

const REF_NOW = new Date('2026-12-21T10:00:00+05:30').getTime()

function linksFromResult(result) {
  const out = []
  for (const card of result.cards || []) {
    for (const act of card.actions || []) {
      if (act.to) out.push(act.to)
    }
  }
  return out
}

test('All four roles receive personalized greetings and exactly four initial quick-action chips', () => {
  const state = buildInitialPlatformState()
  const cust = state.customers[0]
  const client = state.corporateClients[0]
  const oem = state.oemCompanies[0]
  const provider = state.serviceProviders[0]

  const custWelcome = buildWelcomeMessage({ role: 'customer', userId: cust.id, name: cust.name }, state)
  assert.ok(custWelcome.text.includes(cust.name.split(/\s+/)[0]))
  assert.equal(custWelcome.quickReplies.length, 4)

  const clientWelcome = buildWelcomeMessage({ role: 'client', userId: client.id, name: client.companyName }, state)
  assert.ok(clientWelcome.text.includes('Welcome back'))
  assert.equal(clientWelcome.quickReplies.length, 4)

  const oemWelcome = buildWelcomeMessage({ role: 'oem', userId: oem.id, name: oem.companyName }, state)
  assert.ok(oemWelcome.text.includes('products and service tickets'))
  assert.equal(oemWelcome.quickReplies.length, 4)

  const provWelcome = buildWelcomeMessage({ role: 'provider', userId: provider.id, name: provider.name }, state)
  assert.ok(provWelcome.text.includes(provider.name.split(/\s+/)[0]))
  assert.equal(provWelcome.quickReplies.length, 4)
})

test('Customer quick actions resolve strictly to customer intents and routes', () => {
  const state = buildInitialPlatformState()
  const cust = state.customers[0]
  const session = { role: 'customer', userId: cust.id, name: cust.name }

  const addr = processAssistantMessage({ text: 'Manage saved addresses', context: createAssistantContext(), state, session, now: REF_NOW })
  assert.equal(addr.intent, 'customer_addresses')
  assert.ok(linksFromResult(addr).includes('/customer/addresses'))

  const track = processAssistantMessage({ text: 'Track my booking', context: createAssistantContext(), state, session, now: REF_NOW })
  assert.equal(track.intent, 'booking_status')

  const cmp = processAssistantMessage({ text: 'Raise a complaint', context: createAssistantContext(), state, session, now: REF_NOW })
  assert.equal(cmp.intent, 'complaint')
  assert.ok(cmp.cards.some((c) => c.type === 'complaint_form'))
})

test('Corporate Client assistant answers all role queries with live site-scoped metrics and /client routes only', () => {
  const state = buildInitialPlatformState()
  const client = state.corporateClients[0]
  const session = { role: 'client', userId: client.id, name: client.companyName }
  const firstSite = state.clientSites.find((s) => s.clientId === client.id)

  const prompts = [
    ['Create a service request', 'client_create_request'],
    ['Track active requests', 'client_active_requests'],
    ['Upload bulk bookings', 'client_bulk_booking'],
    ['Check service coverage', 'client_coverage'],
    ['View invoices and payments', 'client_invoices'],
  ]

  for (const [text, expectedIntent] of prompts) {
    const res = processAssistantMessage({
      text,
      context: createAssistantContext(),
      state,
      session,
      portalScope: { role: 'client', userId: client.id, siteId: 'all' },
      now: REF_NOW,
    })
    assert.equal(res.intent, expectedIntent, `Expected ${expectedIntent} for "${text}"`)
    for (const href of linksFromResult(res)) {
      assert.ok(href.startsWith('/client'), `Corporate link escaped portal: ${href}`)
    }
  }

  // Site scoping narrows active request counts honestly
  const allRes = processAssistantMessage({
    text: 'Track active requests',
    context: createAssistantContext(),
    state,
    session,
    portalScope: { role: 'client', userId: client.id, siteId: 'all' },
    now: REF_NOW,
  })
  const scopedRes = processAssistantMessage({
    text: 'Track active requests',
    context: createAssistantContext(),
    state,
    session,
    portalScope: { role: 'client', userId: client.id, siteId: firstSite.id },
    now: REF_NOW,
  })
  const allTotal = allRes.cards[0].stats.find((s) => s.label === 'Total requests').value
  const scopedTotal = scopedRes.cards[0].stats.find((s) => s.label === 'Total requests').value
  assert.ok(scopedTotal <= allTotal)
  assert.ok(scopedRes.text.includes(firstSite.label))
})

test('OEM assistant answers all role queries with live category scoping and /oem routes only', () => {
  const state = buildInitialPlatformState()
  const oem = state.oemCompanies[0]
  const session = { role: 'oem', userId: oem.id, name: oem.companyName }
  const firstCat = oem.categories[0]

  const prompts = [
    ['Create a service ticket', 'oem_create_ticket'],
    ['Check warranty status', 'oem_warranty'],
    ['View overdue tickets', 'oem_overdue'],
    ['Manage technician allocation', 'oem_allocation'],
    ['Check spare parts and materials', 'oem_parts'],
  ]

  for (const [text, expectedIntent] of prompts) {
    const res = processAssistantMessage({
      text,
      context: createAssistantContext(),
      state,
      session,
      portalScope: { role: 'oem', userId: oem.id, category: 'all' },
      now: REF_NOW,
    })
    assert.equal(res.intent, expectedIntent, `Expected ${expectedIntent} for "${text}"`)
    for (const href of linksFromResult(res)) {
      assert.ok(href.startsWith('/oem'), `OEM link escaped portal: ${href}`)
    }
  }

  // Category scoping reduces warranty / parts scope honestly
  const allParts = processAssistantMessage({
    text: 'Check spare parts and materials',
    context: createAssistantContext(),
    state,
    session,
    portalScope: { role: 'oem', userId: oem.id, category: 'all' },
    now: REF_NOW,
  })
  const scopedParts = processAssistantMessage({
    text: 'Check spare parts and materials',
    context: createAssistantContext(),
    state,
    session,
    portalScope: { role: 'oem', userId: oem.id, category: firstCat },
    now: REF_NOW,
  })
  const allCount = allParts.cards[0].stats.find((s) => s.label === 'Spare parts').value
  const scopedCount = scopedParts.cards[0].stats.find((s) => s.label === 'Spare parts').value
  assert.ok(scopedCount <= allCount)
})

test('Service Provider assistant isolates technician records and stays inside /provider routes', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]
  const p2 = state.serviceProviders[1]
  const s1 = { role: 'provider', userId: p1.id, name: p1.name }

  const prompts = [
    ['View new job requests', 'provider_requests'],
    ["Check today's schedule", 'provider_schedule'],
    ['View earnings', 'provider_earnings'],
    ['Check KYC status', 'provider_kyc'],
    ['Manage skills and service areas', 'provider_skills_areas'],
  ]

  for (const [text, expectedIntent] of prompts) {
    const res = processAssistantMessage({
      text,
      context: createAssistantContext(),
      state,
      session: s1,
      now: REF_NOW,
    })
    assert.equal(res.intent, expectedIntent, `Expected ${expectedIntent} for "${text}"`)
    for (const href of linksFromResult(res)) {
      assert.ok(href.startsWith('/provider'), `Provider link escaped portal: ${href}`)
    }
  }

  // Identity switching resets context cleanly
  const dirtyCtx = { ...createAssistantContext(), bookingId: 'job-205', serviceId: 'ac-services' }
  const cleared = resetContextForIdentityChange(`provider:${p1.id}`, `provider:${p2.id}`, dirtyCtx)
  assert.equal(cleared.bookingId, '')
  assert.equal(cleared.serviceId, '')
})
