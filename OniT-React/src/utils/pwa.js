// Pure, testable PWA detection, singleton deferred prompt helpers, dismissal persistence, and platform guides.

export const PWA_DISMISS_STORAGE_KEY = 'onit.pwa.dismissedAt'
export const PWA_DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days
export const PWA_PROMPT_DELAY_MS = 6000 // 6 seconds browsing delay before floating prompt appears

// Module-level singleton mirror so beforeinstallprompt survives route changes & remounts
let moduleDeferredPrompt = null

export function getDeferredInstallPrompt(win = typeof window !== 'undefined' ? window : null) {
  return moduleDeferredPrompt || win?.__onitDeferredInstallPrompt || null
}

export function setDeferredInstallPrompt(event, win = typeof window !== 'undefined' ? window : null) {
  moduleDeferredPrompt = event || null
  if (win) {
    win.__onitDeferredInstallPrompt = event || null
  }
}

export function clearDeferredInstallPrompt(win = typeof window !== 'undefined' ? window : null) {
  moduleDeferredPrompt = null
  if (win) {
    win.__onitDeferredInstallPrompt = null
  }
}

export function isStandaloneDisplay(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return false
  if (win.__onitAppInstalled === true) return true
  try {
    if (win.matchMedia?.('(display-mode: standalone)')?.matches) return true
    if (win.matchMedia?.('(display-mode: fullscreen)')?.matches) return true
    if (win.matchMedia?.('(display-mode: minimal-ui)')?.matches) return true
  } catch {
    // Ignore matchMedia errors on older runtimes
  }
  return Boolean(win.navigator?.standalone === true)
}

export function isSafariDesktopBrowser(userAgent = '', maxTouchPoints = 0) {
  const ua = String(userAgent || '').toLowerCase()
  const isIos =
    /\b(iphone|ipad|ipod)\b/.test(ua) ||
    (/macintosh/.test(ua) && Number(maxTouchPoints) > 1)
  if (isIos) return false
  return (
    /safari/.test(ua) &&
    !/chrome|chromium|crios|edg|edgios|opr|opera|firefox|fxios|brave/.test(ua)
  )
}

export function detectPwaPlatform(userAgent = '', maxTouchPoints = 0) {
  const ua = String(userAgent || '').toLowerCase()
  const isIPhoneOrIPad =
    /\b(iphone|ipad|ipod)\b/.test(ua) ||
    (/macintosh/.test(ua) && Number(maxTouchPoints) > 1)
  if (isIPhoneOrIPad) return 'ios'
  if (/\bandroid\b/.test(ua)) return 'android'
  if (isSafariDesktopBrowser(userAgent, maxTouchPoints)) return 'safari-desktop'
  return 'desktop'
}

export function getInstallActionLabel(platform) {
  if (platform === 'ios') return 'Add to Home Screen'
  if (platform === 'safari-desktop') return 'Add to Dock'
  return 'Install OniT'
}

export function isBannerDismissed(storage, now = Date.now(), ttlMs = PWA_DISMISS_TTL_MS) {
  if (!storage) return false
  try {
    const raw = storage.getItem(PWA_DISMISS_STORAGE_KEY)
    if (!raw) return false
    const ts = Number(raw)
    if (!Number.isFinite(ts) || ts <= 0) return false
    return now - ts < ttlMs
  } catch {
    return false
  }
}

export function saveBannerDismissal(storage, now = Date.now()) {
  if (!storage) return false
  try {
    storage.setItem(PWA_DISMISS_STORAGE_KEY, String(now))
    return true
  } catch {
    return false
  }
}

export function clearBannerDismissal(storage) {
  if (!storage) return false
  try {
    storage.removeItem(PWA_DISMISS_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

export function getInstallGuideContent(platform) {
  if (platform === 'ios') {
    return {
      title: 'Add OniT to your Home Screen',
      subtitle: 'Quickly open OniT Services like an app from your iPhone or iPad.',
      note: 'iPhone and iPad browsers do not support a direct install dialog. Use Safari’s Share menu below.',
      steps: [
        { number: 1, label: 'Tap the Share icon', detail: 'Located at the bottom (or top) of Safari.' },
        { number: 2, label: 'Select Add to Home Screen', detail: 'Scroll down in the share sheet menu.' },
        { number: 3, label: 'Tap Add', detail: 'OniT will appear on your home screen.' },
      ],
    }
  }
  if (platform === 'safari-desktop') {
    return {
      title: 'Add OniT to your Dock',
      subtitle: 'Launch OniT Services in its own window directly from your macOS Dock.',
      note: 'Safari on macOS installs web apps through File → Add to Dock.',
      steps: [
        { number: 1, label: 'Open the File menu', detail: 'In Safari’s top menu bar, click File.' },
        { number: 2, label: 'Choose Add to Dock', detail: 'Verify the OniT Services icon and name.' },
        { number: 3, label: 'Click Add', detail: 'Launch OniT directly from your Dock.' },
      ],
    }
  }
  if (platform === 'android') {
    return {
      title: 'Install OniT on Android',
      subtitle: 'Add OniT Services directly to your home screen for one-tap access.',
      note: 'Your browser did not provide a direct install dialog right now. Use the browser menu below.',
      steps: [
        { number: 1, label: 'Open your browser menu', detail: 'Tap the three dots icon (⋮) in the corner.' },
        { number: 2, label: 'Choose Install app or Add to Home screen', detail: 'Confirm the OniT Services icon and name.' },
        { number: 3, label: 'Tap Install', detail: 'Launch OniT directly from your home screen.' },
      ],
    }
  }
  return {
    title: 'Install OniT on your computer',
    subtitle: 'Run OniT Services in its own standalone app window with fast startup.',
    note: 'Your browser did not expose a direct install prompt yet. In Chrome or Edge, look for the Install icon in the address bar or open the browser menu.',
    steps: [
      { number: 1, label: 'Click the install icon in the address bar', detail: 'Or open the browser menu (⋮) in Chrome or Edge.' },
      { number: 2, label: 'Select Install OniT Services', detail: 'On macOS Safari, choose File → Add to Dock.' },
      { number: 3, label: 'Confirm installation', detail: 'Open OniT anytime from your desktop, taskbar or Dock.' },
    ],
  }
}

export function shouldShowInstallBanner({
  isInstalled = false,
  dismissed = false,
  isOffline = false,
  delayElapsed = true,
  isBlockedContext = false,
  isAssistantOpen = false,
  isKeyboardOpen = false,
} = {}) {
  return (
    !isInstalled &&
    !dismissed &&
    !isOffline &&
    delayElapsed &&
    !isBlockedContext &&
    !isAssistantOpen &&
    !isKeyboardOpen
  )
}
