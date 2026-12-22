import test from 'node:test'
import assert from 'node:assert/strict'
import { getHomepageFollowUpSummary, getInitials } from '../src/utils/homepageFollowUp.js'
import { BRAND_STATS, published, serviceCatalog } from '../src/data/catalog.js'
import { VLOG_ITEMS, resolveActiveVlog } from '../src/data/company.js'
import { QR_HEADING, QR_SUPPORTING_TEXT, validateBookingUrl } from '../src/utils/qrBooking.js'

const DAY = 86400000
const NOW = Date.UTC(2026, 11, 22, 10, 0, 0)

test('signed-out visitors and non-customer roles never see personal follow-up records', () => {
  const sampleJobs = [
    {
      id: 'job-204',
      ref: 'CU-204',
      ownerId: 'cust-101',
      serviceName: 'AC Services',
      status: 'completed',
      completedAt: NOW - 5 * DAY,
    },
  ]

  const guest = getHomepageFollowUpSummary({ session: null, customerJobs: sampleJobs, now: NOW })
  assert.equal(guest.mode, 'guest')
  assert.equal(guest.latestCompleted, null)
  assert.equal(guest.remainingDays, null)

  for (const role of ['client', 'oem', 'provider', 'admin']) {
    const res = getHomepageFollowUpSummary({
      session: { role, userId: 'cust-101' },
      customerJobs: sampleJobs,
      now: NOW,
    })
    assert.equal(res.mode, 'guest')
    assert.equal(res.latestCompleted, null)
  }
})

test('authenticated customers see only their own latest completed job and accurate remaining window', () => {
  const jobs = [
    {
      id: 'job-other',
      ownerId: 'cust-999',
      serviceName: 'Plumber',
      status: 'completed',
      completedAt: NOW - 1 * DAY,
    },
    {
      id: 'job-own-old',
      ownerId: 'cust-101',
      serviceName: 'Electrician',
      status: 'completed',
      completedAt: NOW - 35 * DAY,
    },
    {
      id: 'job-own-recent',
      ownerId: 'cust-101',
      serviceName: 'AC Services',
      status: 'completed',
      completedAt: NOW - 10 * DAY,
    },
  ]

  const active = getHomepageFollowUpSummary({
    session: { role: 'customer', userId: 'cust-101' },
    customerJobs: jobs,
    warrantyDays: 30,
    now: NOW,
  })
  assert.equal(active.mode, 'customer')
  assert.equal(active.latestCompleted.id, 'job-own-recent')
  assert.equal(active.remainingDays, 20)
  assert.equal(active.expired, false)

  const expired = getHomepageFollowUpSummary({
    session: { role: 'customer', userId: 'cust-101' },
    customerJobs: [jobs[1]],
    warrantyDays: 30,
    now: NOW,
  })
  assert.equal(expired.mode, 'customer')
  assert.equal(expired.remainingDays, 0)
  assert.equal(expired.expired, true)
})

test('getInitials generates clean 1-2 character avatars for customer review cards', () => {
  assert.equal(getInitials('Rajesh Kumar'), 'RK')
  assert.equal(getInitials('Pooja Sharma'), 'PS')
  assert.equal(getInitials('Amit'), 'AM')
  assert.equal(getInitials(''), 'ON')
})

test('homepage 3x3 service grid exposes all 9 categories with valid starting prices', () => {
  assert.equal(serviceCatalog.length, 9)
  const ids = new Set()
  for (const svc of serviceCatalog) {
    assert.ok(svc.id && !ids.has(svc.id))
    ids.add(svc.id)
    assert.ok(Array.isArray(svc.tasks) && svc.tasks.length > 0)
    const minPrice = Math.min(...svc.tasks.map((t) => t.price))
    assert.ok(Number.isFinite(minPrice) && minPrice > 0)
  }
})

test('homepage preserves exact QR copy, published rating isolation, and vlog navigation targets', () => {
  assert.equal(QR_HEADING, 'Scan the QR to Book the Service')
  assert.equal(QR_SUPPORTING_TEXT, 'Scan the QR code, select the service and book your ticket.')
  assert.equal(validateBookingUrl('https://preview.onit-check.example/services', { isProd: true }).valid, true)
  assert.equal(BRAND_STATS.rating, '4.8')
  assert.ok(published.length >= 4)
  assert.equal(VLOG_ITEMS.length, 3)
  assert.equal(resolveActiveVlog(VLOG_ITEMS, 'tracking').id, 'tracking')
})
