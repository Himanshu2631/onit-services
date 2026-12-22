import { useEffect, useRef, useState } from 'react'
import { ArrowRight, MapPin, Package, RotateCcw, Wrench, X } from 'lucide-react'
import { getCoverageSuggestions } from '../../../utils/oemCoverage'

export default function OEMCoverageSearch({
  query,
  modelId,
  serviceType,
  models = [],
  serviceTypes = [],
  pincodeCoverage = [],
  selectedPin = '',
  validationError = '',
  onQueryChange,
  onModelChange,
  onServiceTypeChange,
  onSubmitLookup,
  onSelectSuggestion,
  onSelectChip,
  onReset,
  hasActiveFilters = false,
}) {
  const [openSuggest, setOpenSuggest] = useState(false)
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const wrapRef = useRef(null)

  const suggestions = getCoverageSuggestions(pincodeCoverage, query)
  const quickLocations = (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).filter(
    (e) => e?.active,
  )

  useEffect(() => {
    if (!openSuggest) return undefined
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpenSuggest(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [openSuggest])

  function handleKeyDown(e) {
    if (!openSuggest || suggestions.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault()
        onSubmitLookup()
      }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightIdx((i) => Math.min(suggestions.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIdx((i) => Math.max(0, i - 1))
    } else if (e.key === 'Escape') {
      setOpenSuggest(false)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (highlightIdx >= 0 && suggestions[highlightIdx]) {
        onSelectSuggestion(suggestions[highlightIdx])
        setOpenSuggest(false)
        setHighlightIdx(-1)
      } else {
        setOpenSuggest(false)
        onSubmitLookup()
      }
    }
  }

  return (
    <section className="ocv-banner" aria-labelledby="ocv-banner-heading">
      <svg
        className="ocv-banner-arcs"
        viewBox="0 0 360 220"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="320" cy="18" r="105" stroke="currentColor" strokeWidth="1" />
        <circle cx="320" cy="18" r="165" stroke="currentColor" strokeWidth="1" />
        <circle cx="320" cy="18" r="225" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="ocv-banner-head">
        <h2 id="ocv-banner-heading">Check product service coverage</h2>
        <p>Find eligible technicians and service support for your products by location.</p>
      </div>

      {/* Horizontal White Search Container */}
      <form
        className="ocv-search-bar"
        ref={wrapRef}
        onSubmit={(e) => {
          e.preventDefault()
          setOpenSuggest(false)
          onSubmitLookup()
        }}
        noValidate
      >
        {/* Field 1: Location */}
        <div className="ocv-search-field ocv-search-loc">
          <MapPin size={17} className="ocv-search-icon" aria-hidden="true" />
          <input
            type="text"
            className="ocv-search-input"
            role="combobox"
            aria-expanded={openSuggest && suggestions.length > 0}
            aria-autocomplete="list"
            aria-label="Enter PIN code or locality"
            placeholder="Enter PIN code or locality"
            value={query}
            onFocus={() => setOpenSuggest(true)}
            onKeyDown={handleKeyDown}
            onChange={(e) => {
              onQueryChange(e.target.value)
              setOpenSuggest(true)
              setHighlightIdx(-1)
            }}
          />
          {query && (
            <button
              type="button"
              className="ocv-search-clear"
              aria-label="Clear location search"
              onClick={() => {
                onQueryChange('')
                setOpenSuggest(true)
              }}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}

          {openSuggest && suggestions.length > 0 && (
            <ul className="ocv-suggest-list" role="listbox" aria-label="Coverage area suggestions">
              {suggestions.map((entry, idx) => (
                <li
                  key={entry.pincode}
                  role="option"
                  aria-selected={idx === highlightIdx}
                >
                  <button
                    type="button"
                    className={'ocv-suggest-btn' + (idx === highlightIdx ? ' is-highlighted' : '')}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      onSelectSuggestion(entry)
                      setOpenSuggest(false)
                      setHighlightIdx(-1)
                    }}
                  >
                    <span className="ocv-suggest-main">
                      <strong>{entry.areaName}</strong>
                      <small>{entry.city} · {entry.pincode}</small>
                    </span>
                    <span
                      className={'ocv-suggest-badge' + (entry.active ? ' is-active' : ' is-pending')}
                    >
                      {entry.active ? 'Active' : 'Pending'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <span className="ocv-search-divider" aria-hidden="true" />

        {/* Field 2: Product Model */}
        <div className="ocv-search-field ocv-search-sel">
          <Package size={16} className="ocv-search-icon" aria-hidden="true" />
          <select
            className="ocv-search-select"
            aria-label="Product model"
            value={modelId}
            onChange={(e) => onModelChange(e.target.value)}
          >
            <option value="all">All product models</option>
            {models.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku ? `${p.sku} — ${p.name}` : p.name}
              </option>
            ))}
          </select>
        </div>

        <span className="ocv-search-divider" aria-hidden="true" />

        {/* Field 3: Service Type */}
        <div className="ocv-search-field ocv-search-sel">
          <Wrench size={16} className="ocv-search-icon" aria-hidden="true" />
          <select
            className="ocv-search-select"
            aria-label="Service type"
            value={serviceType}
            onChange={(e) => onServiceTypeChange(e.target.value)}
          >
            <option value="all">All service types</option>
            {serviceTypes.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="ocv-check-btn">
          <span>Check coverage</span>
          <ArrowRight size={15} className="ocv-arrow" aria-hidden="true" />
        </button>
      </form>

      {validationError && (
        <p className="ocv-validation-err" role="alert">
          {validationError}
        </p>
      )}

      {/* Quick locations */}
      {quickLocations.length > 0 && (
        <div className="ocv-quick-row" aria-label="Quick locations">
          <span className="ocv-quick-label">Quick locations:</span>
          <div className="ocv-quick-chips">
            {quickLocations.map((entry) => {
              const selected = selectedPin === entry.pincode
              return (
                <button
                  key={entry.pincode}
                  type="button"
                  aria-pressed={selected}
                  className={'ocv-quick-chip' + (selected ? ' is-selected' : '')}
                  onClick={() => onSelectChip(entry)}
                >
                  <span>{entry.areaName}</span>
                </button>
              )
            })}
            {hasActiveFilters && onReset && (
              <button type="button" className="ocv-quick-reset" onClick={onReset}>
                <RotateCcw size={13} aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
