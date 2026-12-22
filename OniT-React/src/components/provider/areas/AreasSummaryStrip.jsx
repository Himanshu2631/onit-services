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
    <section className="par-summary" aria-label="Your service area summary">
      <div className="par-sum-left">
        <span className="par-sum-icon" aria-hidden="true">
          <MapPin size={22} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <div className="par-sum-title-row">
            <h2>
              You&apos;re covering{' '}
              <span className="tabular-nums">{summary.selectedCount}</span> service{' '}
              {summary.selectedCount === 1 ? 'area' : 'areas'}
            </h2>
            <div className="par-info-wrap" ref={popRef}>
              <button
                type="button"
                className="par-info-btn"
                aria-label="About changing service areas"
                aria-expanded={infoOpen}
                onClick={() => setInfoOpen((v) => !v)}
              >
                <Info size={15} aria-hidden="true" />
              </button>
              {infoOpen && (
                <div className="par-info-pop" role="note">
                  Changing your service areas will not affect jobs you have already accepted.
                </div>
              )}
            </div>
          </div>
          <p>Your selected areas help determine which job requests you can receive.</p>
        </div>
      </div>

      <div className="par-sum-stats">
        <div>
          <strong className="tabular-nums">{summary.selectedCount}</strong>
          <span>Selected {summary.selectedCount === 1 ? 'area' : 'areas'}</span>
        </div>
        <div>
          <strong className="tabular-nums">{summary.citiesCount}</strong>
          <span>{summary.citiesCount === 1 ? 'City' : 'Cities'}</span>
        </div>
      </div>
    </section>
  )
}
