import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  clearBannerDismissal,
  clearDeferredInstallPrompt,
  detectPwaPlatform,
  getDeferredInstallPrompt,
  getInstallActionLabel,
  getInstallGuideContent,
  isBannerDismissed,
  isStandaloneDisplay,
  PWA_DISMISS_STORAGE_KEY,
  PWA_DISMISS_TTL_MS,
  saveBannerDismissal,
  setDeferredInstallPrompt,
  shouldShowInstallBanner,
} from '../src/utils/pwa.js'

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

test('detectPwaPlatform accurately identifies iOS, Android, iPadOS desktop UA, and desktop', () => {
  assert.equal(detectPwaPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'ios')
  assert.equal(detectPwaPlatform('Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X)'), 'ios')
  assert.equal(detectPwaPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), 'ios')
  assert.equal(detectPwaPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0), 'desktop')
  assert.equal(detectPwaPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), 'android')
  assert.equal(detectPwaPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'desktop')
  assert.equal(
    detectPwaPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', 0),
    'safari-desktop',
  )
  assert.equal(getInstallActionLabel('safari-desktop'), 'Add to Dock')
})

test('Deferred install prompt singleton persists and clears cleanly across remounts', () => {
  const fakeWin = {}
  const fakeEvent = { prompt: async () => {}, userChoice: Promise.resolve({ outcome: 'accepted' }) }
  clearDeferredInstallPrompt(fakeWin)
  assert.equal(getDeferredInstallPrompt(fakeWin), null)
  setDeferredInstallPrompt(fakeEvent, fakeWin)
  assert.equal(getDeferredInstallPrompt(fakeWin), fakeEvent)
  clearDeferredInstallPrompt(fakeWin)
  assert.equal(getDeferredInstallPrompt(fakeWin), null)
  // Also verify early inline capture attached to window is picked up immediately
  const earlyWin = { __onitDeferredInstallPrompt: fakeEvent }
  assert.equal(getDeferredInstallPrompt(earlyWin), fakeEvent)
})

test('Install label and instructional steps match platform expectations', () => {
  assert.equal(getInstallActionLabel('ios'), 'Add to Home Screen')
  assert.equal(getInstallActionLabel('android'), 'Install OniT')
  assert.equal(getInstallActionLabel('desktop'), 'Install OniT')

  const iosGuide = getInstallGuideContent('ios')
  assert.equal(iosGuide.steps.length, 3)
  assert.match(iosGuide.steps[0].label, /share icon/i)
  assert.match(iosGuide.steps[1].label, /add to home screen/i)
  assert.match(iosGuide.steps[2].label, /tap add/i)
})

test('Banner dismissal persists for 7 days and expires cleanly afterwards', () => {
  const storage = createMemoryStorage()
  const now = 1_700_000_000_000

  assert.equal(isBannerDismissed(storage, now), false)
  saveBannerDismissal(storage, now)
  assert.equal(storage.getItem(PWA_DISMISS_STORAGE_KEY), String(now))
  assert.equal(isBannerDismissed(storage, now + PWA_DISMISS_TTL_MS - 1000), true)
  assert.equal(isBannerDismissed(storage, now + PWA_DISMISS_TTL_MS + 1000), false)

  clearBannerDismissal(storage)
  assert.equal(isBannerDismissed(storage, now), false)
})

test('Standalone display detection hides install banner and entry points cleanly', () => {
  assert.equal(isStandaloneDisplay({ matchMedia: () => ({ matches: true }) }), true)
  assert.equal(isStandaloneDisplay({ navigator: { standalone: true } }), true)
  assert.equal(isStandaloneDisplay({ matchMedia: () => ({ matches: false }), navigator: {} }), false)

  assert.equal(shouldShowInstallBanner({ isInstalled: true, dismissed: false, isOffline: false }), false)
  assert.equal(shouldShowInstallBanner({ isInstalled: false, dismissed: true, isOffline: false }), false)
  assert.equal(shouldShowInstallBanner({ isInstalled: false, dismissed: false, isOffline: true }), false)
  assert.equal(shouldShowInstallBanner({ isInstalled: false, dismissed: false, isOffline: false, delayElapsed: false }), false)
  assert.equal(shouldShowInstallBanner({ isInstalled: false, dismissed: false, isOffline: false, isAssistantOpen: true }), false)
  assert.equal(shouldShowInstallBanner({ isInstalled: false, dismissed: false, isOffline: false, isKeyboardOpen: true }), false)
  assert.equal(shouldShowInstallBanner({ isInstalled: false, dismissed: false, isOffline: false, delayElapsed: true }), true)
})

test('All required branded PWA icon assets including favicon.ico and offline fallback page exist in public/', () => {
  const publicDir = path.resolve(process.cwd(), 'public')
  const required = [
    'favicon.ico',
    'pwa-192x192.png',
    'pwa-512x512.png',
    'pwa-maskable-512x512.png',
    'apple-touch-icon.png',
    'favicon-32x32.png',
    'favicon-16x16.png',
    'offline.html',
  ]
  for (const file of required) {
    const full = path.join(publicDir, file)
    assert.ok(fs.existsSync(full), `Missing PWA asset: ${file}`)
    assert.ok(fs.statSync(full).size > 200, `PWA asset looks empty: ${file}`)
  }
  const offlineHtml = fs.readFileSync(path.join(publicDir, 'offline.html'), 'utf8')
  assert.match(offlineHtml, /currently offline/i)
  assert.match(offlineHtml, /Retry/i)
})
