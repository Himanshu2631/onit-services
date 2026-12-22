import { useEffect, useRef, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { serviceCatalog } from '../../../data/catalog'
import { VALID_PRIORITIES } from '../../../utils/csv'
import RequestViewSwitcher from './RequestViewSwitcher'

const HISTORY_TABS = [
  { id: 'all', label: 'All requests' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
]

export default function RequestFilters({
  historyTab,
  search,
  statusFilter,
  serviceFilter,
  priorityFilter,
  dateRange,
  sortBy,
  viewMode,
  activeChips = [],
  shownCount,
  totalCount,
  isFiltered,
  onHistoryTabChange,
  onSearchChange,
  onStatusChange,
  onServiceChange,
  onPriorityChange,
  onDateRangeChange,
  onSortChange,
  onViewModeChange,
  onRemoveChip,
  onClearAll,
}) {
  const [moreOpen, setMoreOpen] = useState(false)
  const popRef = useRef(null)

  const extraActiveCount =
    (serviceFilter !== 'all' ? 1 : 0) +
    (priorityFilter !== 'all' ? 1 : 0) +
    (dateRange !== 'all' ? 1 : 0)

  useEffect(() => {
    if (!moreOpen) return undefined
    const onDocClick = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) {
        setMoreOpen(false)
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setMoreOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [moreOpen])

  return (
    <div className="crq-toolbar-section">
      {/* Row 1: Order & Ticket History Tabs + View Switcher */}
      <div className="crq-tabs-row">
        <div className="crq-history-tabs" role="tablist" aria-label="Request history filter">
          {HISTORY_TABS.map((t) => {
            const active = historyTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={'crq-hist-tab' + (active ? ' is-active' : '')}
                onClick={() => onHistoryTabChange(t.id)}
              >
                {t.label}
              </button>
            )
          })}
        </div>

        <RequestViewSwitcher viewMode={viewMode} onChange={onViewModeChange} />
      </div>

      {/* Row 2: Search + Status + More Filters + Sort */}
      <div className="crq-toolbar">
        <div className="crq-search-field">
          <Search size={16} className="crq-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="crq-search-input"
            aria-label="Search tickets, customers or sites"
            placeholder="Search tickets, customers or sites"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="crq-search-clear"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="crq-toolbar-controls">
          <select
            className={'crq-select' + (statusFilter !== 'all' ? ' is-active' : '')}
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="awaiting_assignment">Awaiting assignment</option>
            <option value="urgent_unassigned">Urgent unassigned</option>
            <option value="requested">Requested</option>
            <option value="under_review">Under review</option>
            <option value="assigned">Assigned</option>
            <option value="accepted">Accepted</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <div className="crq-more-wrap" ref={popRef}>
            <button
              type="button"
              className={'crq-more-btn' + (extraActiveCount > 0 ? ' is-active' : '')}
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>More filters</span>
              {extraActiveCount > 0 && (
                <b className="crq-more-count tabular-nums">{extraActiveCount}</b>
              )}
            </button>

            {moreOpen && (
              <div className="crq-more-popover" role="region" aria-label="Additional filters">
                <label className="crq-pop-field">
                  <span>Service category</span>
                  <select
                    className="crq-select"
                    value={serviceFilter}
                    onChange={(e) => onServiceChange(e.target.value)}
                  >
                    <option value="all">All services</option>
                    {serviceCatalog.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="crq-pop-field">
                  <span>Priority</span>
                  <select
                    className="crq-select"
                    value={priorityFilter}
                    onChange={(e) => onPriorityChange(e.target.value)}
                  >
                    <option value="all">All priorities</option>
                    {VALID_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="crq-pop-field">
                  <span>Created date</span>
                  <select
                    className="crq-select"
                    value={dateRange}
                    onChange={(e) => onDateRangeChange(e.target.value)}
                  >
                    <option value="all">Any time</option>
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                    <option value="90d">Last 90 days</option>
                  </select>
                </label>
              </div>
            )}
          </div>

          <select
            className="crq-select"
            aria-label="Sort requests"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="priority">Highest priority</option>
            <option value="schedule">Upcoming appointment</option>
          </select>

          {isFiltered && (
            <button type="button" className="crq-clear-btn" onClick={onClearAll}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Row 3: Active Removable Filter Chips + Dynamic Count */}
      <div className="crq-meta-row">
        <span className="crq-count-text tabular-nums" role="status" aria-live="polite">
          Showing {shownCount} of {totalCount} {totalCount === 1 ? 'request' : 'requests'}
        </span>

        {activeChips.length > 0 && (
          <div className="crq-chips">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                className="crq-chip"
                onClick={() => onRemoveChip(chip.key)}
                aria-label={`Remove ${chip.label} filter`}
              >
                <span>{chip.label}</span>
                <X size={12} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
