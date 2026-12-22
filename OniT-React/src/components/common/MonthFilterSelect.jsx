import { CalendarDays, ChevronDown } from 'lucide-react'

export default function MonthFilterSelect({
  value,
  onChange,
  options = [],
  totalCount = 0,
  ariaLabel = 'Filter by month',
  allLabel = 'All months',
  className = '',
  isActive = false,
  disabled = false,
}) {
  return (
    <div className={'bk-month-select-wrap' + (className ? ' ' + className : '')}>
      <CalendarDays size={15} className="bk-month-select-icon" aria-hidden="true" />
      <select
        className={'ds-select bk-month-select' + (isActive ? ' is-active-filter' : '')}
        aria-label={ariaLabel}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="all">
          {allLabel} ({totalCount})
        </option>
        {options.map((opt) => (
          <option key={opt.key} value={opt.key}>
            {opt.label} ({opt.count})
          </option>
        ))}
      </select>
      <ChevronDown size={15} className="bk-month-select-caret" aria-hidden="true" />
    </div>
  )
}
