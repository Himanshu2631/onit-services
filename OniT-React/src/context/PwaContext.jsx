import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import {
  clearDeferredInstallPrompt,
  detectPwaPlatform,
  getDeferredInstallPrompt,
  getInstallActionLabel,
  isBannerDismissed,
  isStandaloneDisplay,
  PWA_PROMPT_DELAY_MS,
  saveBannerDismissal,
  setDeferredInstallPrompt,
  shouldShowInstallBanner,
} from '../utils/pwa'

const PwaContext = createContext(null)

export function PwaProvider({ children }) {
  const [platform] = useState(() =>
    typeof navigator !== 'undefined'
      ? detectPwaPlatform(navigator.userAgent, navigator.maxTouchPoints)
      : 'desktop',
  )
  const [isInstalled, setIsInstalled] = useState(() => isStandaloneDisplay())
  // Synchronously pick up any beforeinstallprompt captured by index.html before React mounted
  const [deferredPrompt, setDeferredPromptState] = useState(() => getDeferredInstallPrompt())
  const [dismissed, setDismissed] = useState(() =>
    typeof window !== 'undefined' ? isBannerDismissed(window.localStorage) : false,
  )
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false,
  )
  const [guideOpen, setGuideOpen] = useState(false)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [installSuccess, setInstallSuccess] = useState(false)
  const [delayElapsed, setDelayElapsed] = useState(false)
  const [isAssistantOpen, setIsAssistantOpen] = useState(false)
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false)
  const updateSwRef = useRef(null)
  const successTimerRef = useRef(null)
  const successShownRef = useRef(false)

  const triggerInstallSuccess = useCallback(() => {
    if (successShownRef.current) return
    successShownRef.current = true
    setInstallSuccess(true)
    if (successTimerRef.current) window.clearTimeout(successTimerRef.current)
    successTimerRef.current = window.setTimeout(() => {
      setInstallSuccess(false)
    }, 4500)
  }, [])

  useEffect(
    () => () => {
      if (successTimerRef.current) window.clearTimeout(successTimerRef.current)
    },
    [],
  )

  // Register production service worker cleanly (disabled in dev via vite-plugin-pwa devOptions)
  useEffect(() => {
    if (!import.meta.env.PROD) return undefined
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setUpdateAvailable(true)
      },
      onRegisterError() {
        // Keep app fully usable if SW registration fails in restricted browsers
      },
    })
    updateSwRef.current = updateSW
    return undefined
  }, [])

  // Delay floating install prompt by 6s of browsing (never auto-triggers native browser dialog)
  useEffect(() => {
    const timer = window.setTimeout(() => setDelayElapsed(true), PWA_PROMPT_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [])

  // Sync deferred install prompt captured globally, standalone mode, and connectivity
  useEffect(() => {
    const mq = window.matchMedia?.('(display-mode: standalone)')
    const syncStandalone = () => setIsInstalled(isStandaloneDisplay())
    syncStandalone()
    mq?.addEventListener?.('change', syncStandalone)

    // Pick up any prompt captured between initial state and effect commit
    const existing = getDeferredInstallPrompt()
    if (existing) {
      setDeferredPromptState(existing)
    }

    const onBeforeInstallPrompt = (e) => {
      e.preventDefault()
      setDeferredInstallPrompt(e)
      setDeferredPromptState(e)
    }
    const onPromptReady = () => {
      const captured = getDeferredInstallPrompt()
      if (captured) setDeferredPromptState(captured)
    }
    const onAppInstalled = () => {
      clearDeferredInstallPrompt()
      setDeferredPromptState(null)
      setIsInstalled(true)
      setGuideOpen(false)
      triggerInstallSuccess()
    }
    const onOnline = () => setIsOffline(false)
    const onOffline = () => setIsOffline(true)
    const onAssistState = (e) => setIsAssistantOpen(Boolean(e?.detail?.open))

    const vv = window.visualViewport
    const syncKeyboard = () => {
      if (!vv) return
      setIsKeyboardOpen(vv.height < window.innerHeight * 0.78)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('onit:beforeinstallprompt-ready', onPromptReady)
    window.addEventListener('appinstalled', onAppInstalled)
    window.addEventListener('onit:app-installed', onAppInstalled)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('onit:assist-state', onAssistState)
    vv?.addEventListener?.('resize', syncKeyboard)

    return () => {
      mq?.removeEventListener?.('change', syncStandalone)
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('onit:beforeinstallprompt-ready', onPromptReady)
      window.removeEventListener('appinstalled', onAppInstalled)
      window.removeEventListener('onit:app-installed', onAppInstalled)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('onit:assist-state', onAssistState)
      vv?.removeEventListener?.('resize', syncKeyboard)
    }
  }, [triggerInstallSuccess])

  const dismissBanner = useCallback(() => {
    saveBannerDismissal(typeof window !== 'undefined' ? window.localStorage : null)
    setDismissed(true)
  }, [])

  const openInstallGuide = useCallback(() => {
    setGuideOpen(true)
  }, [])

  const closeInstallGuide = useCallback(() => {
    setGuideOpen(false)
  }, [])

  const dismissInstallSuccess = useCallback(() => {
    setInstallSuccess(false)
  }, [])

  // Direct two-click native install flow: Install OniT -> Browser confirmation
  const promptInstall = useCallback(async () => {
    if (isInstalled) return 'already_installed'

    // Read directly from live state OR global singleton so route/remount never loses the event
    const promptEvent = deferredPrompt || getDeferredInstallPrompt()

    if (promptEvent && typeof promptEvent.prompt === 'function') {
      try {
        await promptEvent.prompt()
        const choice = await promptEvent.userChoice
        clearDeferredInstallPrompt()
        setDeferredPromptState(null)

        if (choice?.outcome === 'accepted') {
          setIsInstalled(true)
          setGuideOpen(false)
          triggerInstallSuccess()
          return 'accepted'
        }

        // Remember user decline for 7 days so we do not repeatedly prompt
        saveBannerDismissal(typeof window !== 'undefined' ? window.localStorage : null)
        setDismissed(true)
        return 'dismissed'
      } catch {
        clearDeferredInstallPrompt()
        setDeferredPromptState(null)
        setGuideOpen(true)
        return 'guide'
      }
    }

    // No native prompt exposed by browser (iOS Safari, macOS Safari, Firefox, or ineligible state)
    setGuideOpen(true)
    return 'guide'
  }, [deferredPrompt, isInstalled, triggerInstallSuccess])

  const applyUpdate = useCallback(() => {
    setUpdateAvailable(false)
    if (updateSwRef.current) {
      updateSwRef.current(true)
    } else {
      window.location.reload()
    }
  }, [])

  const dismissUpdate = useCallback(() => {
    setUpdateAvailable(false)
  }, [])

  const value = useMemo(() => {
    const canShowInstallEntry = !isInstalled
    const canShowBanner = shouldShowInstallBanner({
      isInstalled,
      dismissed,
      isOffline,
      delayElapsed,
      isAssistantOpen,
      isKeyboardOpen,
    })
    return {
      platform,
      isInstalled,
      hasNativePrompt: Boolean(deferredPrompt || getDeferredInstallPrompt()),
      canShowInstallEntry,
      canShowBanner,
      delayElapsed,
      isAssistantOpen,
      isKeyboardOpen,
      installLabel: getInstallActionLabel(platform),
      isOffline,
      guideOpen,
      updateAvailable,
      installSuccess,
      promptInstall,
      dismissBanner,
      openInstallGuide,
      closeInstallGuide,
      applyUpdate,
      dismissUpdate,
      dismissInstallSuccess,
    }
  }, [
    platform,
    isInstalled,
    deferredPrompt,
    dismissed,
    isOffline,
    delayElapsed,
    isAssistantOpen,
    isKeyboardOpen,
    guideOpen,
    updateAvailable,
    installSuccess,
    promptInstall,
    dismissBanner,
    openInstallGuide,
    closeInstallGuide,
    applyUpdate,
    dismissUpdate,
    dismissInstallSuccess,
  ])

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>
}

export function usePwa() {
  const ctx = useContext(PwaContext)
  if (!ctx) {
    throw new Error('usePwa must be used within PwaProvider')
  }
  return ctx
}
