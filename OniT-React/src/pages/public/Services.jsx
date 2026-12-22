import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AirVent,
  ArrowRight,
  Info,
  LayoutGrid,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Wrench,
  X,
} from 'lucide-react'
import { getServiceById, serviceCatalog } from '../../data/catalog'
import {
  SERVICE_FILTERS,
  getEligibleProviders,
  getSearchSuggestions,
  getServiceFilterMatches,
  getStartingPrice,
} from '../../utils/servicesPage'
import {
  buildBookingHandoffPayload,
  revalidatePreferredProvider,
} from '../../utils/serviceDetails'
import { useApp } from '../../context/AppContext'
import ProfessionalsDrawer from '../../components/common/ProfessionalsDrawer'
import { ServiceCategoryIcon } from '../../components/services/ServiceSelectionDrawer'
import ServiceCategoryModal from '../../components/services/ServiceCategoryModal'
import ServiceThumbnail from '../../components/common/ServiceThumbnail'

const FILTER_ICONS = {
  LayoutGrid,
  Wrench,
  AirVent,
  ShieldCheck,
  Truck,
}

export default function ServicesPage() {
  const { open, state, area, setArea, clearArea } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialCategory = searchParams.get('category') || ''

  const [query, setQuery] = useState('')
  const [activeGroup, setActiveGroup] = useState('all')
  const [pinQuery, setPinQuery] = useState(
    Number.isInteger(area) ? state.pincodeCoverage[area]?.pincode || '' : '',
  )
  const [pinError, setPinError] = useState('')

  const [suggestOpen, setSuggestOpen] = useState(false)
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const searchWrapRef = useRef(null)

  const [activeCategoryId, setActiveCategoryId] = useState(
    initialCategory && getServiceById(initialCategory) ? initialCategory : '',
  )
  const [preferredProvider, setPreferredProvider] = useState(null)

  const [prosDrawerOpen, setProsDrawerOpen] = useState(false)
  const [prosDrawerServiceId, setProsDrawerServiceId] = useState('')

  // Keep deep-linked /services?category=<id> synchronized
  useEffect(() => {
    if (initialCategory && getServiceById(initialCategory)) {
      setActiveCategoryId(initialCategory)
    }
  }, [initialCategory])

  // Synchronize PIN input cleanly with global location context
  useEffect(() => {
    const synced = Number.isInteger(area) ? state.pincodeCoverage[area]?.pincode || '' : ''
    setPinQuery(synced)
    setPinError('')
  }, [area, state.pincodeCoverage])

  // Close search suggestions on outside interaction
  useEffect(() => {
    const onDocClick = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSuggestOpen(false)
        setHighlightIdx(-1)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const cleanPin = pinQuery.replace(/\D/g, '').slice(0, 6)
  const pinMatch = useMemo(() => {
    if (cleanPin.length !== 6) return null
    return state.pincodeCoverage.find((entry) => entry.pincode === cleanPin) || null
  }, [cleanPin, state.pincodeCoverage])

  // Global unique eligible professionals for the selected active PIN
  const availablePros = useMemo(
    () =>
      getEligibleProviders({
        providers: state.serviceProviders,
        jobs: state.jobs,
        pincode: cleanPin,
        pinCoverage: state.pincodeCoverage,
      }),
    [state.serviceProviders, state.jobs, cleanPin, state.pincodeCoverage],
  )

  const filteredServices = useMemo(
    () => getServiceFilterMatches(serviceCatalog, { group: activeGroup, query }),
    [activeGroup, query],
  )

  const suggestions = useMemo(
    () => getSearchSuggestions(serviceCatalog, query, 5),
    [query],
  )

  const hasActiveFilters = activeGroup !== 'all' || query.trim().length > 0
  const activeCategory = activeCategoryId ? getServiceById(activeCategoryId) : null

  function handlePinChange(raw) {
    const next = raw.replace(/\D/g, '').slice(0, 6)
    setPinQuery(next)
    if (next === '') {
      setPinError('')
      if (Number.isInteger(area)) clearArea()
      return
    }
    if (next.length > 0 && next.length < 6) {
      setPinError('Enter a 6-digit PIN code.')
    } else {
      setPinError('')
    }
    if (next.length === 6) {
      const matched = state.pincodeCoverage.find((p) => p.pincode === next && p.active)
      if (matched && Number.isInteger(matched.areaIndex) && matched.areaIndex !== area) {
        setArea(matched.areaIndex)
      }
    }
  }

  function openCategoryModal(serviceId) {
    if (!getServiceById(serviceId)) return
    setActiveCategoryId(serviceId)
    setSearchParams({ category: serviceId }, { replace: true })
  }

  function closeCategoryModal() {
    setActiveCategoryId('')
    if (searchParams.get('category') || searchParams.get('task')) {
      setSearchParams({}, { replace: true })
    }
  }

  // Launch existing booking wizard directly at Schedule with exact task & context populated
  function launchBookingForTask(service, taskIdx, overrideQuery) {
    const targetPin =
      cleanPin.length === 6
        ? cleanPin
        : Number.isInteger(area)
          ? state.pincodeCoverage[area]?.pincode || ''
          : ''
    const targetLocation = pinMatch?.areaIndex ?? area

    let useProviderId = ''
    if (preferredProvider) {
      const check = revalidatePreferredProvider({
        provider: preferredProvider,
        serviceId: service.id,
        pincode: targetPin,
        pinCoverage: state.pincodeCoverage,
        providers: state.serviceProviders,
        jobs: state.jobs,
      })
      if (check.valid) useProviderId = preferredProvider.id
    }

    const payload = buildBookingHandoffPayload({
      service,
      taskIndex: taskIdx,
      pin: targetPin,
      areaIndex: targetLocation,
      preferredProviderId: useProviderId,
      autoAssign: !useProviderId,
      query: overrideQuery ?? query,
    })

    // Close category modal before opening booking wizard so modals never stack
    closeCategoryModal()
    open('booking', payload)
  }

  // Direct task autocomplete bypasses the category modal completely
  function handleSelectSuggestion(item) {
    const svc = getServiceById(item.serviceId)
    setSuggestOpen(false)
    setHighlightIdx(-1)
    if (!svc) return
    setQuery(item.label)
    launchBookingForTask(svc, item.taskIndex, item.label)
  }

  function handleSearchSubmit(e) {
    e.preventDefault()
    if (highlightIdx >= 0 && suggestions[highlightIdx]) {
      handleSelectSuggestion(suggestions[highlightIdx])
      return
    }
    setSuggestOpen(false)
    if (suggestions[0]) {
      handleSelectSuggestion(suggestions[0])
    }
  }

  function handleSearchKeyDown(e) {
    if (e.key === 'Escape') {
      if (suggestOpen) {
        e.preventDefault()
        setSuggestOpen(false)
        setHighlightIdx(-1)
      }
      return
    }
    if (!suggestOpen || suggestions.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightIdx((prev) => (prev + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1))
    } else if (e.key === 'Enter' && highlightIdx >= 0 && suggestions[highlightIdx]) {
      e.preventDefault()
      handleSelectSuggestion(suggestions[highlightIdx])
    }
  }

  function clearFilters() {
    setQuery('')
    setActiveGroup('all')
    setSuggestOpen(false)
    setHighlightIdx(-1)
  }

  function handleAskAssist() {
    window.dispatchEvent(
      new CustomEvent('onit:open-assist', {
        detail: { prompt: query.trim() },
      }),
    )
  }

  return (
    <section className="sv-page">
      {/* 1. Clean Page Header */}
      <header className="sv-header">
        <h1>What service do you need?</h1>
        <p>Find the right professional, compare service prices and book a visit in your area.</p>
      </header>

      {/* 2. Premium Smart Search (PIN | Query | Search) */}
      <div className="sv-search-shell" ref={searchWrapRef}>
        <form className="sv-search-bar" onSubmit={handleSearchSubmit} role="search">
          <label className="sv-pin-seg">
            <MapPin size={16} className="text-brand shrink-0" aria-hidden="true" />
            <span className="sr-only">Enter 6-digit PIN code</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pinQuery}
              placeholder="Enter PIN code"
              aria-invalid={Boolean(pinError)}
              onChange={(e) => handlePinChange(e.target.value)}
            />
            {pinQuery && (
              <button
                type="button"
                className="sv-clear-btn"
                aria-label="Clear PIN code"
                onClick={() => handlePinChange('')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </label>

          <span className="sv-search-sep" aria-hidden="true" />

          <label className="sv-query-seg">
            <Search size={17} className="text-muted shrink-0" aria-hidden="true" />
            <span className="sr-only">Search for a service or describe your problem</span>
            <input
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={suggestOpen && suggestions.length > 0}
              aria-controls="sv-suggest-listbox"
              aria-activedescendant={
                suggestOpen && highlightIdx >= 0 && suggestions[highlightIdx]
                  ? `sv-opt-${highlightIdx}`
                  : undefined
              }
              value={query}
              placeholder="Search for a service or describe your problem"
              autoComplete="off"
              onFocus={() => setSuggestOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value)
                setSuggestOpen(true)
                setHighlightIdx(-1)
              }}
              onKeyDown={handleSearchKeyDown}
            />
            {query && (
              <button
                type="button"
                className="sv-clear-btn"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('')
                  setSuggestOpen(false)
                  setHighlightIdx(-1)
                }}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </label>

          <button type="submit" className="btn sv-search-submit">
            Search
          </button>
        </form>

        {suggestOpen && suggestions.length > 0 && (
          <ul
            id="sv-suggest-listbox"
            className="sv-suggestions"
            role="listbox"
            aria-label="Task suggestions"
          >
            {suggestions.map((s, idx) => (
              <li
                key={s.key}
                id={`sv-opt-${idx}`}
                role="option"
                aria-selected={idx === highlightIdx}
              >
                <button
                  type="button"
                  className={'sv-suggest-item' + (idx === highlightIdx ? ' is-active' : '')}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelectSuggestion(s)}
                >
                  <span className="sv-suggest-icon" aria-hidden="true">
                    {s.kind === 'smart' ? (
                      <Sparkles size={14} />
                    ) : (
                      <ServiceCategoryIcon serviceId={s.serviceId} size={15} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 text-left">
                    <strong className="block text-sm text-ink truncate">{s.label}</strong>
                    <small className="block text-xs text-muted truncate">{s.subtitle}</small>
                  </span>
                  {s.price !== null && (
                    <span className="sv-suggest-price tabular-nums">₹{s.price}</span>
                  )}
                  <ArrowRight size={14} className="text-muted shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 3. Category Filter Pills + Dynamic Result Count */}
      <div className="sv-filter-header">
        <div className="sv-filters-row" role="tablist" aria-label="Filter services by category">
          {SERVICE_FILTERS.map((f) => {
            const active = activeGroup === f.id
            const Icon = FILTER_ICONS[f.icon] || LayoutGrid
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={'sv-filter-pill' + (active ? ' is-active' : '')}
                onClick={() => setActiveGroup(f.id)}
              >
                <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
                <span>{f.label}</span>
              </button>
            )
          })}
        </div>

        <div className="sv-results-meta">
          <span className="sv-results-count tabular-nums" aria-live="polite">
            Showing {filteredServices.length} service{filteredServices.length === 1 ? '' : 's'}
          </span>
          {hasActiveFilters && (
            <button type="button" className="sv-clear-filters" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* 4. Preserved Global Location & Availability Strip */}
      <div className="sv-meta-bar">
        <div className="sv-avail" aria-live="polite">
          {pinError ? (
            <span className="text-sm font-semibold text-error-fg">{pinError}</span>
          ) : cleanPin.length === 6 ? (
            pinMatch ? (
              pinMatch.active ? (
                <>
                  <MapPin size={16} className="text-brand shrink-0" aria-hidden="true" />
                  <span className="text-sm text-ink">
                    <strong className="tabular-nums">{availablePros.length}</strong>{' '}
                    professional{availablePros.length === 1 ? '' : 's'} available in{' '}
                    <strong>
                      {pinMatch.areaName} ({pinMatch.pincode})
                    </strong>
                  </span>
                </>
              ) : (
                <span className="text-sm text-muted">
                  {pinMatch.areaName} ({pinMatch.pincode}) is planned — service is not active yet.
                </span>
              )
            ) : (
              <span className="text-sm font-semibold text-error-fg">
                PIN {cleanPin} is not supported yet. Try 201014 (Indirapuram), 201309 (Noida Sector
                62) or 201010 (Vaishali).
              </span>
            )
          ) : (
            <span className="text-sm text-muted">
              Enter a 6-digit PIN code to view availability in your area.
            </span>
          )}
        </div>

        {pinMatch?.active && (
          <button
            type="button"
            className="sv-view-pros"
            onClick={() => {
              setProsDrawerServiceId('')
              setProsDrawerOpen(true)
            }}
          >
            <Users size={15} aria-hidden="true" />
            <span>View professionals</span>
          </button>
        )}
      </div>

      <p className="sv-disclosure" role="note">
        <Info size={13} className="text-brand shrink-0" aria-hidden="true" />
        <span>Prices, professionals and availability shown are sample prototype data.</span>
      </p>

      {/* 5. Simplified Balanced 3×3 Category Cards */}
      {filteredServices.length === 0 ? (
        <div className="sv-empty">
          <h2>No matching services found</h2>
          <p>
            Try another keyword, clear your category filter, or ask OniT Assist with your
            description.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-2">
            <button
              type="button"
              className="outline-btn py-2 px-4 min-h-[44px] text-sm"
              onClick={clearFilters}
            >
              Clear filters
            </button>
            <button
              type="button"
              className="btn py-2 px-4 min-h-[44px] text-sm"
              onClick={handleAskAssist}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Ask OniT Assist</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="sv-cat-grid">
          {filteredServices.map((svc) => {
            const minPrice = getStartingPrice(svc)
            return (
              <button
                key={svc.id}
                type="button"
                className="sv-cat-card"
                onClick={() => openCategoryModal(svc.id)}
              >
                <span className="sv-cat-thumb" aria-hidden="true">
                  <ServiceThumbnail
                    serviceId={svc.id}
                    size={64}
                    className="sv-cat-thumb-img"
                    fallbackClassName="sv-cat-thumb-fallback"
                  />
                </span>
                <span className="sv-cat-body">
                  <strong className="sv-cat-name">{svc.name}</strong>
                  <span className="sv-cat-desc">{svc.shortDescription || svc.summary}</span>
                  <span className="sv-cat-price tabular-nums">From ₹{minPrice}</span>
                </span>
                <ArrowRight size={17} className="sv-cat-arrow" aria-hidden="true" />
              </button>
            )
          })}
        </div>
      )}

      {/* 6. Compact OniT Assist Section */}
      <div className="sv-assist-band">
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="sv-assist-icon" aria-hidden="true">
            <Sparkles size={19} />
          </span>
          <div className="min-w-0">
            <h2>Not sure which service you need?</h2>
            <p>
              Describe your problem in English or Hinglish and OniT Assist will help you find the
              right service.
            </p>
          </div>
        </div>
        <button type="button" className="btn sv-assist-btn" onClick={handleAskAssist}>
          <span>Ask OniT Assist</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>

      {/* Reusable Task Selection Modal */}
      <ServiceCategoryModal
        service={activeCategory}
        pincode={cleanPin}
        pinCoverage={state.pincodeCoverage}
        providers={state.serviceProviders}
        jobs={state.jobs}
        onSelectTask={(svc, _task, taskIdx) => launchBookingForTask(svc, taskIdx)}
        onClose={closeCategoryModal}
      />

      {/* Preserved Global Professionals Discovery Drawer */}
      <ProfessionalsDrawer
        open={prosDrawerOpen}
        onClose={() => setProsDrawerOpen(false)}
        pincode={cleanPin}
        initialServiceId={prosDrawerServiceId}
        onSelectProvider={(pro) => setPreferredProvider(pro)}
      />
    </section>
  )
}
