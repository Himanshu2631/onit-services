import { useEffect, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { WALKTHROUGH_SLOTS } from '../../../utils/howItWorks'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function ScheduleDemo({
  acData,
  dateOptions,
  selectedDateIdx,
  selectedSlotIdx,
  manualOverride,
  isPlaying,
  reducedMotion,
  onSelectDate,
  onSelectSlot,
  onPreviewBooking,
}) {
  const [autoPhase, setAutoPhase] = useState(0)

  // Sequentially highlight a sample date then a time slot unless the user manually picked one
  useEffect(() => {
    if (manualOverride || reducedMotion || !isPlaying) return undefined
    if (autoPhase >= 2) return undefined

    const timer = window.setTimeout(
      () => {
        if (autoPhase === 0) {
          onSelectDate(1, false)
          setAutoPhase(1)
        } else {
          onSelectSlot(1, false)
          setAutoPhase(2)
        }
      },
      autoPhase === 0 ? 400 : 500,
    )
    return () => window.clearTimeout(timer)
  }, [autoPhase, manualOverride, reducedMotion, isPlaying, onSelectDate, onSelectSlot])

  return (
    <div className="hm-walkthrough-schedule">
      <div className="hm-wt-screen-head">
        <h3>Schedule your visit</h3>
      </div>

      <div className="hm-wt-mini-service">
        <span className="hm-wt-mini-thumb" aria-hidden="true">
          <ServiceThumbnail
            serviceId={acData.serviceId}
            size={44}
            className="hm-wt-mini-img"
            fallbackClassName="hm-wt-mini-fallback"
          />
        </span>
        <div className="min-w-0 flex-1">
          <strong className="block text-sm text-ink truncate">
            AC {acData.taskName.toLowerCase()}
          </strong>
          <span className="block text-xs text-muted">{acData.serviceName}</span>
        </div>
        <strong className="hm-wt-mini-price tabular-nums">₹{acData.taskPrice}</strong>
      </div>

      <div className="hm-wt-field-group">
        <span className="hm-wt-group-label">Select a date</span>
        <div className="hm-wt-date-grid" role="group" aria-label="Sample visit dates">
          {dateOptions.map((opt, idx) => {
            const active = selectedDateIdx === idx
            return (
              <button
                key={opt.shortDate}
                type="button"
                aria-pressed={active}
                className={'hm-wt-date-pill' + (active ? ' is-selected' : '')}
                onClick={() => onSelectDate(idx, true)}
              >
                <span className="hm-wt-date-day">{opt.dayLabel}</span>
                <span className="hm-wt-date-num tabular-nums">{opt.shortDate}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="hm-wt-field-group">
        <span className="hm-wt-group-label">Select a time slot</span>
        <div className="hm-wt-slot-grid" role="group" aria-label="Sample time slots">
          {WALKTHROUGH_SLOTS.map((slot, idx) => {
            const active = selectedSlotIdx === idx
            return (
              <button
                key={slot}
                type="button"
                aria-pressed={active}
                className={'hm-wt-slot-pill' + (active ? ' is-selected' : '')}
                onClick={() => onSelectSlot(idx, true)}
              >
                {active && <Check size={13} strokeWidth={2.6} aria-hidden="true" />}
                <span>{slot}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="hm-wt-price-row">
        <span>Estimated service charge</span>
        <strong className="tabular-nums">₹{acData.taskPrice}</strong>
      </div>

      <button type="button" className="hm-wt-primary-btn" onClick={onPreviewBooking}>
        <span>Preview booking</span>
        <ArrowRight size={15} aria-hidden="true" />
      </button>
    </div>
  )
}
