import { useState } from 'react'
import { Calendar, ChevronDown, ChevronUp, Layers, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import { VALID_OEM_SERVICE_TYPES } from '../../../utils/oemReports'

const RANGE_OPTIONS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'custom', label: 'Custom range' },
]

const WARRANTY_OPTIONS = [
  { value: 'all', label: 'All warranty statuses' },
  { value: 'in_warranty', label: 'In warranty' },
  { value: 'out_of_warranty', label: 'Out of warranty' },
  { value: 'pending_verification', label: 'Pending check' },
]

export default function MISReportFilters({
  rangeMode,
  customStart,
  customEnd,
  dateError,
  categories = [],
  selectedCategory,
  onSelectCategory,
  models = [],
  modelFilter,
  typeFilter,
  warrantyFilter,
  activeFilterChips = [],
  onRangeModeChange,
  onCustomStartChange,
  onCustomEndChange,
  onModelChange,
  onTypeChange,
  onWarrantyChange,
  onClearAll,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const categoryLabel =
    selectedCategory === 'all'
      ? 'All categories'
      : getServiceById(selectedCategory)?.name || selectedCategory

  const hasChips = activeFilterChips.length > 0

  return (
    <section className="mis-filter-wrap no-print" aria-label="Report filters">
      {/* Mobile expand/collapse trigger */}
      <button
        type="button"
        className="mis-mobile-filter-toggle"
        aria-expanded={mobileOpen}
        aria-controls="mis-filter-panel"
        onClick={() => setMobileOpen((v) => !v)}
      >
        <span className="mis-mobile-toggle-left">
          <SlidersHorizontal size={15} aria-hidden="true" />
          <span>Filters</span>
          {hasChips && <span className="mis-filter-count tabular-nums">{activeFilterChips.length}</span>}
        </span>
        {mobileOpen ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
      </button>

      <div id="mis-filter-panel" className={'mis-filters' + (mobileOpen ? ' is-open' : '')}>
        {/* Date range */}
        <div className="mis-filter-group">
          <label className="mis-filter-label" htmlFor="mis-date-range">
            <Calendar size={12} aria-hidden="true" />
            Date range
          </label>
          <select
            id="mis-date-range"
            className="mis-select"
            value={rangeMode}
            onChange={(e) => onRangeModeChange(e.target.value)}
          >
            {RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Custom dates */}
        {rangeMode === 'custom' && (
          <div className="mis-custom-dates">
            <div className="mis-filter-group">
              <label className="mis-filter-label" htmlFor="mis-date-start">
                From
              </label>
              <input
                id="mis-date-start"
                type="date"
                className={'mis-date-input' + (dateError ? ' is-invalid' : '')}
                value={customStart}
                max={customEnd || undefined}
                onChange={(e) => onCustomStartChange(e.target.value)}
              />
            </div>
            <div className="mis-filter-group">
              <label className="mis-filter-label" htmlFor="mis-date-end">
                To
              </label>
              <input
                id="mis-date-end"
                type="date"
                className={'mis-date-input' + (dateError ? ' is-invalid' : '')}
                value={customEnd}
                min={customStart || undefined}
                onChange={(e) => onCustomEndChange(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Category scope: synced with navbar selector on desktop (no duplicate dropdown) */}
        <div className="mis-filter-group mis-cat-desktop-chip">
          <span className="mis-filter-label">
            <Layers size={12} aria-hidden="true" />
            Product category
          </span>
          <div className="mis-scope-chip" title="Synced with the category selector in the top bar">
            <span>{categoryLabel}</span>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                className="mis-chip-clear"
                aria-label="Clear category filter"
                onClick={() => onSelectCategory('all')}
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile-only category selector (navbar selector is hidden below 640px) */}
        <div className="mis-filter-group mis-cat-mobile-select">
          <label className="mis-filter-label" htmlFor="mis-mobile-category">
            Product category
          </label>
          <select
            id="mis-mobile-category"
            className="mis-select"
            value={selectedCategory}
            onChange={(e) => onSelectCategory(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((cid) => (
              <option key={cid} value={cid}>
                {getServiceById(cid)?.name || cid}
              </option>
            ))}
          </select>
        </div>

        {/* Dependent Product Model selector */}
        <div className="mis-filter-group">
          <label className="mis-filter-label" htmlFor="mis-model-filter">
            Product model
          </label>
          <select
            id="mis-model-filter"
            className={'mis-select' + (modelFilter !== 'all' ? ' is-selected' : '')}
            value={modelFilter}
            onChange={(e) => onModelChange(e.target.value)}
          >
            <option value="all">
              {selectedCategory === 'all' ? 'All models' : `All ${categoryLabel} models`}
            </option>
            {models.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku ? `${p.sku} — ${p.name}` : p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Service type */}
        <div className="mis-filter-group">
          <label className="mis-filter-label" htmlFor="mis-type-filter">
            Service type
          </label>
          <select
            id="mis-type-filter"
            className={'mis-select' + (typeFilter !== 'all' ? ' is-selected' : '')}
            value={typeFilter}
            onChange={(e) => onTypeChange(e.target.value)}
          >
            <option value="all">All service types</option>
            {VALID_OEM_SERVICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Warranty status */}
        <div className="mis-filter-group">
          <label className="mis-filter-label" htmlFor="mis-wty-filter">
            Warranty status
          </label>
          <select
            id="mis-wty-filter"
            className={'mis-select' + (warrantyFilter !== 'all' ? ' is-selected' : '')}
            value={warrantyFilter}
            onChange={(e) => onWarrantyChange(e.target.value)}
          >
            {WARRANTY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {hasChips && (
          <button type="button" className="mis-clear-btn" onClick={onClearAll}>
            <RotateCcw size={13} aria-hidden="true" />
            <span>Clear filters</span>
          </button>
        )}
      </div>

      {dateError && (
        <p className="mis-filter-error" role="alert">
          {dateError}
        </p>
      )}

      {hasChips && (
        <div className="mis-active-chips" aria-label="Active filters">
          <span className="mis-active-label">Active:</span>
          {activeFilterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              className="mis-active-chip"
              onClick={chip.onClear}
              aria-label={`Remove filter ${chip.label}`}
            >
              <span>{chip.label}</span>
              <X size={12} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
