import { useLocation } from 'react-router-dom'
import { Download, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { usePwa } from '../../context/PwaContext'
import './pwa.css'

function isPromptBlockedRoute(pathname) {
  return (
    pathname.startsWith('/login') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/customer') ||
    pathname.startsWith('/client') ||
    pathname.startsWith('/oem') ||
    pathname.startsWith('/provider')
  )
}

export default function PwaInstallBanner() {
  const { pathname } = useLocation()
  const { modal } = useApp()
  const {
    canShowBanner,
    platform,
    installLabel,
    promptInstall,
    dismissBanner,
  } = usePwa()

  // Do not interrupt authentication, dashboards, or active booking/overlay modals
  if (!canShowBanner || modal || isPromptBlockedRoute(pathname)) return null

  const mobileCta = platform === 'ios' ? 'Add' : 'Install'

  return (
    <aside className="pwa-float-prompt" role="region" aria-label="Install OniT Services">
      {/* Desktop bottom-left floating card */}
      <div className="pwa-desk-card">
        <div className="pwa-desk-head">
          <div className="pwa-desk-brand">
            <span className="pwa-app-icon-box" aria-hidden="true">
              <img src="/pwa-192x192.png" alt="" width="40" height="40" decoding="async" />
            </span>
            <h2 className="pwa-desk-title">Install OniT Services</h2>
          </div>
          <button
            type="button"
            className="pwa-float-close"
            aria-label="Dismiss install prompt"
            onClick={dismissBanner}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <p className="pwa-desk-desc">
          Access all your services directly from your desktop.
        </p>
        <div className="pwa-desk-actions">
          <button
            type="button"
            className="pwa-banner-primary"
            onClick={promptInstall}
          >
            <Download size={15} aria-hidden="true" />
            <span>{installLabel}</span>
          </button>
          <button
            type="button"
            className="pwa-desk-later"
            onClick={dismissBanner}
          >
            Maybe later
          </button>
        </div>
      </div>

      {/* Mobile compact floating banner above bottom navigation */}
      <div className="pwa-mob-bar">
        <span className="pwa-app-icon-box is-sm" aria-hidden="true">
          <img src="/pwa-192x192.png" alt="" width="34" height="34" decoding="async" />
        </span>
        <div className="pwa-mob-copy">
          <strong>Install OniT</strong>
          <span>Add to your home screen</span>
        </div>
        <button
          type="button"
          className="pwa-mob-install-btn"
          onClick={promptInstall}
        >
          {mobileCta}
        </button>
        <button
          type="button"
          className="pwa-float-close is-sm"
          aria-label="Dismiss install prompt"
          onClick={dismissBanner}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </aside>
  )
}
