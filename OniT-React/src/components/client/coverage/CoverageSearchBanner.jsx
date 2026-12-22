import { useEffect, useRef, useState } from 'react'
import { ArrowRight, MapPin, Wrench, X } from 'lucide-react'
import { getCoverageSuggestions } from '../../../utils/corporateCoverage'

export default function CoverageSearchBanner({
  query,
  serviceId,
  serviceCatalog = [],
  pincodeCoverage = [],
  activeSites = [],
  activeCustomers = [],
  selectedPin = '',
  validationError = '',
  onQueryChange,
  onServiceChange,
  onSubmitLookup,
  onSelectSuggestion,
  onSelectSavedLocation,
}) {
  const [openSuggest, setOpenSuggest] = useState(false)
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const wrapRef = useRef(null)

  const suggestions = getCoverageSuggestions(pincodeCoverage, query)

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
    <section className="ccv-banner" aria-labelledby="ccv-banner-heading">
      <svg
        className="ccv-banner-arcs"
        viewBox="0 0 360 220"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="320" cy="18" r="105" stroke="currentColor" strokeWidth="1" />
        <circle cx="320" cy="18" r="165" stroke="currentColor" strokeWidth="1" />
        <circle cx="320" cy="18" r="225" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="ccv-banner-head">
        <h2 id="ccv-banner-heading">Check service availability</h2>
        <p>Find available services and eligible professionals in your selected area.</p>
      </div>

      {/* Horizontal White Search Bar */}
      <form
        className="ccv-search-bar"
        ref={wrapRef}
        onSubmit={(e) => {
          e.preventDefault()
          setOpenSuggest(false)
          onSubmitLookup()
        }}
        noValidate
      >
        <div className="ccv-search-loc">
          <MapPin size={18} className="ccv-search-icon" aria-hidden="true" />
          <input
            type="text"
            className="ccv-search-input"
            role="combobox"
            aria-expanded={openSuggest && suggestions.length > 0}
            aria-autocomplete="list"
            aria-label="Enter PIN code or area"
            placeholder="Enter PIN code or area"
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
              className="ccv-search-clear"
              aria-label="Clear location search"
              onClick={() => {
                onQueryChange('')
                setOpenSuggest(false)
              }}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}

          {openSuggest && suggestions.length > 0 && (
            <ul className="ccv-suggestions" role="listbox" aria-label="Coverage area suggestions">
              {suggestions.map((entry, idx) => (
                <li key={entry.pincode} role="option" aria-selected={idx === highlightIdx}>
                  <button
                    type="button"
                    className={'ccv-sugg-btn' + (idx === highlightIdx ? ' is-highlighted' : '')}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      onSelectSuggestion(entry)
                      setOpenSuggest(false)
                      setHighlightIdx(-1)
                    }}
                  >
                    <span className="ccv-sugg-main">
                      <strong className="tabular-nums">{entry.pincode}</strong>
                      <span>{entry.areaName}</span>
                    </span>
                    <span className={'ccv-sugg-status' + (entry.active ? ' is-active' : ' is-pending')}>
                      {entry.active ? 'Active' : 'Pending'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ccv-search-divider" aria-hidden="true" />

        <div className="ccv-search-svc">
          <Wrench size={17} className="ccv-search-icon" aria-hidden="true" />
          <select
            className="ccv-search-select"
            aria-label="Select service category"
            value={serviceId}
            onChange={(e) => onServiceChange(e.target.value)}
          >
            <option value="all">All services</option>
            {serviceCatalog.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {svc.name}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="ccv-search-btn">
          <span>Check availability</span>
          <ArrowRight size={15} className="ccv-cta-arrow" aria-hidden="true" />
        </button>
      </form>

      {validationError && (
        <p className="ccv-banner-error" role="alert">
          {validationError}
        </p>
      )}

      {/* Saved Business Site & Customer Quick Chips */}
      {(activeSites.length > 0 || activeCustomers.length > 0) && (
        <div className="ccv-saved-row">
          <span className="ccv-saved-label">Your locations:</span>
          <div className="ccv-chip-list">
            {activeSites.map((site) => {
              const isSelected = selectedPin === site.pincode
              return (
                <button
                  key={site.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={'ccv-loc-chip' + (isSelected ? ' is-selected' : '')}
                  onClick={() => onSelectSavedLocation({ type: 'site', record: site })}
                >
                  <span>{site.name}</span>
                </button>
              )
            })}
            {activeCustomers.slice(0, 3).map((cust) => {
              const isSelected = selectedPin === cust.pincode
              return (
                <button
                  key={cust.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={'ccv-loc-chip is-cust' + (isSelected ? ' is-selected' : '')}
                  onClick={() => onSelectSavedLocation({ type: 'customer', record: cust })}
                >
                  <span>{cust.name} · {cust.pincode}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
