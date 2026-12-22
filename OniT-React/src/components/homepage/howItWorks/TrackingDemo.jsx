import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Check, MapPin, RotateCcw, Wrench } from 'lucide-react'
import {
  TRACKING_STAGES,
  WALKTHROUGH_LOCATION,
  WALKTHROUGH_REF,
} from '../../../utils/howItWorks'
import ServiceThumbnail from '../../common/ServiceThumbnail'

const STAGE_TONES = ['requested', 'assigned', 'accepted', 'in-progress', 'completed']

export default function TrackingDemo({
  acData,
  selectedDateLabel,
  selectedSlotLabel,
  isPlaying,
  reducedMotion,
  onReplay,
}) {
  const maxStage = TRACKING_STAGES.length - 1
  const [stageIdx, setStageIdx] = useState(() => (reducedMotion ? maxStage : 0))

  useEffect(() => {
    if (reducedMotion) {
      setStageIdx(maxStage)
      return undefined
    }
    if (!isPlaying && stageIdx < maxStage) return undefined
    if (stageIdx >= maxStage) return undefined

    const timer = window.setTimeout(() => {
      setStageIdx((prev) => Math.min(maxStage, prev + 1))
    }, 580)
    return () => window.clearTimeout(timer)
  }, [stageIdx, isPlaying, reducedMotion, maxStage])

  const progressPct = (stageIdx / maxStage) * 100
  const isComplete = stageIdx >= maxStage
  const activeTone = STAGE_TONES[stageIdx] || 'assigned'

  return (
    <div className="hm-walkthrough-tracking">
      <div className="hm-wt-screen-head">
        <h3>Track your service</h3>
      </div>

      {/* Dashboard-Matched Service Header Row */}
      <div className="hm-wtd-head">
        <span className="hm-wtd-thumb" aria-hidden="true">
          <ServiceThumbnail
            serviceId={acData.serviceId}
            size={42}
            className="hm-wtd-img"
            fallbackClassName="hm-wtd-fallback"
          />
        </span>
        <div className="min-w-0 flex-1">
          <div className="hm-wtd-title-row">
            <strong>{acData.serviceName}</strong>
            <span className="hm-wtd-ref tabular-nums">{WALKTHROUGH_REF}</span>
          </div>
          <span className="hm-wtd-task">{acData.taskName}</span>
        </div>
        <span className={`hm-wtd-badge is-${activeTone}`} role="status">
          {TRACKING_STAGES[stageIdx]}
        </span>
      </div>

      <p className="hm-wtd-desc">
        {acData.serviceName} — {acData.taskName}
      </p>

      {/* Dashboard-Matched Compact Info Strip */}
      <div className="hm-wtd-meta-strip">
        <span className="hm-wtd-meta-item">
          <CalendarDays size={15} aria-hidden="true" />
          <span className="tabular-nums">
            {selectedDateLabel} · {selectedSlotLabel}
          </span>
        </span>
        <span className="hm-wtd-meta-item">
          <MapPin size={15} aria-hidden="true" />
          <span>{WALKTHROUGH_LOCATION}</span>
        </span>
        <span className="hm-wtd-meta-item">
          <Wrench size={15} aria-hidden="true" />
          <strong>{acData.professionalName}</strong>
        </span>
      </div>

      {/* Dashboard-Matched Horizontal 5-Stage Progress Stepper */}
      <div className="hm-wtd-stepper-wrap">
        <div className="hm-wtd-rail-bg" aria-hidden="true" />
        <div
          className="hm-wtd-rail-fill"
          style={{ width: `${progressPct}%` }}
          aria-hidden="true"
        />
        <ol className="hm-wtd-stepper" aria-label="Sample booking progress">
          {TRACKING_STAGES.map((label, idx) => {
            const done = idx < stageIdx || (isComplete && idx === maxStage)
            const current = !isComplete && idx === stageIdx
            return (
              <li
                key={label}
                className={
                  'hm-wtd-step' + (done ? ' is-done' : current ? ' is-current' : '')
                }
              >
                <span className="hm-wtd-node" aria-hidden="true">
                  {done ? <Check size={13} strokeWidth={3} /> : idx + 1}
                </span>
                <span className="hm-wtd-step-label">{label}</span>
              </li>
            )
          })}
        </ol>
      </div>

      {/* Dashboard-Matched Footer Action Row */}
      <div className="hm-wtd-foot">
        <div className="hm-wtd-foot-left">
          <button type="button" className="hm-wt-replay-btn" onClick={onReplay}>
            <RotateCcw size={13} aria-hidden="true" />
            <span>Replay demo</span>
          </button>
          {isComplete && (
            <span className="hm-wt-done-badge">
              <Check size={13} strokeWidth={2.6} aria-hidden="true" />
              <span>Completed</span>
            </span>
          )}
        </div>
        <Link to="/services" className="hm-wtd-help-link">
          Book a service
        </Link>
      </div>
    </div>
  )
}
