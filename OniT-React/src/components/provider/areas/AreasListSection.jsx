import { ArrowUpRight, Clock, MapPin, Search, X } from 'lucide-react'

export default function AreasListSection({
  search,
  tab,
  summary,
  filteredAreas = [],
  selectedPin = '',
  searchInputRef,
  onSearchChange,
  onTabChange,
  onViewOnMap,
  onAddArea,
  onPromptRemove,
}) {
  const tabs = [
    { key: 'all', label: 'All areas', count: summary.totalCount },
    { key: 'mine', label: 'My areas', count: summary.selectedCount },
    { key: 'available', label: 'Available', count: summary.availableCount },
    { key: 'planned', label: 'Coming soon', count: summary.plannedCount },
  ]

  return (
    <section className="par-card par-dir-card" aria-labelledby="par-list-heading">
      {/* 1. Directory Header */}
      <div className="par-dir-top">
        <div className="par-dir-heading-group">
          <h2 id="par-list-heading">Manage service areas</h2>
          <p>Choose where you want to receive job requests.</p>
        </div>

        <div className="par-search-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            className="par-search-input"
            placeholder="Search by area, city or PIN code"
            aria-label="Search by area, city or PIN code"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="par-search-clear"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Pills */}
      <div className="par-tabs" role="tablist" aria-label="Filter service areas">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={'par-tab' + (tab === t.key ? ' is-active' : '')}
            onClick={() => onTabChange(t.key)}
          >
            <span>{t.label}</span>
            <b className="tabular-nums">{t.count}</b>
          </button>
        ))}
      </div>

      {/* 2. Smart Empty States or Interactive Card Grid */}
      {filteredAreas.length === 0 ? (
        <div className="par-empty is-compact" role="status">
          <MapPin size={20} aria-hidden="true" />
          <h3>
            {tab === 'available' && !search.trim() && summary.allActiveCovered
              ? "You're covering all currently available areas."
              : 'No matching service areas found.'}
          </h3>
          {search && (
            <button
              type="button"
              className="par-btn-outline"
              onClick={() => onSearchChange('')}
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <ul className="par-card-grid" aria-label="Service areas directory">
          {filteredAreas.map((area) => {
            const focused = selectedPin === area.pincode
            const isSelected = area.isSelected
            const isAvailable = area.status === 'available'
            const isPlanned = area.status === 'planned'

            return (
              <li
                key={area.pincode}
                className={
                  'par-area-card' +
                  (isSelected ? ' is-selected' : isAvailable ? ' is-available' : ' is-planned') +
                  (focused ? ' is-focused' : '')
                }
              >
                <div className="par-ac-head">
                  <div className="par-ac-id">
                    <span
                      className={
                        'par-row-icon' +
                        (isSelected ? ' is-selected' : isAvailable ? ' is-available' : ' is-planned')
                      }
                      aria-hidden="true"
                    >
                      <MapPin size={18} strokeWidth={2} />
                    </span>

                    <div className="par-ac-copy">
                      <h3>{area.areaName}</h3>
                      <p className="tabular-nums">
                        {area.city} · {area.pincode}
                      </p>
                    </div>
                  </div>

                  {isPlanned ? (
                    <span className="par-coming-badge">
                      <Clock size={12} strokeWidth={2.4} aria-hidden="true" />
                      <span>Coming soon</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isSelected}
                      aria-label={
                        isSelected
                          ? `Disable ${area.areaName} (${area.pincode})`
                          : `Enable ${area.areaName} (${area.pincode})`
                      }
                      className={'par-switch' + (isSelected ? ' is-on' : '')}
                      onClick={() => (isSelected ? onPromptRemove(area) : onAddArea(area))}
                    >
                      <span className="par-switch-thumb" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="par-ac-foot">
                  {isSelected ? (
                    <span className="par-ac-status is-active">
                      <i className="par-status-dot" aria-hidden="true" />
                      <span>Active</span>
                    </span>
                  ) : isAvailable ? (
                    <span className="par-ac-status is-available">Available to add</span>
                  ) : (
                    <span className="par-ac-status is-planned">
                      <Clock size={13} aria-hidden="true" />
                      <span>Not yet active</span>
                    </span>
                  )}

                  <button
                    type="button"
                    className="par-map-link"
                    onClick={() => onViewOnMap(area.pincode)}
                  >
                    <span>View on map</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
