import { RotateCcw, Search, X } from 'lucide-react'
import { PRIORITY_ORDER } from '../../../utils/oemTat'

const TAT_STATE_OPTIONS = [
  { value: 'all', label: 'All TAT states' },
  { value: 'overdue', label: 'Overdue (active)' },
  { value: 'at_risk', label: 'At risk' },
  { value: 'on_track', label: 'On track' },
  { value: 'resolved_within_target', label: 'Resolved within target' },
  { value: 'resolved_late', label: 'Resolved late' },
  { value: 'unknown', label: 'Missing timestamp' },
]

const SORT_OPTIONS = [
  { value: 'urgency', label: 'Urgency first' },
  { value: 'most_overdue', label: 'Most overdue' },
  { value: 'nearest_deadline', label: 'Nearest deadline' },
  { value: 'longest_elapsed', label: 'Longest elapsed time' },
  { value: 'newest', label: 'Newest first' },
]

export default function TATFilters({
  summary,
  models = [],
  scopeTab,
  stateFilter,
  priorityFilter,
  modelFilter,
  search,
  sortBy,
  isFiltered,
  onScopeTabChange,
  onStateChange,
  onPriorityChange,
  onModelChange,
  onSearchChange,
  onSortChange,
  onClearFilters,
}) {
  const tabs = [
    { id: 'active', label: 'Active tickets', count: summary.activeTotal },
    { id: 'completed', label: 'Completed tickets', count: summary.completedTotal },
    { id: 'all', label: 'All tickets', count: summary.total },
  ]

  return (
    <section className="otat-toolbar-section" aria-label="Ticket monitoring filters">
      <div className="otat-toolbar-head">
        <h2 className="otat-section-title">Ticket monitoring</h2>

        <div className="otat-tabs" role="tablist" aria-label="Ticket lifecycle view">
          {tabs.map((tab) => {
            const active = scopeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={'otat-tab-btn' + (active ? ' is-active' : '')}
                onClick={() => onScopeTabChange(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="otat-tab-count tabular-nums">({tab.count})</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="otat-controls-card">
        <div className="otat-search-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="otat-search-input"
            placeholder="Search ticket, product or technician"
            aria-label="Search ticket, product or technician"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="otat-search-clear"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="otat-filter-fields">
          <label className="otat-field">
            <span>TAT status</span>
            <select
              className="otat-select"
              value={stateFilter}
              onChange={(e) => onStateChange(e.target.value)}
            >
              {TAT_STATE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="otat-field">
            <span>Priority</span>
            <select
              className="otat-select"
              value={priorityFilter}
              onChange={(e) => onPriorityChange(e.target.value)}
            >
              <option value="all">All priorities</option>
              {PRIORITY_ORDER.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <label className="otat-field">
            <span>Product model</span>
            <select
              className="otat-select"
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

          <label className="otat-field">
            <span>Sort by</span>
            <select
              className="otat-select"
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
            <button type="button" className="otat-clear-btn" onClick={onClearFilters}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
