import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatMonthYear } from '../../../utils/providerJobs'

export default function WeeklyCalendarStrip({
  weekStartDate,
  days = [],
  selectedDateKey = '',
  onPrevWeek,
  onNextWeek,
  onToday,
  onSelectDate,
  onClearDate,
}) {
  const midDate = new Date(
    weekStartDate.getFullYear(),
    weekStartDate.getMonth(),
    weekStartDate.getDate() + 3,
  )

  return (
    <section className="pjb-calendar" aria-label="Weekly job schedule">
      <div className="pjb-cal-head">
        <div className="pjb-cal-title-row">
          <h2>{formatMonthYear(midDate)}</h2>
          {selectedDateKey && (
            <button type="button" className="pjb-all-dates-btn" onClick={onClearDate}>
              All dates
            </button>
          )}
        </div>

        <div className="pjb-cal-nav">
          <button
            type="button"
            className="pjb-cal-icon-btn"
            aria-label="Previous week"
            onClick={onPrevWeek}
          >
            <ChevronLeft size={17} aria-hidden="true" />
          </button>
          <button type="button" className="pjb-cal-today-btn" onClick={onToday}>
            Today
          </button>
          <button
            type="button"
            className="pjb-cal-icon-btn"
            aria-label="Next week"
            onClick={onNextWeek}
          >
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="pjb-days-row" role="group" aria-label="Select a day">
        {days.map((day) => {
          const isSelected = selectedDateKey === day.key
          const hasJobs = day.totalCount > 0
          return (
            <button
              key={day.key}
              type="button"
              aria-pressed={isSelected}
              className={
                'pjb-day' +
                (isSelected ? ' is-selected' : '') +
                (day.isToday && !isSelected ? ' is-today' : '') +
                (hasJobs ? ' has-jobs' : '')
              }
              onClick={() => onSelectDate(isSelected ? '' : day.key)}
            >
              <span className="pjb-day-wk">{day.weekday}</span>
              <strong className="pjb-day-num tabular-nums">{day.dayNum}</strong>
              <span className="pjb-day-meta tabular-nums">
                {day.totalCount > 0 ? (
                  <>
                    <i
                      className={day.confirmedCount > 0 ? 'is-conf' : 'is-asgn'}
                      aria-hidden="true"
                    />
                    <span>{day.totalCount}</span>
                  </>
                ) : (
                  <span className="pjb-day-dot-empty" aria-hidden="true">–</span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
