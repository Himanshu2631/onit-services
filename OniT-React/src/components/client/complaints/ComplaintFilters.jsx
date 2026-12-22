import { Search, X } from 'lucide-react'

export default function ComplaintFilters({
  search,
  category,
  categories = [],
  sortBy,
  hasTimestamps = true,
  isFiltered,
  shownCount,
  totalCount,
  onSearchChange,
  onCategoryChange,
  onSortChange,
  onClear,
}) {
  return (
    <div className="cc-toolbar-wrap">
      <div className="cc-toolbar" role="search" aria-label="Filter complaints">
        <div className="cc-search-field">
          <Search size={16} className="cc-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="cc-search-input"
            aria-label="Search complaints"
            placeholder="Search by complaint ID, service or issue"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="cc-search-clear"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="cc-toolbar-right">
          <select
            className="cc-select"
            aria-label="Filter by complaint category"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="cc-select"
            aria-label="Sort complaints"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
          >
            <option value="unresolved">Unresolved first</option>
            {hasTimestamps && <option value="newest">Newest first</option>}
            {hasTimestamps && <option value="oldest">Oldest first</option>}
          </select>

          {isFiltered && (
            <button type="button" className="cc-clear-btn" onClick={onClear}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {isFiltered && (
        <p className="cc-filter-summary tabular-nums" role="status" aria-live="polite">
          Showing {shownCount} of {totalCount} {totalCount === 1 ? 'complaint' : 'complaints'}
        </p>
      )}
    </div>
  )
}
