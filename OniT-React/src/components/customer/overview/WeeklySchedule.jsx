import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import {
  addLocalDays,
  formatSelectedDayHeading,
  formatSlotDisplay,
  formatWeekMonthLabel,
  getDefaultSelectedDateKey,
  getWeekDays,
  groupAppointmentsByDate,
  parseLocalCalendarDay,
  startOfWeekMonday,
  toLocalDateKey,
} from '../../../utils/customerOverview'
import { StatusBadge } from '../../common/DashboardUI'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function WeeklySchedule({
  jobs = [],
  primaryJob = null,
  onSelectJob,
}) {
  const todayKey = useMemo(() => toLocalDateKey(Date.now()), [])
  const defaultDateKey = useMemo(
    () => getDefaultSelectedDateKey({ jobs, primaryJob }),
    [jobs, primaryJob],
  )
  const [selectedKey, setSelectedKey] = useState(defaultDateKey)
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeekMonday(parseLocalCalendarDay(defaultDateKey) || new Date()),
  )

  const currentWeekStartKey = useMemo(
    () => toLocalDateKey(startOfWeekMonday(new Date())),
    [],
  )
  const isCurrentWeek = toLocalDateKey(weekStart) === currentWeekStartKey

  const appointmentsMap = useMemo(() => groupAppointmentsByDate(jobs), [jobs])
  const weekDays = useMemo(() => getWeekDays(weekStart), [weekStart])
  const monthLabel = useMemo(() => formatWeekMonthLabel(weekStart), [weekStart])

  const selectedDayJobs = appointmentsMap.get(selectedKey) || []
  const primaryOnSelectedDay =
    primaryJob &&
    primaryJob.status !== 'cancelled' &&
    toLocalDateKey(parseLocalCalendarDay(primaryJob.scheduledDate)) === selectedKey
      ? primaryJob
      : null

  // Do not duplicate the featured active service in the regular appointment rows
  const regularAppointments = selectedDayJobs.filter(
    (j) => !primaryOnSelectedDay || j.id !== primaryOnSelectedDay.id,
  )

  function handlePrevWeek() {
    setWeekStart((prev) => addLocalDays(prev, -7))
  }

  function handleNextWeek() {
    setWeekStart((prev) => addLocalDays(prev, 7))
  }

  function handleJumpToday() {
    const today = new Date()
    setWeekStart(startOfWeekMonday(today))
    setSelectedKey(todayKey)
  }

  function handleDayKeyDown(e, idx) {
    let nextIdx = null
    if (e.key === 'ArrowRight') nextIdx = idx + 1
    else if (e.key === 'ArrowLeft') nextIdx = idx - 1
    else if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = 6
    if (nextIdx === null) return

    e.preventDefault()
    if (nextIdx < 0) {
      const prevStart = addLocalDays(weekStart, -7)
      const targetDate = addLocalDays(prevStart, 6)
      setWeekStart(prevStart)
      setSelectedKey(toLocalDateKey(targetDate))
      return
    }
    if (nextIdx > 6) {
      const nextStart = addLocalDays(weekStart, 7)
      setWeekStart(nextStart)
      setSelectedKey(toLocalDateKey(nextStart))
      return
    }
    const targetDay = weekDays[nextIdx]
    setSelectedKey(targetDay.key)
    const btn = e.currentTarget.parentElement?.querySelector(`[data-day-key="${targetDay.key}"]`)
    btn?.focus()
  }

  return (
    <section aria-labelledby="co-schedule-heading">
      <div className="co-sec-head">
        <h2 id="co-schedule-heading">Your schedule</h2>
        <Link to="/customer/bookings?tab=active" className="co-sec-link">
          <span>See all</span>
          <ArrowRight size={14} className="co-cta-arrow" aria-hidden="true" />
        </Link>
      </div>

      <div className="co-calendar-card">
        {/* Calendar Header */}
        <div className="co-cal-header">
          <div className="co-cal-month-wrap">
            <strong className="co-cal-month">{monthLabel}</strong>
            {!isCurrentWeek && (
              <button
                type="button"
                className="co-cal-today-btn"
                onClick={handleJumpToday}
              >
                Today
              </button>
            )}
          </div>
          <div className="co-cal-nav">
            <button
              type="button"
              className="co-cal-nav-btn"
              aria-label="Previous week"
              onClick={handlePrevWeek}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="co-cal-nav-btn"
              aria-label="Next week"
              onClick={handleNextWeek}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 7-Day Week Selector */}
        <div className="co-cal-week" role="group" aria-label={`Week of ${monthLabel}`}>
          {weekDays.map((day, idx) => {
            const count = (appointmentsMap.get(day.key) || []).length
            const dots = Math.min(3, count)
            const isSelected = day.key === selectedKey
            return (
              <button
                key={day.key}
                type="button"
                data-day-key={day.key}
                aria-pressed={isSelected}
                aria-label={`${formatSelectedDayHeading(day.date)}${count ? `, ${count} appointment${count > 1 ? 's' : ''}` : ''}`}
                className={
                  'co-cal-day' +
                  (isSelected ? ' is-selected' : '') +
                  (day.isToday && !isSelected ? ' is-today' : '')
                }
                onClick={() => setSelectedKey(day.key)}
                onKeyDown={(e) => handleDayKeyDown(e, idx)}
              >
                <span className="co-cal-weekday">{day.weekday}</span>
                <span className="co-cal-num tabular-nums">{day.dayNum}</span>
                <span className="co-cal-dots" aria-hidden="true">
                  {Array.from({ length: dots }, (_, i) => (
                    <span key={i} className="co-cal-dot" />
                  ))}
                </span>
              </button>
            )
          })}
        </div>

        {/* Selected Day Appointments */}
        <div className="co-cal-agenda" key={selectedKey}>
          <div className="co-cal-agenda-head">
            <span>{formatSelectedDayHeading(selectedKey)}</span>
          </div>

          {primaryOnSelectedDay && (
            <a href="#co-active-service-panel" className="co-cal-featured-marker">
              <span className="co-cal-marker-dot" aria-hidden="true" />
              <span className="min-w-0">
                <strong>Featured above:</strong>{' '}
                {getServiceById(primaryOnSelectedDay.serviceId)?.name ||
                  primaryOnSelectedDay.serviceId}{' '}
                <span className="tabular-nums">#{primaryOnSelectedDay.ref}</span>
              </span>
              <ArrowRight size={13} className="co-cta-arrow shrink-0" aria-hidden="true" />
            </a>
          )}

          {regularAppointments.length === 0 ? (
            !primaryOnSelectedDay ? (
              <p className="co-cal-empty">No visits scheduled for this day.</p>
            ) : (
              <p className="co-cal-empty is-subtle">
                No other visits scheduled for this day.
              </p>
            )
          ) : (
            <div className="co-cal-rows">
              {regularAppointments.map((job) => {
                const svc = getServiceById(job.serviceId)
                const slot = formatSlotDisplay(job.scheduledSlot)
                return (
                  <button
                    key={job.id}
                    type="button"
                    className="co-cal-row"
                    onClick={() => onSelectJob?.(job)}
                  >
                    <span className="co-svc-thumb-sm" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={job.serviceId}
                        size={32}
                        className="co-svc-img-sm"
                        fallbackClassName="co-svc-fallback"
                      />
                    </span>

                    <span className="co-cal-row-body">
                      <span className="co-cal-row-top">
                        <strong>{svc?.name || job.serviceId}</strong>
                        <StatusBadge status={job.status} />
                      </span>
                      <span className="co-cal-row-time tabular-nums">
                        {slot || job.taskLabel}
                      </span>
                    </span>

                    <ChevronRight size={15} className="co-visit-chev" aria-hidden="true" />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
