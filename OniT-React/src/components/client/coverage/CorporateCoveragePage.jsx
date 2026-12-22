import { useEffect, useMemo, useRef, useState } from 'react'
import { Info, List, Map as MapIcon, MapPin, Search, X } from 'lucide-react'
import { serviceCatalog } from '../../../data/catalog'
import { usePlatform } from '../../../context/AppContext'
import {
  enrichCoverageLocations,
  filterCoverageLocations,
} from '../../../utils/corporateCoverage'
import CoverageMap from './CoverageMap'
import CoverageDirectory from './CoverageDirectory'
import ServiceAvailabilityDrawer from './ServiceAvailabilityDrawer'
import './corporateCoverage.css'

export default function CorporateCoveragePage({
  sites = [],
  selectedSiteId = 'all',
  onRequestService,
}) {
  const { state } = usePlatform()
  const searchWrapRef = useRef(null)
  const mapSectionRef = useRef(null)

  const activeSites = useMemo(() => sites.filter((s) => !s.archived), [sites])

  const allLocations = useMemo(
    () =>
      enrichCoverageLocations({
        pincodeCoverage: state.pincodeCoverage,
        providers: state.serviceProviders,
        serviceCatalog,
      }),
    [state.pincodeCoverage, state.serviceProviders],
  )

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [serviceId, setServiceId] = useState('all')
  const [suggestionsOpen, setSuggestionsOpen] = useState(false)
  const [selectedPin, setSelectedPin] = useState('')
  const [drawerPin, setDrawerPin] = useState('')
  const [dirExpanded, setDirExpanded] = useState(false)
  const [mobileView, setMobileView] = useState('map')

  // Sync only when user explicitly chooses a specific corporate site (never auto-select under All Sites)
  useEffect(() => {
    if (selectedSiteId && selectedSiteId !== 'all') {
      const site = activeSites.find((s) => s.id === selectedSiteId)
      if (site?.pincode && allLocations.some((l) => l.pincode === site.pincode)) {
        setSelectedPin(site.pincode)
      }
    } else {
      setSelectedPin('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSiteId])

  useEffect(() => {
    const onDown = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSuggestionsOpen(false)
      }
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [])

  const filteredLocations = useMemo(
    () =>
      filterCoverageLocations({
        locations: allLocations,
        statusFilter,
        serviceId,
        query,
      }),
    [allLocations, statusFilter, serviceId, query],
  )

  const searchSuggestions = useMemo(() => {
    const q = query.trim()
    if (!q) return allLocations
    return filterCoverageLocations({
      locations: allLocations,
      statusFilter: 'all',
      serviceId: 'all',
      query: q,
    })
  }, [allLocations, query])

  const selectedLocation = useMemo(
    () => filteredLocations.find((l) => l.pincode === selectedPin) || null,
    [filteredLocations, selectedPin],
  )

  const drawerLocation = useMemo(
    () => allLocations.find((l) => l.pincode === drawerPin) || null,
    [allLocations, drawerPin],
  )

  const matchingSitesForSelected = useMemo(
    () => (selectedPin ? activeSites.filter((s) => s.pincode === selectedPin) : []),
    [activeSites, selectedPin],
  )

  const matchingSitesForDrawer = useMemo(
    () => (drawerPin ? activeSites.filter((s) => s.pincode === drawerPin) : []),
    [activeSites, drawerPin],
  )

  function focusLocation(loc, { scroll = false } = {}) {
    if (!loc) return
    setSelectedPin(loc.pincode)
    setSuggestionsOpen(false)
    setMobileView('map')
    if (scroll && mapSectionRef.current) {
      mapSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }

  function handleSelectSuggestion(loc) {
    setQuery(`${loc.areaName}, ${loc.pincode}`)
    if (statusFilter === 'active' && !loc.active) setStatusFilter('all')
    if (statusFilter === 'pending' && loc.active) setStatusFilter('all')
    if (serviceId !== 'all' && (!loc.active || !loc.serviceIds?.includes(serviceId))) {
      setServiceId('all')
    }
    focusLocation(loc)
  }

  function handleClearSearch() {
    setQuery('')
    setSuggestionsOpen(false)
  }

  function handleExploreAvailable() {
    setStatusFilter('active')
    setSelectedPin('')
  }

  return (
    <div className="corp-cov">
      {/* 1. Page Header */}
      <header className="ccv-page-head">
        <div>
          <h1 className="ccv-page-title">Service Coverage</h1>
          <p className="ccv-page-subtitle">
            Explore service availability across your business locations.
          </p>
        </div>
      </header>

      {/* 2. Compact Search & Filter Toolbar */}
      <div className="ccv-toolbar">
        <div className="ccv-search-wrap" ref={searchWrapRef}>
          <Search size={16} className="ccv-search-icon" aria-hidden="true" />
          <input
            type="text"
            className="ccv-search-input"
            placeholder="Search by PIN code, locality or city"
            aria-label="Search by PIN code, locality or city"
            value={query}
            onFocus={() => setSuggestionsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value)
              setSuggestionsOpen(true)
            }}
          />
          {query && (
            <button
              type="button"
              className="ccv-search-clear"
              aria-label="Clear search"
              onClick={handleClearSearch}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}

          {suggestionsOpen && (
            <div className="ccv-suggestions" role="listbox" aria-label="Location suggestions">
              {searchSuggestions.length === 0 ? (
                <div className="ccv-suggestion-empty">No matching coverage area found.</div>
              ) : (
                searchSuggestions.map((loc) => (
                  <button
                    key={loc.pincode}
                    type="button"
                    role="option"
                    aria-selected={loc.pincode === selectedPin}
                    className="ccv-suggestion-item"
                    onClick={() => handleSelectSuggestion(loc)}
                  >
                    <span className="ccv-sugg-left">
                      <MapPin
                        size={14}
                        className={loc.active ? 'text-brand' : 'ccv-amber-icon'}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <strong className="block truncate">{loc.areaName}</strong>
                        <small className="block text-muted tabular-nums">
                          {loc.city} · {loc.pincode}
                        </small>
                      </span>
                    </span>
                    <span className={'ccv-badge' + (loc.active ? ' is-active' : ' is-pending')}>
                      {loc.active ? 'Active' : 'Coming soon'}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="ccv-toolbar-right">
          <div className="ccv-seg-tabs" role="tablist" aria-label="Filter by coverage status">
            {[
              { id: 'all', label: 'All areas' },
              { id: 'active', label: 'Active' },
              { id: 'pending', label: 'Coming soon' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === t.id}
                className={'ccv-seg-tab' + (statusFilter === t.id ? ' is-active' : '')}
                onClick={() => {
                  setStatusFilter(t.id)
                  setSelectedPin('')
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            className="ccv-select"
            aria-label="Filter by service category"
            value={serviceId}
            onChange={(e) => {
              setServiceId(e.target.value)
              setSelectedPin('')
            }}
          >
            <option value="all">All services</option>
            {serviceCatalog.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {svc.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile Map / List Switcher */}
      <div className="ccv-mobile-switcher" role="tablist" aria-label="Coverage display mode">
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'map'}
          className={'ccv-mob-switch-btn' + (mobileView === 'map' ? ' is-active' : '')}
          onClick={() => setMobileView('map')}
        >
          <MapIcon size={15} aria-hidden="true" />
          <span>Map view</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'list'}
          className={'ccv-mob-switch-btn' + (mobileView === 'list' ? ' is-active' : '')}
          onClick={() => setMobileView('list')}
        >
          <List size={15} aria-hidden="true" />
          <span>List view</span>
        </button>
      </div>

      {/* 3. Locally Rendered Interactive Delhi NCR Map */}
      <div
        ref={mapSectionRef}
        className={'ccv-map-region' + (mobileView === 'list' ? ' is-mobile-hidden' : '')}
      >
        <CoverageMap
          locations={filteredLocations}
          allLocations={allLocations}
          selectedLocation={selectedLocation}
          matchingSites={matchingSitesForSelected}
          onSelectLocation={(loc) => focusLocation(loc)}
          onClearSelection={() => setSelectedPin('')}
          onViewAllServices={(loc) => setDrawerPin(loc.pincode)}
          onCreateRequest={(payload) => onRequestService?.(payload)}
          onExploreAvailable={handleExploreAvailable}
        />
      </div>

      {/* 4. Compact Collapsible Coverage Directory */}
      <div className={mobileView === 'map' ? 'ccv-dir-desktop-wrap' : ''}>
        <CoverageDirectory
          locations={filteredLocations}
          selectedPin={selectedPin}
          expanded={mobileView === 'list' || dirExpanded}
          hideHeaderToggle={mobileView === 'list'}
          onToggleExpand={() => setDirExpanded((v) => !v)}
          onViewOnMap={(loc) => focusLocation(loc, { scroll: true })}
        />
      </div>

      {/* 5. Discreet Reference Notice */}
      <footer className="ccv-disclosure" role="note">
        <Info size={14} aria-hidden="true" />
        <span>
          Illustrative Delhi NCR coverage map showing locality-centre markers and local sample
          availability counts without personal contact details.
        </span>
      </footer>

      {/* 6. Right-Side View Services Drawer */}
      <ServiceAvailabilityDrawer
        location={drawerLocation}
        matchingSites={matchingSitesForDrawer}
        onClose={() => setDrawerPin('')}
        onRequestService={(payload) => onRequestService?.(payload)}
      />
    </div>
  )
}
