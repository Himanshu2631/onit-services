import { CalendarRange, MapPin, RotateCcw } from 'lucide-react'
import { serviceCatalog } from '../../../data/catalog'

export default function ReportFilters({
  rangeMode,
  customStart,
  customEnd,
  serviceId,
  dateError,
  activeSiteName,
  isFiltered,
  onRangeModeChange,
  onCustomStartChange,
  onCustomEndChange,
  onServiceChange,
  onReset,
}) {
  return (
    <div className="cr-filter-wrap">
      <div className="cr-filters" role="region" aria-label="Report filters">
        <div className="cr-filter-group">
          <label className="cr-filter-label" htmlFor="cr-range-select">
            Date range
          </label>
          <select
            id="cr-range-select"
            className="cr-select"
            value={rangeMode}
            onChange={(e) => onRangeModeChange(e.target.value)}
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="custom">Custom range</option>
          </select>
        </div>

        {rangeMode === 'custom' && (
          <div className="cr-custom-dates">
            <div className="cr-filter-group">
              <label className="cr-filter-label" htmlFor="cr-date-start">
                From
              </label>
              <input
                id="cr-date-start"
                type="date"
                className={'cr-date-input' + (dateError ? ' is-invalid' : '')}
                value={customStart}
                onChange={(e) => onCustomStartChange(e.target.value)}
              />
            </div>
            <div className="cr-filter-group">
              <label className="cr-filter-label" htmlFor="cr-date-end">
                To
              </label>
              <input
                id="cr-date-end"
                type="date"
                className={'cr-date-input' + (dateError ? ' is-invalid' : '')}
                value={customEnd}
                onChange={(e) => onCustomEndChange(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="cr-filter-group">
          <label className="cr-filter-label" htmlFor="cr-service-select">
            Service category
          </label>
          <select
            id="cr-service-select"
            className="cr-select"
            value={serviceId}
            onChange={(e) => onServiceChange(e.target.value)}
          >
            <option value="all">All services</option>
            {serviceCatalog.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {svc.name}
              </option>
            ))}
          </select>
        </div>

        <span
          className="cr-site-scope-chip"
          title="Controlled by the site selector in the top navigation bar"
        >
          <MapPin size={14} aria-hidden="true" />
          <span>Site: {activeSiteName || 'All Sites'}</span>
        </span>

        {isFiltered && (
          <button type="button" className="cr-reset-btn" onClick={onReset}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset filters</span>
          </button>
        )}
      </div>

      {dateError && (
        <p className="cr-filter-error" role="alert">
          <CalendarRange size={14} aria-hidden="true" />
          <span>{dateError}</span>
        </p>
      )}
    </div>
  )
}
