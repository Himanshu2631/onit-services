import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createAssistantContext } from '../src/utils/assistantContext.js'
import { processAssistantMessage } from '../src/utils/assistantEngine.js'
import { buildInitialPlatformState } from '../src/utils/workflow.js'

const REF_NOW = new Date('2026-12-23T10:00:00+05:30').getTime()

test('OniT Assist answers AC gas refill pricing queries honestly without unrelated cleaning/install charges', () => {
  const state = buildInitialPlatformState()
  for (const query of [
    'How much does AC gas refill cost?',
    'ac gas refill price',
    'AC mein gas bharwana hai kitna charge hoga?',
  ]) {
    const res = processAssistantMessage({
      text: query,
      context: createAssistantContext(),
      state,
      session: null,
      now: REF_NOW,
    })
    assert.equal(res.intent, 'ac_gas_refill', `Expected ac_gas_refill for "${query}"`)
    assert.equal(
      res.text,
      'Gas refill pricing depends on the AC type, refrigerant and quantity required. A technician can confirm the final cost after inspection.',
    )
    const tasks = res.cards.flatMap((c) => c.tasks || [])
    assert.equal(
      tasks.some((t) => /cleaning|install/i.test(t.name)),
      false,
      'Must not return unrelated AC cleaning or installation prices',
    )
  }
})

test('RecentBookingsTable mobile cards do not nest buttons inside role="button" containers', () => {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/customer/overview/RecentBookingsTable.jsx'),
    'utf8',
  )
  assert.equal(src.includes('role="button"'), false)
  assert.ok(src.includes('className="co-mob-hist-top-btn"'))
})

test('Corporate and OEM header "+" action buttons provide explicit aria-labels', () => {
  const clientSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/layout/ClientLayout.jsx'),
    'utf8',
  )
  const oemSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/layout/OemLayout.jsx'),
    'utf8',
  )
  assert.match(clientSrc, /aria-label="New Request"/)
  assert.match(oemSrc, /aria-label="Create Ticket"/)
})

test('Public mobile bottom navigation keeps Admin out of primary customer tabs', () => {
  const headerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/Header.jsx'),
    'utf8',
  )
  const bottomNavBlock = headerSrc.split('className="bottom-nav"')[1] || ''
  assert.ok(bottomNavBlock.includes('Home'))
  assert.ok(bottomNavBlock.includes('Services'))
  assert.ok(bottomNavBlock.includes('Assist'))
  assert.ok(bottomNavBlock.includes('Reviews'))
  assert.ok(bottomNavBlock.includes('More'))
  assert.equal(/\/admin|Admin/i.test(bottomNavBlock), false)
})

test('PWA install banner includes concise app-store copy and no /workspace link exists in main routes', () => {
  const pwaSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/pwa/PwaInstallBanner.jsx'),
    'utf8',
  )
  assert.ok(pwaSrc.includes('Quick access without visiting an app store.'))

  const mainSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/main.jsx'), 'utf8')
  assert.equal(mainSrc.includes('/workspace'), false)
})
