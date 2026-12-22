import { Check, MapPin, Plus, Search, X } from 'lucide-react'

export default function AreasListSection({
  search,
  tab,
  summary,
  filteredAreas = [],
  selectedPin = '',
  searchInputRef,
  onSearchChange,
  onTabChange,
  onFocusPin,
  onAddArea,
  onPromptRemove,
}) {
  const tabs = [
    { key: 'all', label: 'All areas', count: summary.totalCount },
    { key: 'mine', label: 'My areas', count: summary.selectedCount },
    { key: 'available', label: 'Available', count: summary.availableCount },
  ]

  return (
    <section className="par-card par-list-card" aria-labelledby="par-list-heading">
      <div className="par-list-head">
        <h2 id="par-list-heading">
          {tab === 'mine'
            ? 'My service areas'
            : tab === 'available'
              ? 'Available service areas'
              : 'Service locations'}
        </h2>
        <span className="par-list-meta tabular-nums">
          {summary.selectedCount} of {summary.activePlatformCount} active areas selected
        </span>
      </div>

      {/* Prominent Search */}
      <div className="par-search-wrap">
        <Search size={18} aria-hidden="true" />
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
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Filter Tabs */}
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

      {/* Structured Vertical Location List */}
      {filteredAreas.length === 0 ? (
        <div className="par-empty" role="status">
          <MapPin size={22} aria-hidden="true" />
          <h3>
            {tab === 'available' && !search.trim() && summary.allActiveCovered
              ? "You're covering all currently available areas."
              : "We couldn't find this area. Try another locality or PIN code."}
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
        <ul className="par-rows">
          {filteredAreas.map((area) => {
            const focused = selectedPin === area.pincode
            return (
              <li
                key={area.pincode}
                className={
                  'par-row' +
                  (area.isSelected ? ' is-selected' : '') +
                  (area.status === 'planned' ? ' is-planned' : '') +
                  (focused ? ' is-focused' : '')
                }
              >
                <button
                  type="button"
                  className="par-row-select"
                  onClick={() => onFocusPin(area.pincode)}
                  aria-label={`View ${area.areaName}, ${area.city}, PIN ${area.pincode} on coverage map`}
                >
                  <span
                    className={
                      'par-row-icon' +
                      (area.isSelected
                        ? ' is-selected'
                        : area.status === 'available'
                          ? ' is-available'
                          : ' is-planned')
                    }
                    aria-hidden="true"
                  >
                    <MapPin size={18} strokeWidth={2} />
                  </span>

                  <div className="par-row-copy">
                    <div className="par-row-title-line">
                      <strong>{area.areaName}</strong>
                      {area.isSelected && (
                        <span className="par-sel-badge">
                          <Check size={12} strokeWidth={2.6} aria-hidden="true" />
                          <span>Selected</span>
                        </span>
                      )}
                      {area.status === 'planned' && (
                        <span className="par-plan-badge">Coming soon</span>
                      )}
                    </div>
                    <small className="tabular-nums">
                      {area.city} · {area.pincode}
                    </small>
                  </div>
                </button>

                <div className="par-row-actions">
                  {area.isSelected ? (
                    <button
                      type="button"
                      className="par-btn-remove-mini"
                      onClick={() => onPromptRemove(area)}
                    >
                      Remove
                    </button>
                  ) : area.status === 'available' ? (
                    <button
                      type="button"
                      className="par-btn-add-mini"
                      onClick={() => onAddArea(area)}
                    >
                      <Plus size={14} aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  ) : (
                    <span className="par-unavailable-txt">Unavailable</span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
