import { useEffect, useRef, useState } from 'react'
import { Info, MapPin } from 'lucide-react'

export default function AreasSummaryStrip({ summary }) {
  const [infoOpen, setInfoOpen] = useState(false)
  const popRef = useRef(null)

  useEffect(() => {
    if (!infoOpen) return undefined
    const onDown = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) setInfoOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setInfoOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [infoOpen])

  return (
    <section className="par-summary" aria-label="Service area coverage summary">
      <div className="par-sum-left">
        <span className="par-sum-icon" aria-hidden="true">
          <MapPin size={20} strokeWidth={2} />
        </span>
        <div className="par-sum-copy">
          <div className="par-sum-title-row">
            <h2>Your coverage</h2>
            <div className="par-info-wrap" ref={popRef}>
              <button
                type="button"
                className="par-info-btn"
                aria-label="About changing service areas"
                aria-expanded={infoOpen}
                onClick={() => setInfoOpen((v) => !v)}
              >
                <Info size={14} aria-hidden="true" />
              </button>
              {infoOpen && (
                <div className="par-info-pop" role="note">
                  Changing your service areas will not affect jobs you have already accepted.
                </div>
              )}
            </div>
          </div>
          <p>Active selections control which requests match your profile.</p>
        </div>
      </div>

      <dl className="par-sum-stats">
        <div>
          <dt>Selected areas</dt>
          <dd className="tabular-nums">{summary.selectedCount}</dd>
        </div>
        <div>
          <dt>Cities covered</dt>
          <dd className="tabular-nums">{summary.citiesCount}</dd>
        </div>
        <div>
          <dt>Available areas</dt>
          <dd className="tabular-nums">{summary.availableCount}</dd>
        </div>
      </dl>
    </section>
  )
}
