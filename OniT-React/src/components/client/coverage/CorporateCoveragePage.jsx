import { useEffect, useMemo, useRef, useState } from 'react'
import { Info } from 'lucide-react'
import { serviceCatalog } from '../../../data/catalog'
import { usePlatform } from '../../../context/AppContext'
import {
  resolveCoverageLookup,
  resolveInitialCoveragePin,
} from '../../../utils/corporateCoverage'
import CoverageSearchBanner from './CoverageSearchBanner'
import CoverageMap from './CoverageMap'
import LocationAvailabilityPanel from './LocationAvailabilityPanel'
import CoverageDirectory from './CoverageDirectory'
import './corporateCoverage.css'

export default function CorporateCoveragePage({
  sites = [],
  customers = [],
  selectedSiteId = 'all',
  onRequestService,
}) {
  const { state } = usePlatform()
  const explorerRef = useRef(null)

  const activeSites = useMemo(() => sites.filter((s) => !s.archived), [sites])
  const activeCustomers = useMemo(() => customers.filter((c) => !c.archived), [customers])

  const initialPin = useMemo(
    () =>
      resolveInitialCoveragePin({
        selectedSiteId,
        sites: activeSites,
        pincodeCoverage: state.pincodeCoverage,
      }),
    // Only seed initial state on mount / global site change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedSiteId],
  )

  const [query, setQuery] = useState(initialPin)
  const [submittedQuery, setSubmittedQuery] = useState(initialPin)
  const [serviceId, setServiceId] = useState('all')
  const [activeCustomerContext, setActiveCustomerContext] = useState(null)

  useEffect(() => {
    setQuery(initialPin)
    setSubmittedQuery(initialPin)
    setActiveCustomerContext(null)
  }, [initialPin])

  const lookup = useMemo(
    () =>
      resolveCoverageLookup({
        query: submittedQuery,
        serviceId,
        pincodeCoverage: state.pincodeCoverage,
        providers: state.serviceProviders,
        serviceCatalog,
      }),
    [submittedQuery, serviceId, state.pincodeCoverage, state.serviceProviders],
  )

  const selectedPin = lookup.entry?.pincode || ''
  const matchingSites = useMemo(
    () => (selectedPin ? activeSites.filter((s) => s.pincode === selectedPin) : []),
    [activeSites, selectedPin],
  )

  function handleSelectEntry(entry, scrollToExplorer = false) {
    setQuery(entry.pincode)
    setSubmittedQuery(entry.pincode)
    setActiveCustomerContext(null)
    if (scrollToExplorer && explorerRef.current) {
      explorerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function handleSelectSaved({ type, record }) {
    if (!record?.pincode) return
    setQuery(record.pincode)
    setSubmittedQuery(record.pincode)
    setActiveCustomerContext(type === 'customer' ? record : null)
  }

  return (
    <div className="corp-cov">
      {/* 1. Page Header */}
      <header className="ccv-page-head">
        <div>
          <h1 className="ccv-page-title">Service Coverage</h1>
          <p className="ccv-page-subtitle">
            Check service availability and explore coverage across your business locations.
          </p>
        </div>
      </header>

      {/* 2. Dark Teal Interactive Coverage Checker */}
      <CoverageSearchBanner
        query={query}
        serviceId={serviceId}
        serviceCatalog={serviceCatalog}
        pincodeCoverage={state.pincodeCoverage}
        activeSites={activeSites}
        activeCustomers={activeCustomers}
        selectedPin={selectedPin}
        validationError={lookup.status === 'invalid_pin' ? lookup.error : ''}
        onQueryChange={setQuery}
        onServiceChange={setServiceId}
        onSubmitLookup={() => {
          setSubmittedQuery(query)
          setActiveCustomerContext(null)
        }}
        onSelectSuggestion={(entry) => handleSelectEntry(entry)}
        onSelectSavedLocation={handleSelectSaved}
      />

      {/* 4 & 5. Two-Column Coverage Explorer (55% Map/Locator / 45% Availability) */}
      <div className="ccv-explorer-grid" ref={explorerRef}>
        <CoverageMap
          pincodeCoverage={state.pincodeCoverage}
          providers={state.serviceProviders}
          selectedPin={selectedPin}
          onSelectLocation={(entry) => handleSelectEntry(entry)}
        />

        <LocationAvailabilityPanel
          lookup={lookup}
          selectedServiceId={serviceId}
          matchingSites={matchingSites}
          onRequestService={({ siteId, pincode, serviceId: svcId }) => {
            onRequestService?.({
              siteId,
              pincode,
              serviceId: svcId,
              customer:
                activeCustomerContext && activeCustomerContext.pincode === pincode
                  ? activeCustomerContext
                  : null,
            })
          }}
          onClearSearch={() => {
            setQuery('')
            setSubmittedQuery('')
            setActiveCustomerContext(null)
          }}
          onShowAllServices={() => setServiceId('all')}
        />
      </div>

      {/* 7. Compact Coverage Directory */}
      <CoverageDirectory
        pincodeCoverage={state.pincodeCoverage}
        providers={state.serviceProviders}
        selectedPin={selectedPin}
        onViewCoverage={(entry) => handleSelectEntry(entry, true)}
      />

      {/* Discreet Sample-Data & Privacy Disclosure */}
      <footer className="ccv-disclosure" role="note">
        <Info size={14} aria-hidden="true" />
        <span>
          Prototype notice: coverage areas and eligible professional counts reflect local sample
          data and exclude personal contact details.
        </span>
      </footer>
    </div>
  )
}
