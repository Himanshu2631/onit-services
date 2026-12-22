import { Search, X } from 'lucide-react'

export default function InvoiceFilters({
  summary,
  statusTab,
  search,
  dateRange,
  customStart,
  customEnd,
  amountRange,
  sortBy,
  dateError,
  shownCount,
  isFiltered,
  onStatusTabChange,
  onSearchChange,
  onDateRangeChange,
  onCustomStartChange,
  onCustomEndChange,
  onAmountRangeChange,
  onSortChange,
  onClear,
}) {
  const tabs = [
    { id: 'all', label: 'All', count: summary.totalCount },
    { id: 'paid', label: 'Paid', count: summary.paidCount },
    { id: 'unpaid', label: 'Unpaid', count: summary.unpaidCount },
    { id: 'overdue', label: 'Overdue', count: summary.overdueCount },
  ]

  return (
    <div className="civ-filters-wrap">
      <div className="civ-head-row">
        <h2 className="civ-section-title">Invoice history</h2>
        <span className="civ-count-label tabular-nums" role="status" aria-live="polite">
          Showing {shownCount} of {summary.totalCount}{' '}
          {summary.totalCount === 1 ? 'invoice' : 'invoices'}
        </span>
      </div>

      {/* Status Tabs */}
      <div className="civ-status-tabs" role="tablist" aria-label="Filter invoices by payment status">
        {tabs.map((t) => {
          const active = statusTab === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={'civ-status-tab' + (active ? ' is-active' : '')}
              onClick={() => onStatusTabChange(t.id)}
            >
              <span>{t.label}</span>
              <b className="tabular-nums">{t.count}</b>
            </button>
          )
        })}
      </div>

      {/* Compact Toolbar */}
      <div className="civ-toolbar" role="search" aria-label="Search and filter invoices">
        <div className="civ-search-field">
          <Search size={16} className="civ-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="civ-search-input"
            aria-label="Search invoices"
            placeholder="Search invoice, ticket, service or site"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="civ-search-clear"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="civ-toolbar-right">
          <select
            className="civ-select"
            aria-label="Filter by date range"
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value)}
          >
            <option value="all">All dates</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="custom">Custom range</option>
          </select>

          <select
            className="civ-select"
            aria-label="Filter by amount range"
            value={amountRange}
            onChange={(e) => onAmountRangeChange(e.target.value)}
          >
            <option value="all">All amounts</option>
            <option value="under_300">Under ₹300</option>
            <option value="300_to_600">₹300 – ₹600</option>
            <option value="over_600">Over ₹600</option>
          </select>

          <select
            className="civ-select"
            aria-label="Sort invoices"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
          >
            <option value="overdue_first">Overdue first</option>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="highest">Highest amount</option>
            <option value="lowest">Lowest amount</option>
            <option value="due_asc">Earliest due date</option>
          </select>

          {isFiltered && (
            <button type="button" className="civ-clear-btn" onClick={onClear}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {dateRange === 'custom' && (
        <div className="civ-custom-dates">
          <label>
            <span>From</span>
            <input
              type="date"
              className="civ-date-input"
              value={customStart}
              onChange={(e) => onCustomStartChange(e.target.value)}
            />
          </label>
          <label>
            <span>To</span>
            <input
              type="date"
              className="civ-date-input"
              value={customEnd}
              onChange={(e) => onCustomEndChange(e.target.value)}
            />
          </label>
          {dateError && (
            <span className="civ-date-error" role="alert">
              {dateError}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
