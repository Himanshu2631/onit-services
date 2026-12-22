import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Pause, Play } from 'lucide-react'
import {
  WALKTHROUGH_STEPS,
  getNextWalkthroughStep,
  getStepDuration,
  getWalkthroughAcData,
  getWalkthroughDateOptions,
  shouldWalkthroughAutoPlay,
} from '../../../utils/howItWorks'
import SearchDemo from './SearchDemo'
import ScheduleDemo from './ScheduleDemo'
import TrackingDemo from './TrackingDemo'
import './howItWorks.css'

export default function HowItWorks() {
  const sectionRef = useRef(null)
  const acData = useMemo(() => getWalkthroughAcData(), [])
  const dateOptions = useMemo(() => getWalkthroughDateOptions(), [])

  // Strictly isolated local demonstration state — never modifies AppContext or localStorage
  const [activeStep, setActiveStep] = useState(0)
  const [demoRunKey, setDemoRunKey] = useState(0)
  const [selectedDateIdx, setSelectedDateIdx] = useState(0)
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0)
  const [manualScheduleOverride, setManualScheduleOverride] = useState(false)

  const [userPaused, setUserPaused] = useState(false)
  const [isInView, setIsInView] = useState(false)
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  )
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReducedMotion(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const onVis = () => setIsTabHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  useEffect(() => {
    if (!sectionRef.current || typeof IntersectionObserver === 'undefined') {
      setIsInView(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsInView(entries[0].isIntersecting)
      },
      { threshold: 0.2 },
    )
    observer.observe(sectionRef.current)
    return () => observer.disconnect()
  }, [])

  const isPlaying = shouldWalkthroughAutoPlay({
    isInView,
    isTabHidden,
    userPaused,
    reducedMotion,
  })

  // StrictMode-safe single timeout chain (6s -> 6s -> 7s -> loop to Step 01)
  useEffect(() => {
    if (!isPlaying) return undefined
    const timer = window.setTimeout(() => {
      setActiveStep((prev) => getNextWalkthroughStep(prev, WALKTHROUGH_STEPS.length))
      setDemoRunKey((k) => k + 1)
    }, getStepDuration(activeStep))
    return () => window.clearTimeout(timer)
  }, [isPlaying, activeStep, demoRunKey])

  const goToStep = useCallback((nextIdx, { pauseAuto = true } = {}) => {
    if (pauseAuto) setUserPaused(true)
    setActiveStep(nextIdx)
    setDemoRunKey((k) => k + 1)
  }, [])

  const handleSelectDate = useCallback((idx, isManual) => {
    setSelectedDateIdx(idx)
    if (isManual) {
      setManualScheduleOverride(true)
      setUserPaused(true)
    }
  }, [])

  const handleSelectSlot = useCallback((idx, isManual) => {
    setSelectedSlotIdx(idx)
    if (isManual) {
      setManualScheduleOverride(true)
      setUserPaused(true)
    }
  }, [])

  const handleReplay = useCallback(() => {
    setUserPaused(true)
    setDemoRunKey((k) => k + 1)
  }, [])

  const progressPct = (activeStep / (WALKTHROUGH_STEPS.length - 1)) * 100
  const selectedDate = dateOptions[selectedDateIdx] || dateOptions[0]
  const selectedSlotLabel = ['9 AM – 12 PM', '12 PM – 3 PM', '3 PM – 6 PM'][selectedSlotIdx]

  return (
    <section
      ref={sectionRef}
      className="hm-walkthrough"
      aria-labelledby="how-it-works-heading"
    >
      <div className="frame hm-wt-grid">
        {/* Left Column (45%) — Interactive Storytelling */}
        <div className="hm-wt-left">
          <span className="hm-wt-eyebrow">HOW IT WORKS</span>
          <h2 id="how-it-works-heading" className="hm-wt-heading">
            From a problem to <span>a solution.</span>
          </h2>
          <p className="hm-wt-sub">
            Book, schedule and track your service in three simple steps.
          </p>

          {/* Desktop Vertical Interactive Stepper */}
          <ol className="hm-wt-steps">
            <span className="hm-wt-steps-rail" aria-hidden="true">
              <span
                className="hm-wt-steps-fill"
                style={{ height: `${progressPct}%` }}
              />
            </span>
            {WALKTHROUGH_STEPS.map((step) => {
              const active = step.index === activeStep
              return (
                <li key={step.num}>
                  <button
                    type="button"
                    className={'hm-walkthrough-step' + (active ? ' is-active' : '')}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => goToStep(step.index)}
                  >
                    <span className="hm-wt-step-num tabular-nums">{step.num}</span>
                    <span className="min-w-0">
                      <span className="hm-wt-step-title">{step.title}</span>
                      <span className="hm-wt-step-desc">{step.description}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          {/* Mobile Compact Horizontal Step Selector */}
          <div className="hm-wt-mobile-nav">
            <div className="hm-wt-mobile-tabs" role="tablist" aria-label="Walkthrough steps">
              {WALKTHROUGH_STEPS.map((step) => {
                const active = step.index === activeStep
                return (
                  <button
                    key={step.num}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={'hm-wt-mobile-tab' + (active ? ' is-active' : '')}
                    onClick={() => goToStep(step.index)}
                  >
                    {step.shortLabel}
                  </button>
                )
              })}
            </div>
            <p className="hm-wt-mobile-desc">{WALKTHROUGH_STEPS[activeStep].description}</p>
          </div>

          <Link to="/services" className="btn hm-wt-cta hm-wt-cta-desktop">
            <span>Find a service</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {/* Right Column (55%) — Interactive Miniature Product Preview */}
        <div className="hm-walkthrough-preview" aria-label="Interactive booking demonstration">
          <div className="hm-wt-preview-bar">
            <span className="hm-wt-demo-badge">
              <span className="hm-wt-demo-dot" aria-hidden="true" />
              <span>Interactive demo</span>
            </span>

            {!reducedMotion && (
              <button
                type="button"
                className="hm-wt-play-btn"
                aria-label={userPaused ? 'Play walkthrough demo' : 'Pause walkthrough demo'}
                aria-pressed={userPaused}
                onClick={() => setUserPaused((p) => !p)}
              >
                {userPaused ? (
                  <Play size={14} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Pause size={14} fill="currentColor" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          <div className="hm-wt-stage" key={`${activeStep}-${demoRunKey}`}>
            {activeStep === 0 && (
              <SearchDemo
                acData={acData}
                isPlaying={isPlaying}
                reducedMotion={reducedMotion}
                onSelectService={() => goToStep(1)}
              />
            )}
            {activeStep === 1 && (
              <ScheduleDemo
                acData={acData}
                dateOptions={dateOptions}
                selectedDateIdx={selectedDateIdx}
                selectedSlotIdx={selectedSlotIdx}
                manualOverride={manualScheduleOverride}
                isPlaying={isPlaying}
                reducedMotion={reducedMotion}
                onSelectDate={handleSelectDate}
                onSelectSlot={handleSelectSlot}
                onPreviewBooking={() => goToStep(2)}
              />
            )}
            {activeStep === 2 && (
              <TrackingDemo
                acData={acData}
                selectedDateLabel={selectedDate.fullLabel}
                selectedSlotLabel={selectedSlotLabel}
                isPlaying={isPlaying}
                reducedMotion={reducedMotion}
                onReplay={handleReplay}
              />
            )}
          </div>
        </div>

        <Link to="/services" className="btn hm-wt-cta hm-wt-cta-mobile">
          <span>Find a service</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
