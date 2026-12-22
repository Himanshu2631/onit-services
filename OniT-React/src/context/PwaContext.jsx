import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import {
  detectPwaPlatform,
  getInstallActionLabel,
  isBannerDismissed,
  isStandaloneDisplay,
  PWA_PROMPT_DELAY_MS,
  saveBannerDismissal,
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
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [dismissed, setDismissed] = useState(() =>
    typeof window !== 'undefined' ? isBannerDismissed(window.localStorage) : false,
  )
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false,
  )
  const [guideOpen, setGuideOpen] = useState(false)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [delayElapsed, setDelayElapsed] = useState(false)
  const [isAssistantOpen, setIsAssistantOpen] = useState(false)
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false)
  const updateSwRef = useRef(null)

  // Delay floating install prompt by 6s of browsing (never auto-triggers native browser dialog)
  useEffect(() => {
    const timer = window.setTimeout(() => setDelayElapsed(true), PWA_PROMPT_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [])

  // Hide floating prompt cleanly when OniT Assist chat or mobile virtual keyboard is open
  useEffect(() => {
    const onAssistState = (e) => setIsAssistantOpen(Boolean(e?.detail?.open))
    window.addEventListener('onit:assist-state', onAssistState)

    const vv = window.visualViewport
    const syncKeyboard = () => {
      if (!vv) return
      setIsKeyboardOpen(vv.height < window.innerHeight * 0.78)
    }
    vv?.addEventListener?.('resize', syncKeyboard)

    return () => {
      window.removeEventListener('onit:assist-state', onAssistState)
      vv?.removeEventListener?.('resize', syncKeyboard)
    }
  }, [])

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

  // Track standalone display mode, native install prompt, and installation completion
  useEffect(() => {
    const mq = window.matchMedia?.('(display-mode: standalone)')
    const syncStandalone = () => setIsInstalled(isStandaloneDisplay())
    syncStandalone()
    mq?.addEventListener?.('change', syncStandalone)

    const onBeforeInstallPrompt = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }
    const onAppInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
      setGuideOpen(false)
    }
    const onOnline = () => setIsOffline(false)
    const onOffline = () => setIsOffline(true)

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)

    return () => {
      mq?.removeEventListener?.('change', syncStandalone)
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onAppInstalled)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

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

  const promptInstall = useCallback(async () => {
    if (isInstalled) return 'already_installed'
    if (platform === 'ios') {
      setGuideOpen(true)
      return 'guide'
    }
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt()
        const choice = await deferredPrompt.userChoice
        setDeferredPrompt(null)
        if (choice?.outcome === 'accepted') {
          setIsInstalled(true)
          return 'accepted'
        }
        return 'dismissed'
      } catch {
        setDeferredPrompt(null)
        setGuideOpen(true)
        return 'guide'
      }
    }
    setGuideOpen(true)
    return 'guide'
  }, [deferredPrompt, isInstalled, platform])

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
      hasNativePrompt: Boolean(deferredPrompt),
      canShowInstallEntry,
      canShowBanner,
      delayElapsed,
      isAssistantOpen,
      isKeyboardOpen,
      installLabel: getInstallActionLabel(platform),
      isOffline,
      guideOpen,
      updateAvailable,
      promptInstall,
      dismissBanner,
      openInstallGuide,
      closeInstallGuide,
      applyUpdate,
      dismissUpdate,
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
    promptInstall,
    dismissBanner,
    openInstallGuide,
    closeInstallGuide,
    applyUpdate,
    dismissUpdate,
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
