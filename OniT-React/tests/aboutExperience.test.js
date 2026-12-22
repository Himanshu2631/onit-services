import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CORPORATE_FILTERS,
  CORPORATE_SUMMARY,
  cases,
  cycle,
  getCorporatePreviewView,
  images,
  progress,
  roles,
  services,
  stages,
} from '../src/OniTAbout/content.mjs'
import { COMPANY_FACTS } from '../src/data/company.js'
import { BRAND_STATS } from '../src/data/catalog.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_ABOUT_DIR = path.resolve(__dirname, '../public/onit-about')
const ABOUT_INDEX_PATH = path.resolve(__dirname, '../src/OniTAbout/index.jsx')

test('accordion items map 1:1 to four verified WebP assets and unique role targets', () => {
  assert.equal(services.length, 4)
  assert.equal(images.length, 4)
  assert.equal(roles.length, 4)

  for (const name of images) {
    const buf = fs.readFileSync(path.join(PUBLIC_ABOUT_DIR, `${name}.webp`))
    assert.equal(buf.toString('ascii', 0, 4), 'RIFF')
    assert.equal(buf.toString('ascii', 8, 12), 'WEBP')
  }

  assert.deepEqual(
    services.map((s) => roles[s[4]].key),
    ['customer', 'client', 'oem', 'provider'],
  )
  assert.deepEqual(
    roles.map((r) => r.dashboardTo),
    ['/login/customer', '/login/client', '/login/oem', '/login/provider'],
  )
})

test('booking progression and circular navigation wrap cleanly', () => {
  assert.equal(stages.length, 5)
  assert.equal(stages.length, progress.length)
  assert.equal(cycle(0 + 1, stages.length), 1)
  assert.equal(cycle(4 + 1, stages.length), 0) // Replay visit wraps back to Requested
  assert.equal(cycle(-1, services.length), 3)
  assert.equal(cycle(4, services.length), 0)
  assert.equal(cycle(0, 0), 0)
})

test('corporate preview filter calculations stay internally consistent', () => {
  assert.equal(CORPORATE_SUMMARY.active + CORPORATE_SUMMARY.completed + CORPORATE_SUMMARY.cancelled, CORPORATE_SUMMARY.total)
  assert.equal(CORPORATE_SUMMARY.outstanding, 598)
  assert.equal(CORPORATE_SUMMARY.overdue, 349)
  assert.deepEqual(
    CORPORATE_FILTERS.map((f) => f.id),
    ['all', 'active', 'resolved'],
  )

  assert.equal(getCorporatePreviewView('all').count, 48)
  assert.equal(getCorporatePreviewView('active').count, 7)
  assert.equal(getCorporatePreviewView('resolved').count, 38)
})

test('manufacturer warranty examples cover all three distinct states honestly', () => {
  assert.equal(cases.length, 3)
  assert.deepEqual(
    cases.map((c) => c.status),
    ['Pending verification', 'In warranty', 'Out of warranty'],
  )
  assert.equal(new Set(cases.map((c) => c.id)).size, 3)
  assert.equal(new Set(cases.map((c) => c.tone)).size, 3)
})

test('interactive preview module stays isolated from shared state and localStorage', () => {
  const source = fs
    .readFileSync(ABOUT_INDEX_PATH, 'utf8')
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
  assert.equal(/AppContext|useApp|usePlatform|localStorage/.test(source), false)
  // Verify Our Story facts remain intact in centralized sources
  assert.equal(COMPANY_FACTS.foundedYear, '2022')
  assert.equal(COMPANY_FACTS.operator, 'ADA Enterprises')
  assert.equal(COMPANY_FACTS.location, 'Indirapuram, Ghaziabad')
  assert.equal(BRAND_STATS.customers, '10,000+')
  assert.equal(BRAND_STATS.rating, '4.8')
})
