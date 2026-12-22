import { useEffect, useState } from 'react'
import { ArrowRight, MapPin, Search } from 'lucide-react'
import { WALKTHROUGH_LOCATION, WALKTHROUGH_QUERY } from '../../../utils/howItWorks'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function SearchDemo({
  acData,
  isPlaying,
  reducedMotion,
  onSelectService,
}) {
  const [charCount, setCharCount] = useState(() =>
    reducedMotion ? WALKTHROUGH_QUERY.length : 0,
  )

  useEffect(() => {
    if (reducedMotion) {
      setCharCount(WALKTHROUGH_QUERY.length)
      return undefined
    }
    if (!isPlaying && charCount > 0) return undefined
    if (charCount >= WALKTHROUGH_QUERY.length) return undefined

    const timer = window.setTimeout(
      () => setCharCount((prev) => Math.min(WALKTHROUGH_QUERY.length, prev + 1)),
      charCount === 0 ? 140 : 34,
    )
    return () => window.clearTimeout(timer)
  }, [charCount, isPlaying, reducedMotion])

  const typedText = WALKTHROUGH_QUERY.slice(0, charCount)
  const typingDone = charCount >= WALKTHROUGH_QUERY.length

  return (
    <div className="hm-walkthrough-search">
      <div className="hm-wt-screen-head">
        <h3>What service do you need?</h3>
      </div>

      <div className="hm-wt-loc-pill">
        <MapPin size={15} aria-hidden="true" />
        <span>{WALKTHROUGH_LOCATION}</span>
      </div>

      <div className={'hm-wt-search-input' + (!typingDone ? ' is-typing' : '')}>
        <Search size={16} className="hm-wt-search-ico" aria-hidden="true" />
        <span className="hm-wt-typed-text" aria-label={WALKTHROUGH_QUERY}>
          {typedText}
          {!reducedMotion && <span className="hm-wt-caret" aria-hidden="true" />}
        </span>
      </div>

      <div
        className={'hm-wt-result-wrap' + (typingDone ? ' is-visible' : '')}
        aria-live="polite"
      >
        <span className="hm-wt-rec-label">Recommended service</span>
        <button
          type="button"
          className="hm-wt-rec-card"
          onClick={onSelectService}
        >
          <span className="hm-wt-rec-thumb" aria-hidden="true">
            <ServiceThumbnail
              serviceId={acData.serviceId}
              size={52}
              className="hm-wt-rec-img"
              fallbackClassName="hm-wt-rec-fallback"
            />
          </span>
          <span className="hm-wt-rec-body">
            <strong>{acData.serviceName}</strong>
            <span className="hm-wt-rec-sub">Cooling check and repair</span>
            <span className="hm-wt-rec-price tabular-nums">
              From ₹{acData.taskPrice}
            </span>
          </span>
          <ArrowRight size={17} className="hm-wt-rec-arrow" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="hm-wt-primary-btn"
          onClick={onSelectService}
        >
          <span>Select service</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
