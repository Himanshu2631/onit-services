import { useEffect, useRef } from 'react'
import { CheckCircle2, PlusSquare, RefreshCw, Share, WifiOff, X } from 'lucide-react'
import { usePwa } from '../../context/PwaContext'
import { getInstallGuideContent } from '../../utils/pwa'
import './pwa.css'

export default function PwaStatusOverlays() {
  const {
    platform,
    guideOpen,
    closeInstallGuide,
    isOffline,
    updateAvailable,
    installSuccess,
    applyUpdate,
    dismissUpdate,
    dismissInstallSuccess,
  } = usePwa()
  const closeBtnRef = useRef(null)

  useEffect(() => {
    if (!guideOpen) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const raf = window.requestAnimationFrame(() => closeBtnRef.current?.focus())
    const onKey = (e) => {
      if (e.key === 'Escape') closeInstallGuide()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.cancelAnimationFrame(raf)
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [guideOpen, closeInstallGuide])

  const guide = getInstallGuideContent(platform)

  return (
    <>
      {isOffline && (
        <div className="pwa-offline-bar" role="status" aria-live="polite">
          <WifiOff size={15} aria-hidden="true" />
          <span>You&rsquo;re currently offline &mdash; bookings and submissions are paused.</span>
          <button
            type="button"
            className="pwa-offline-bar-btn"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      )}

      {updateAvailable && (
        <div className="pwa-update-toast" role="status" aria-live="polite">
          <RefreshCw size={15} aria-hidden="true" />
          <span>A new version of OniT is available.</span>
          <button type="button" className="pwa-update-btn" onClick={applyUpdate}>
            Refresh
          </button>
          <button
            type="button"
            className="pwa-update-dismiss"
            aria-label="Dismiss update notification"
            onClick={dismissUpdate}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      {installSuccess && (
        <div className="pwa-success-toast" role="status" aria-live="polite">
          <CheckCircle2 size={17} aria-hidden="true" />
          <span>OniT installed successfully!</span>
          <button
            type="button"
            className="pwa-update-dismiss"
            aria-label="Dismiss notification"
            onClick={dismissInstallSuccess}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      {guideOpen && (
        <div
          className="pwa-guide-layer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <button
            type="button"
            className="pwa-guide-backdrop"
            aria-label="Close installation instructions"
            onClick={closeInstallGuide}
          />
          <div className="pwa-guide-panel">
            <span className="pwa-guide-handle" aria-hidden="true" />
            <div className="pwa-guide-head">
              <div className="pwa-guide-brand">
                <img
                  src="/pwa-192x192.png"
                  alt="OniT Services"
                  width="44"
                  height="44"
                  className="pwa-guide-icon"
                />
                <div className="min-w-0">
                  <h2 id="pwa-guide-title" className="pwa-guide-title">
                    {guide.title}
                  </h2>
                  <p className="pwa-guide-sub">{guide.subtitle}</p>
                </div>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="pwa-guide-close"
                aria-label="Close installation instructions"
                onClick={closeInstallGuide}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <ol className="pwa-guide-steps">
              {guide.steps.map((step) => (
                <li key={step.number} className="pwa-guide-step">
                  <span className="pwa-guide-step-num" aria-hidden="true">
                    {step.number}
                  </span>
                  <div className="pwa-guide-step-body">
                    <strong>
                      {platform === 'ios' && step.number === 1 && (
                        <Share size={15} className="text-brand" aria-hidden="true" />
                      )}
                      {platform === 'ios' && step.number === 2 && (
                        <PlusSquare size={15} className="text-brand" aria-hidden="true" />
                      )}
                      <span>
                        Step {step.number}: {step.label}.
                      </span>
                    </strong>
                    <span>{step.detail}</span>
                  </div>
                </li>
              ))}
            </ol>

            <p className="pwa-guide-note">{guide.note}</p>

            <button
              type="button"
              className="pwa-guide-done-btn"
              onClick={closeInstallGuide}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  )
}
