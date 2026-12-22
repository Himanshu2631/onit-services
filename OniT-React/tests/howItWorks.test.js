import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  TRACKING_STAGES,
  WALKTHROUGH_QUERY,
  WALKTHROUGH_SLOTS,
  WALKTHROUGH_STEPS,
  getNextWalkthroughStep,
  getStepDuration,
  getWalkthroughAcData,
  getWalkthroughDateOptions,
  shouldWalkthroughAutoPlay,
} from '../src/utils/howItWorks.js'
import { getServiceById } from '../src/data/catalog.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const WT_DIR = path.resolve(__dirname, '../src/components/homepage/howItWorks')

test('walkthrough derives AC service pricing and technician directly from existing data', () => {
  const ac = getWalkthroughAcData()
  const catalogTask = getServiceById('ac-services').tasks.find((t) => t.id === 'ac-cooling')
  assert.equal(ac.serviceId, 'ac-services')
  assert.equal(ac.taskPrice, catalogTask.price)
  assert.equal(ac.taskName, catalogTask.name)
  assert.equal(ac.professionalName, 'Arjun Mehta')
  assert.equal(WALKTHROUGH_QUERY, 'AC cooling nahi kar raha')
})

test('step navigation, durations, slots, and tracking stages match specification', () => {
  assert.equal(WALKTHROUGH_STEPS.length, 3)
  assert.equal(getStepDuration(0), 3800)
  assert.equal(getStepDuration(1), 3800)
  assert.equal(getStepDuration(2), 4500)

  assert.equal(getNextWalkthroughStep(0), 1)
  assert.equal(getNextWalkthroughStep(1), 2)
  assert.equal(getNextWalkthroughStep(2), 0)

  assert.equal(WALKTHROUGH_SLOTS.length, 3)
  assert.deepEqual(TRACKING_STAGES, [
    'Requested',
    'Assigned',
    'Accepted',
    'In Progress',
    'Completed',
  ])
})

test('date options generate dynamically from base date starting with Today and Tomorrow', () => {
  const fixed = new Date('2026-12-22T10:00:00Z')
  const dates = getWalkthroughDateOptions(fixed)
  assert.equal(dates.length, 4)
  assert.equal(dates[0].dayLabel, 'Today')
  assert.equal(dates[1].dayLabel, 'Tomorrow')
  assert.ok(dates[2].dayLabel.length > 0 && dates[2].dayLabel !== 'Today')
  assert.ok(dates[3].dayLabel.length > 0 && dates[3].dayLabel !== 'Tomorrow')
})

test('autoplay pauses cleanly when offscreen, tab hidden, user-paused, or reduced motion', () => {
  const base = { isInView: true, isTabHidden: false, userPaused: false, reducedMotion: false }
  assert.equal(shouldWalkthroughAutoPlay(base), true)
  assert.equal(shouldWalkthroughAutoPlay({ ...base, isInView: false }), false)
  assert.equal(shouldWalkthroughAutoPlay({ ...base, isTabHidden: true }), false)
  assert.equal(shouldWalkthroughAutoPlay({ ...base, userPaused: true }), false)
  assert.equal(shouldWalkthroughAutoPlay({ ...base, reducedMotion: true }), false)
})

test('walkthrough components remain strictly isolated from AppContext and localStorage', () => {
  const files = fs.readdirSync(WT_DIR).filter((f) => f.endsWith('.jsx'))
  assert.equal(files.length, 4)
  for (const file of files) {
    const code = fs
      .readFileSync(path.join(WT_DIR, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    assert.equal(
      /AppContext|useApp|usePlatform|localStorage|createBooking/.test(code),
      false,
      `unexpected shared state mutation in ${file}`,
    )
  }
})
