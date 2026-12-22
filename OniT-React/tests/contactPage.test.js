import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CONTACT_FAQS,
  CONTACT_MAX_MESSAGE,
  CONTACT_ROLES,
  CONTACT_ROLE_IDS,
  buildEnquirySummary,
  checkPincodeCoverage,
  createEmptyDraft,
  createInitialDrafts,
  extractActiveCustomerBooking,
  extractEligibleCustomerBookings,
  getOemCategoryOptions,
  getPartnerExpertiseOptions,
  validateContactForm,
} from '../src/utils/contactPage.js'
import { buildInitialPlatformState } from '../src/utils/workflow.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CONTACT_DIR = path.resolve(__dirname, '../src/components/contact')
const CONTACT_PAGE = path.resolve(__dirname, '../src/pages/public/Contact.jsx')

test('four role configs expose expected tabs and derive OEM/partner options from shared catalog', () => {
  assert.deepEqual(
    CONTACT_ROLES.map((r) => r.tabLabel),
    ['Customer Support', 'Business Enquiry', 'OEM Support', 'Become a Partner'],
  )

  const oemCats = getOemCategoryOptions()
  assert.ok(oemCats.includes('AC Services'))
  assert.ok(oemCats.includes('RO Services'))
  assert.ok(oemCats.includes('Other'))

  const partnerSkills = getPartnerExpertiseOptions()
  assert.equal(partnerSkills.length, 9)
  assert.ok(partnerSkills.includes('Electrician'))
  assert.ok(partnerSkills.includes('Pick & Drop'))
})

test('validateContactForm enforces whitespace, mobile, email, PIN, numeric bounds and 600-char limit', () => {
  // Whitespace rejected for customer
  const badCust = validateContactForm(CONTACT_ROLE_IDS.CUSTOMER, {
    name: '   ',
    topic: 'Existing booking',
    message: '   ',
  })
  assert.equal(badCust.valid, false)
  assert.ok(badCust.errors.name)
  assert.ok(badCust.errors.message)

  // Valid customer passes
  assert.equal(
    validateContactForm(CONTACT_ROLE_IDS.CUSTOMER, {
      name: 'Priya Sharma',
      topic: 'Existing booking',
      message: 'Checking my sample visit schedule.',
    }).valid,
    true,
  )

  // Business email, mobile and locations validation
  const badBiz = validateContactForm(CONTACT_ROLE_IDS.BUSINESS, {
    contactPerson: 'Aarav',
    companyName: 'Northgate',
    workEmail: 'not-an-email',
    mobile: '12345',
    locations: '0',
    requirement: 'Corporate maintenance',
    message: 'Need multi-site help',
  })
  assert.equal(badBiz.valid, false)
  assert.ok(badBiz.errors.workEmail)
  assert.ok(badBiz.errors.mobile)
  assert.ok(badBiz.errors.locations)

  // Partner PIN and years validation
  const badPartner = validateContactForm(CONTACT_ROLE_IDS.PARTNER, {
    fullName: 'Ravi Kumar',
    mobile: '9876543210',
    city: 'Ghaziabad',
    pincode: '001234',
    expertise: 'Electrician',
    years: '99',
    message: 'Interested in onboarding.',
  })
  assert.equal(badPartner.valid, false)
  assert.ok(badPartner.errors.pincode)
  assert.ok(badPartner.errors.years)

  // Message > 600 chars rejected
  const longMsg = validateContactForm(CONTACT_ROLE_IDS.CUSTOMER, {
    name: 'Priya',
    topic: 'General assistance',
    message: 'a'.repeat(CONTACT_MAX_MESSAGE + 1),
  })
  assert.equal(longMsg.valid, false)
  assert.ok(longMsg.errors.message)
})

