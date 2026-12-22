import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classify, infer } from '../src/lib/classifier.js'
import {
  jobDate,
  services,
  priorVisit,
  expiredPriorVisit,
  seed,
  daysLeft,
  prices,
  tasks,
  breakdown,
  availableSlots,
  stage,
  stageTone,
  stepForCategory,
  validateFeedback,
  sanitizeState,
} from '../src/lib/catalog.js'
import { rank } from '../src/lib/dispatch.js'
for (const [text, category, repeat] of [
  ['AC ki service 8 din pehle hui thi, ab phir cooling nahi hai', 0, true],
  ['my tap is leaking', 1, false],
  ['pankha nahi chal raha', 2, false],
  ['sofa cleaning', 3, false],
  ['fridge not cooling', 4, false],
  ['wooden chair repair', 5, false],
  ['please help', -1, false],
  ['नल से पानी टपक रहा है', 1, false],
  ['AC not cooling again', 0, true],
])
  test(text, () => assert.deepEqual(classify(text), { category, repeat }))
test('Suggest the fridge inspection in Appliances', () =>
  assert.equal(infer(4, 'fridge not cooling'), 1))
test('All offered services reconcile the advance and final balance', () => {
  services.forEach((_, i) =>
    tasks[i].forEach((_, k) => {
      const p = breakdown(i, k)
      assert.equal(p.due + p.advance, prices[i][k])
      assert.ok(p.due >= 0)
    }),
  )
  assert.equal(breakdown(1, 0).due, 100)
})
test('Repeat complaints use completed visits for this trade and area', () => {
  const ok = { id: 207, i: 1, area: 1, done: true }
  const jobs = [{ ...ok, cancel: true }, { ...ok, done: false }, ok]
  assert.equal(priorVisit(jobs, 1, 1), ok)
  assert.equal(priorVisit(jobs, 0, 1), undefined)
  assert.equal(priorVisit(jobs, 0, 0), seed)
  assert.equal(daysLeft(seed), 22)
})
test('Exclude full workloads and unrelated technicians', () => {
  const r = { i: 0, type: 1, area: 0 }
  assert.equal(rank(r, [])[0].name, 'Arjun Mehta')
  const busy = Array(3).fill({ tech: 'Arjun Mehta' })
  assert.deepEqual(
    rank(r, busy).map((t) => t.name),
    ['Neeraj Singh', 'Vikram Jain'],
  )
})
test('Time choices exclude past starts', () => {
  assert.deepEqual(availableSlots(0, 11), [1, 2])
  assert.deepEqual(availableSlots(0, 17), [])
  assert.deepEqual(availableSlots(1, 17), [0, 1, 2])
})
test('Cancelled work cannot show completed', () =>
  assert.equal(stage({ done: true, cancel: true }), 'Cancelled'))
