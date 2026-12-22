import { useState } from 'react'
import { ChevronDown, ChevronUp, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react'

const SORT_OPTIONS = [
  { value: 'overdue_first', label: 'Overdue first' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'highest', label: 'Highest amount' },
  { value: 'lowest', label: 'Lowest amount' },
  { value: 'due_asc', label: 'Earliest due date' },
]

export default function OemInvoiceFilters({
  summary,
  statusTab,
  search,
  models = [],
  modelFilter,
  dateRange,
  customStart,
  customEnd,
  dateError,
  amountRange,
  sortBy,
  isFiltered,
  onStatusTabChange,
  onSearchChange,
  onModelChange,
  onDateRangeChange,
  onCustomStartChange,
  onCustomEndChange,
  onAmountRangeChange,
  onSortChange,
  onClearFilters,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const tabs = [
    { id: 'all', label: 'All invoices', count: summary.totalCount },
    { id: 'paid', label: 'Paid', count: summary.paidCount },
    { id: 'unpaid', label: 'Unpaid', count: summary.unpaidCount },
    { id: 'overdue', label: 'Overdue', count: summary.overdueCount },
  ]

  return (
    <section className="oi-toolbar-section" aria-label="Invoice history filters">
      <div className="oi-toolbar-head">
        <h2 className="oi-section-title">Invoice history</h2>

        <div className="oi-tabs" role="tablist" aria-label="Filter invoices by payment status">
          {tabs.map((tab) => {
            const active =
              statusTab === tab.id ||
              (statusTab === 'outstanding' && (tab.id === 'unpaid' || tab.id === 'overdue'))
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusTab === tab.id}
                className={'oi-tab-btn' + (active && statusTab === tab.id ? ' is-active' : '') + (statusTab === 'outstanding' && (tab.id === 'unpaid' || tab.id === 'overdue') ? ' is-grouped' : '')}
                onClick={() => onStatusTabChange(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="oi-tab-count tabular-nums">({tab.count})</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Search + Filters */}
      <div className="oi-controls-card">
        <div className="oi-search-row">
          <div className="oi-search-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="oi-search-input"
              placeholder="Search invoice, ticket or model"
              aria-label="Search invoice, ticket or model"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="oi-search-clear"
                aria-label="Clear search"
                onClick={() => onSearchChange('')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            className="oi-mobile-filter-toggle"
            aria-expanded={mobileOpen}
            aria-controls="oi-filter-fields"
            onClick={() => setMobileOpen((v) => !v)}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            <span>Filters</span>
            {mobileOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>

        <div id="oi-filter-fields" className={'oi-filter-fields' + (mobileOpen ? ' is-open' : '')}>
          <label className="oi-field">
            <span>Product model</span>
            <select
              className="oi-select"
              value={modelFilter}
              onChange={(e) => onModelChange(e.target.value)}
            >
              <option value="all">All models</option>
              {models.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku || p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="oi-field">
            <span>Date range</span>
            <select
              className="oi-select"
              value={dateRange}
              onChange={(e) => onDateRangeChange(e.target.value)}
            >
              <option value="all">All dates</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="custom">Custom range</option>
            </select>
          </label>

          {dateRange === 'custom' && (
            <>
              <label className="oi-field">
                <span>From</span>
                <input
                  type="date"
                  className={'oi-date-input' + (dateError ? ' is-invalid' : '')}
                  value={customStart}
                  max={customEnd || undefined}
                  onChange={(e) => onCustomStartChange(e.target.value)}
                />
              </label>
              <label className="oi-field">
                <span>To</span>
                <input
                  type="date"
                  className={'oi-date-input' + (dateError ? ' is-invalid' : '')}
                  value={customEnd}
                  min={customStart || undefined}
                  onChange={(e) => onCustomEndChange(e.target.value)}
                />
              </label>
            </>
          )}

          <label className="oi-field">
            <span>Amount</span>
            <select
              className="oi-select"
              value={amountRange}
              onChange={(e) => onAmountRangeChange(e.target.value)}
            >
              <option value="all">All amounts</option>
              <option value="under_500">Under ₹500</option>
              <option value="500_to_1000">₹500 – ₹1,000</option>
              <option value="over_1000">Over ₹1,000</option>
            </select>
          </label>

          <label className="oi-field">
            <span>Sort by</span>
            <select
              className="oi-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {isFiltered && (
            <button type="button" className="oi-clear-btn" onClick={onClearFilters}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>

        {dateError && (
          <p className="oi-filter-error" role="alert">
            {dateError}
          </p>
        )}
      </div>
    </section>
  )
}
