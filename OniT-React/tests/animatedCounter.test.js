import test from 'node:test'
import assert from 'node:assert/strict'
import { LEGACY_BUSINESS_STATS } from '../src/data/company.js'
import { BRAND_STATS } from '../src/data/catalog.js'
import {
  COUNTER_DURATION_MS,
  computeCounterValue,
  easeOutCubic,
  formatCounterValue,
} from '../src/utils/animatedCounter.js'

test('LEGACY_BUSINESS_STATS holds the 4 exact historical company-provided figures', () => {
  assert.equal(LEGACY_BUSINESS_STATS.length, 4)
  assert.deepEqual(
    LEGACY_BUSINESS_STATS.map((s) => ({
      id: s.id,
      formatted: formatCounterValue(s.value, s.suffix),
      label: s.label,
      icon: s.icon,
    })),
    [
      { id: 'customers', formatted: '10,000+', label: 'Customers served', icon: 'Users' },
      { id: 'professionals', formatted: '3,000+', label: 'Certified professionals', icon: 'BadgeCheck' },
      { id: 'pincodes', formatted: '600', label: 'Active PIN codes', icon: 'MapPin' },
      { id: 'states', formatted: '17', label: 'States covered', icon: 'Map' },
    ],
  )
  // Published review rating remains preserved separately in BRAND_STATS
  assert.equal(BRAND_STATS.rating, '4.8')
})

test('formatCounterValue uses Indian digit grouping and preserves suffixes', () => {
  assert.equal(formatCounterValue(0, '+'), '0+')
  assert.equal(formatCounterValue(10000, '+'), '10,000+')
  assert.equal(formatCounterValue(3000, '+'), '3,000+')
  assert.equal(formatCounterValue(125000, '+'), '1,25,000+')
  assert.equal(formatCounterValue(600, ''), '600')
  assert.equal(formatCounterValue(17, ''), '17')
  assert.equal(formatCounterValue(-5, '+'), '0+')
})

test('easeOutCubic decelerates smoothly from 0 to 1', () => {
  assert.equal(easeOutCubic(-1), 0)
  assert.equal(easeOutCubic(0), 0)
  assert.equal(easeOutCubic(1), 1)
  assert.equal(easeOutCubic(2), 1)
  assert.ok(easeOutCubic(0.5) > 0.5, 'easeOutCubic must be front-loaded (>0.5 at midpoint)')
  assert.ok(easeOutCubic(0.25) < easeOutCubic(0.75))
})

test('computeCounterValue starts at 0 and finishes at exact target value', () => {
  assert.equal(COUNTER_DURATION_MS, 1800)
  for (const stat of LEGACY_BUSINESS_STATS) {
    assert.equal(computeCounterValue(stat.value, 0, COUNTER_DURATION_MS), 0)
    const mid = computeCounterValue(stat.value, COUNTER_DURATION_MS / 2, COUNTER_DURATION_MS)
    assert.ok(mid > 0 && mid < stat.value, `${stat.id} midpoint ${mid} should be between 0 and ${stat.value}`)
    assert.equal(computeCounterValue(stat.value, COUNTER_DURATION_MS, COUNTER_DURATION_MS), stat.value)
    assert.equal(computeCounterValue(stat.value, COUNTER_DURATION_MS + 500, COUNTER_DURATION_MS), stat.value)
  }
})
