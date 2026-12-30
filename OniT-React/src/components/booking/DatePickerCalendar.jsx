import { useEffect, useId, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import {
  addDaysToIsoDate,
  buildCalendarMonthGrid,
  DEFAULT_BOOKING_HORIZON_DAYS,
  diffIsoDays,
  formatMonthYearHeading,
  getIstNowParts,
  parseIsoDate,
} from '../../utils/scheduling'
import './datePickerCalendar.css'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function stepMonth(year, month, delta) {
  const dt = new Date(Date.UTC(year, month - 1 + delta, 1))
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1 }
}

export default function DatePickerCalendar({
  open,
  selectedIsoDate,
  isDateDisabled,
  maxAdvanceDays = DEFAULT_BOOKING_HORIZON_DAYS,
  nowMs = null,
  onConfirm,
  onClose,
}) {
  const headingId = useId()
  const istToday = useMemo(() => getIstNowParts(nowMs ?? Date.now()).isoDate, [nowMs])
  const maxIso = useMemo(
    () => addDaysToIsoDate(istToday, maxAdvanceDays),
    [istToday, maxAdvanceDays],
  )

  const todayParts = parseIsoDate(istToday)
  const maxParts = parseIsoDate(maxIso)

  const [draftIso, setDraftIso] = useState(selectedIsoDate || istToday)
  const [viewMonth, setViewMonth] = useState(() => {
    const p = parseIsoDate(selectedIsoDate || istToday) || todayParts
    return { year: p.year, month: p.month }
  })

  useEffect(() => {
    if (!open) return
    const nextIso = selectedIsoDate || istToday
    setDraftIso(nextIso)
    const p = parseIsoDate(nextIso) || todayParts
    setViewMonth({ year: p.year, month: p.month })
  }, [open, selectedIsoDate, istToday])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [open, onClose])

  const cells = useMemo(
    () => buildCalendarMonthGrid(viewMonth.year, viewMonth.month),
    [viewMonth.year, viewMonth.month],
  )

  if (!open) return null

  const canPrev =
    viewMonth.year > todayParts.year ||
    (viewMonth.year === todayParts.year && viewMonth.month > todayParts.month)
  const canNext =
    viewMonth.year < maxParts.year ||
    (viewMonth.year === maxParts.year && viewMonth.month < maxParts.month)

  const draftInvalid =
    !draftIso ||
    diffIsoDays(istToday, draftIso) < 0 ||
    diffIsoDays(istToday, draftIso) > maxAdvanceDays ||
    Boolean(isDateDisabled?.(draftIso))

  return (
    <div className="dpc-root" role="dialog" aria-modal="true" aria-labelledby={headingId}>
      <button
        type="button"
        className="dpc-backdrop"
        aria-label="Close calendar"
        onClick={onClose}
      />

      <div className="dpc-surface">
        <div className="dpc-handle" aria-hidden="true" />

        <header className="dpc-head">
          <button
            type="button"
            className="dpc-nav-btn"
            aria-label="Previous month"
            disabled={!canPrev}
            onClick={() => canPrev && setViewMonth((m) => stepMonth(m.year, m.month, -1))}
          >
            <ChevronLeft size={17} aria-hidden="true" />
          </button>

          <strong id={headingId} className="dpc-month-title">
            {formatMonthYearHeading(viewMonth.year, viewMonth.month)}
          </strong>

          <div className="dpc-head-right">
            <button
              type="button"
              className="dpc-nav-btn"
              aria-label="Next month"
              disabled={!canNext}
              onClick={() => canNext && setViewMonth((m) => stepMonth(m.year, m.month, 1))}
            >
              <ChevronRight size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="dpc-close-mobile"
              aria-label="Close calendar"
              onClick={onClose}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="dpc-weekdays" aria-hidden="true">
          {WEEKDAYS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>

        <div className="dpc-grid" role="grid" aria-labelledby={headingId}>
          {cells.map((cell, idx) => {
            if (!cell) {
              return <span key={`empty-${idx}`} className="dpc-empty" aria-hidden="true" />
            }
            const dayDiff = diffIsoDays(istToday, cell.isoDate)
            const outOfBounds = dayDiff < 0 || dayDiff > maxAdvanceDays
            const noSlots = !outOfBounds && Boolean(isDateDisabled?.(cell.isoDate))
            const disabled = outOfBounds || noSlots
            const isToday = cell.isoDate === istToday
            const isSelected = cell.isoDate === draftIso && !disabled

            return (
              <button
                key={cell.isoDate}
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                aria-label={`${cell.isoDate}${isToday ? ', Today' : ''}${noSlots ? ', No slots available' : ''}`}
                className={
                  'dpc-day tabular-nums' +
                  (isToday ? ' is-today' : '') +
                  (isSelected ? ' is-selected' : '') +
                  (noSlots ? ' is-unavailable' : '')
                }
                onClick={() => setDraftIso(cell.isoDate)}
              >
                {cell.day}
              </button>
            )
          })}
        </div>

        <footer className="dpc-foot">
          <button type="button" className="outline-btn dpc-foot-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn dpc-foot-btn"
            disabled={draftInvalid}
            onClick={() => !draftInvalid && onConfirm(draftIso)}
          >
            Confirm date
          </button>
        </footer>
      </div>
    </div>
  )
}