test('Use the completed date when the demo finishes ahead of schedule', () => {
  const finishedAt = new Date(2026, 11, 21, 14).getTime()
  assert.equal(jobDate({ finishedAt, dayLabel: '22 Dec 2026' }), '21 Dec 2026')
  assert.equal(jobDate(seed), '8 days ago')
})
test('Booking status tones distinguish cancelled, completed, assigned, review and pending', () => {
  assert.equal(stageTone({ done: true, cancel: true }), 'cancelled')
  assert.equal(stageTone({ done: true, cancel: false }), 'completed')
  assert.equal(stageTone({ done: false, tech: 'Arjun Mehta' }), 'assigned')
  assert.equal(stageTone({ done: false, tech: '', type: 1 }), 'review')
  assert.equal(stageTone({ done: false, tech: '', type: 0 }), 'pending')
})
test('Switching away from a repeat-detected category does not force repeat flow without a prior visit', () => {
  assert.equal(
    stepForCategory({ category: 1, detectedCategory: 0, repeat: true, hasPrior: false }),
    'task',
  )
  assert.equal(
    stepForCategory({ category: 0, detectedCategory: 0, repeat: true, hasPrior: true }),
    'repeat',
  )
  assert.equal(
    stepForCategory({ category: 4, detectedCategory: 0, repeat: true, hasPrior: true }),
    'repeat',
  )
  assert.equal(
    stepForCategory({ category: 1, detectedCategory: -1, repeat: true, hasPrior: false }),
    'repeat',
  )
  assert.equal(
    stepForCategory({ category: 0, detectedCategory: 0, repeat: false, hasPrior: true }),
    'task',
  )
})
test('priorVisit selects the most recently completed in-warranty visit and excludes expired ones', () => {
  const day = 86400000
  const now = new Date(2026, 11, 21, 12).getTime()
  const olderCreatedLatestDone = { id: 205, i: 1, area: 0, done: true, finishedAt: now - 2 * day }
  const newerCreatedOlderDone = { id: 206, i: 1, area: 0, done: true, finishedAt: now - 10 * day }
  const expired = { id: 207, i: 2, area: 0, done: true, finishedAt: now - 45 * day }
  const records = [newerCreatedOlderDone, olderCreatedLatestDone, expired]
  assert.equal(priorVisit(records, 1, 0, now), olderCreatedLatestDone)
  assert.equal(priorVisit(records, 2, 0, now), undefined)
  assert.equal(expiredPriorVisit(records, 2, 0, now), expired)
  const newerAc = { id: 208, i: 0, area: 0, done: true, finishedAt: now - 1 * day }
  assert.equal(priorVisit([newerAc], 0, 0, now), newerAc)
  const olderAc = { id: 209, i: 0, area: 0, done: true, finishedAt: now - 15 * day }
  assert.equal(priorVisit([olderAc], 0, 0, now), seed)
})
test('validateFeedback handles missing stars, whitespace comments, and valid feedback consistently', () => {
  assert.equal(validateFeedback({ stars: 0, comment: '' }), 'Choose a star rating and add a comment.')
  assert.equal(validateFeedback({ stars: 0, comment: '   ' }), 'Choose a star rating and add a comment.')
  assert.equal(validateFeedback({ stars: 0, comment: 'Great work' }), 'Choose a star rating before saving.')
  assert.equal(validateFeedback({ stars: 4, comment: '   ' }), 'Add a short comment about your visit.')
  assert.equal(validateFeedback({ stars: 5, comment: 'Very prompt service.' }), '')
})
test('sanitizeState preserves valid stored data and drops corrupted records and reviews safely', () => {
  const valid = {
    area: 1,
    records: [
      { id: 205, i: 0, task: 1, area: 0, type: 0, done: false, cancel: false, tech: '', q: 'AC clean' },
    ],
    reviews: { 204: { stars: 5, comment: ' Smooth visit ' } },
  }
  const clean = sanitizeState(valid)
  assert.equal(clean.recovered, false)
  assert.equal(clean.data.area, 1)
  assert.equal(clean.data.records.length, 1)
  assert.deepEqual(clean.data.reviews['204'], { stars: 5, comment: 'Smooth visit' })

  const dirty = sanitizeState({
    area: 99,
    records: [
      valid.records[0],
      null,
      { id: 206, i: 99, task: 0, area: 0, type: 0, done: false },
      { id: 207, i: 0, task: 99, area: 0, type: 0, done: false },
      { id: 208, i: 0, task: 0, area: 0, type: 5, done: false },
    ],
    reviews: {
      204: { stars: 4, comment: 'Good' },
      205: { stars: 7, comment: 'Bad stars' },
      206: { stars: 3, comment: '   ' },
    },
  })
  assert.equal(dirty.recovered, true)
  assert.equal(dirty.data.area, 0)
  assert.equal(dirty.data.records.length, 1)
  assert.deepEqual(Object.keys(dirty.data.reviews), ['204'])

  const arrayReviews = sanitizeState({ area: 0, records: [], reviews: [] })
  assert.equal(arrayReviews.recovered, true)
  assert.deepEqual(arrayReviews.data.reviews, {})

  const garbage = sanitizeState(null)
  assert.equal(garbage.recovered, true)
  assert.deepEqual(garbage.data, { area: 0, records: [], reviews: {} })
})