test('independent tab drafts stay isolated and buildEnquirySummary formats all values', () => {
  const drafts = createInitialDrafts()
  drafts.customer.name = 'Priya Sharma'
  drafts.customer.message = 'Need visit status'
  drafts.business.companyName = 'Northgate Workspace'

  assert.equal(drafts.oem.brandName, '')
  assert.equal(drafts.partner.fullName, '')
  assert.equal(drafts.customer.name, 'Priya Sharma')

  const summary = buildEnquirySummary(CONTACT_ROLE_IDS.CUSTOMER, drafts.customer)
  assert.deepEqual(
    summary.map((s) => s.label),
    ['Name', 'Enquiry topic', 'Message'],
  )
  assert.equal(summary[0].value, 'Priya Sharma')

  // Reset returns clean empty draft for that role only
  const reset = createEmptyDraft(CONTACT_ROLE_IDS.CUSTOMER)
  assert.equal(reset.name, '')
  assert.equal(reset.message, '')
  assert.equal(drafts.business.companyName, 'Northgate Workspace')
})

test('dynamic FAQs provide contextual entries for all four roles', () => {
  assert.equal(CONTACT_FAQS.customer.length, 4)
  assert.equal(CONTACT_FAQS.business.length, 3)
  assert.equal(CONTACT_FAQS.oem.length, 3)
  assert.equal(CONTACT_FAQS.partner.length, 3)
  assert.deepEqual(
    CONTACT_FAQS.customer.map((item) => item.q),
    [
      'How do I track my booking?',
      'Can I reschedule my appointment?',
      'What if the issue returns?',
      'How do I raise a complaint?',
    ],
  )
  assert.deepEqual(
    CONTACT_FAQS.customer.filter((item) => item.action).map((item) => item.action.to),
    ['/customer/track', '/customer/bookings', '/customer/bookings', '/customer/complaints'],
  )
})

test('checkPincodeCoverage uses centralized platform state for active, pending, unsupported and invalid PINs', () => {
  const state = buildInitialPlatformState()
  const opts = {
    pinCoverage: state.pincodeCoverage,
    providers: state.serviceProviders,
    jobs: state.jobs,
  }

  const active = checkPincodeCoverage('201014', opts)
  assert.equal(active.status, 'active')
  assert.equal(active.entry.areaName, 'Indirapuram')
  assert.ok(active.eligibleCount > 0)

  const pending = checkPincodeCoverage('201001', opts)
  assert.equal(pending.status, 'pending')
  assert.equal(pending.eligibleCount, 0)

  const unsupported = checkPincodeCoverage('560001', opts)
  assert.equal(unsupported.status, 'unsupported')

  const invalid = checkPincodeCoverage('123', opts)
  assert.equal(invalid.status, 'invalid')
})

test('customer booking quick-action helpers enforce strict session ownership', () => {
  const state = buildInitialPlatformState()
  // Guest sees nothing
  assert.equal(extractActiveCustomerBooking(state.jobs, null), null)
  assert.deepEqual(extractEligibleCustomerBookings(state.jobs, { role: 'provider', userId: 'prov-401' }), [])

  // Signed-in customer sees only own bookings
  const custId = state.customers[0].id
  const custSession = { role: 'customer', userId: custId }
  const active = extractActiveCustomerBooking(state.jobs, custSession)
  if (active) assert.equal(active.ownerId, custId)

  const eligible = extractEligibleCustomerBookings(state.jobs, custSession)
  assert.ok(eligible.every((j) => j.ownerId === custId && !j.cancel && j.status !== 'cancelled'))
})

test('contact components never transmit real enquiries or persist drafts to localStorage', () => {
  const files = [
    CONTACT_PAGE,
    ...fs.readdirSync(CONTACT_DIR).filter((f) => f.endsWith('.jsx')).map((f) => path.join(CONTACT_DIR, f)),
  ]
  for (const file of files) {
    const code = fs
      .readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    assert.equal(/localStorage|fetch\(|XMLHttpRequest|axios/.test(code), false, `unexpected persistence/network call in ${file}`)
  }
})
