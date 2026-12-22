import { Search, X } from 'lucide-react'
import RequestViewSwitcher from './RequestViewSwitcher'

const HISTORY_TABS = [
  { id: 'all', label: 'All requests' },
  { id: 'active', label: 'Active' },
  { id: 'unassigned', label: 'Unassigned' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
]

export default function RequestFilters({
  historyTab,
  tabCounts = {},
  search,
  statusFilter = 'all',
  viewMode,
  shownCount,
  totalCount,
  onHistoryTabChange,
  onSearchChange,
  onClearStatusFilter,
  onViewModeChange,
}) {
  const statusChipLabel =
    statusFilter === 'awaiting_assignment'
      ? 'Unassigned'
      : statusFilter === 'urgent_unassigned'
        ? 'Urgent unassigned'
        : statusFilter === 'in_progress'
          ? 'In progress'
          : statusFilter === 'completed'
            ? 'Completed'
            : ''

  return (
    <div className="crq-toolbar-section">
      {/* Single horizontal row: Primary Tabs (left) + Search & View Switcher (right) */}
      <div className="crq-tabs-row crq-single-toolbar">
        <div className="crq-history-tabs" role="tablist" aria-label="Request history filter">
          {HISTORY_TABS.map((t) => {
            const active = historyTab === t.id && statusFilter === 'all'
            const count = tabCounts[t.id]
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={'crq-hist-tab' + (active ? ' is-active' : '')}
                onClick={() => onHistoryTabChange(t.id)}
              >
                <span>{t.label}</span>
                {typeof count === 'number' && (
                  <b className="crq-tab-count tabular-nums">{count}</b>
                )}
              </button>
            )
          })}
        </div>

        <div className="crq-single-right">
          <div className="crq-search-field crq-search-inline">
            <Search size={16} className="crq-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="crq-search-input crq-search-lg"
              aria-label="Search by ticket ID, service, customer or site"
              placeholder="Search by ticket ID, service, customer or site"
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
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          <RequestViewSwitcher viewMode={viewMode} onChange={onViewModeChange} />
        </div>
      </div>

      {/* Subtle count + optional active summary-card indicator */}
      <div className="crq-meta-row">
        <span className="crq-count-text tabular-nums" role="status" aria-live="polite">
          Showing {shownCount} of {totalCount} {totalCount === 1 ? 'request' : 'requests'}
        </span>

        {statusChipLabel && (
          <button
            type="button"
            className="crq-chip"
            onClick={onClearStatusFilter}
            aria-label={`Remove ${statusChipLabel} filter`}
          >
            <span>{statusChipLabel}</span>
            <X size={12} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}
