import { useEffect, useMemo, useRef, useState } from 'react'
import { Info, Plus, Users, Wrench } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import { usePlatform } from '../../../context/AppContext'
import {
  enrichOemCoverageLocations,
  getOemCoverageModels,
  getOemSupportedServiceTypes,
  resolveOemCoverageLookup,
} from '../../../utils/oemCoverage'
import DelhiNcrCoverageMap from '../../common/coverage/DelhiNcrCoverageMap'
import OEMCoverageSearch from './OEMCoverageSearch'
import OemCoverageDirectory from './OemCoverageDirectory'
import OemServiceAvailabilityDrawer from './OemServiceAvailabilityDrawer'
import TechnicianEligibilityDrawer from './TechnicianEligibilityDrawer'
import './oemCoverage.css'

export default function OEMServiceCoverage({
  oem,
  products = [],
  selectedCategory = 'all',
  onCreateTicketPrefill,
}) {
  const { state } = usePlatform()
  const mapWrapRef = useRef(null)

  const oemCategories = useMemo(
    () => (Array.isArray(oem?.categories) ? oem.categories : []),
    [oem],
  )

  // Start unselected — never prefill 201014 or auto-open a location popup on load
  const [query, setQuery] = useState('')
  const [selectedPin, setSelectedPin] = useState('')
  const [modelId, setModelId] = useState('all')
  const [serviceType, setServiceType] = useState('all')
  const [lookupError, setLookupError] = useState('')
  const [dirExpanded, setDirExpanded] = useState(false)
  const [availDrawerPin, setAvailDrawerPin] = useState('')
  const [techDrawerOpen, setTechDrawerOpen] = useState(false)

  const availableModels = useMemo(
    () => getOemCoverageModels(products, selectedCategory),
    [products, selectedCategory],
  )
  const availableServiceTypes = useMemo(
    () => getOemSupportedServiceTypes(availableModels, modelId),
    [availableModels, modelId],
  )
  const selectedModel = useMemo(
    () => (modelId !== 'all' ? availableModels.find((m) => m.id === modelId) || null : null),
    [availableModels, modelId],
  )

  useEffect(() => {
    if (modelId !== 'all' && !availableModels.some((m) => m.id === modelId)) {
      setModelId('all')
    }
  }, [availableModels, modelId])

  const allLocations = useMemo(
    () =>
      enrichOemCoverageLocations({
        pincodeCoverage: state.pincodeCoverage,
        oemCategories,
        products,
        providers: state.serviceProviders,
        selectedCategory,
        modelId,
        serviceType,
      }),
    [
      state.pincodeCoverage,
      oemCategories,
      products,
      state.serviceProviders,
      selectedCategory,
      modelId,
      serviceType,
    ],
  )

  const selectedLocation = useMemo(
    () => (selectedPin ? allLocations.find((l) => l.pincode === selectedPin) || null : null),
    [allLocations, selectedPin],
  )

  const availDrawerLocation = useMemo(
    () => (availDrawerPin ? allLocations.find((l) => l.pincode === availDrawerPin) || null : null),
    [allLocations, availDrawerPin],
  )

  const hasActiveFilters = Boolean(
    query.trim() || selectedPin || modelId !== 'all' || serviceType !== 'all',
  )

  function selectLocation(loc, { scroll = false } = {}) {
    if (!loc) return
    setQuery(loc.pincode)
    setSelectedPin(loc.pincode)
    setLookupError('')
    if (scroll && mapWrapRef.current) {
      mapWrapRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }

  function handleSubmitLookup() {
    const trimmed = query.trim()
    if (!trimmed) {
      setLookupError('Enter a 6-digit PIN code or locality name.')
      return
    }
    const res = resolveOemCoverageLookup({
      query: trimmed,
      oemCategories,
      selectedCategory,
      modelId,
      serviceType,
      products,
      pincodeCoverage: state.pincodeCoverage,
      providers: state.serviceProviders,
    })
    if (res.status === 'invalid_pin') {
      setLookupError(res.error)
      return
    }
    if (res.status === 'unsupported_pin' || !res.entry) {
      setLookupError('Service coverage is unavailable for this PIN code.')
      setSelectedPin('')
      return
    }
    setLookupError('')
    setSelectedPin(res.entry.pincode)
  }

  function handleReset() {
    setQuery('')
    setSelectedPin('')
    setModelId('all')
    setServiceType('all')
    setLookupError('')
  }

  function handleCreateTicket(prefill = {}) {
    onCreateTicketPrefill?.({
      pincode: prefill.pincode || selectedPin || '',
      productId: prefill.productId || (modelId !== 'all' ? modelId : ''),
      serviceType: prefill.serviceType ?? (serviceType !== 'all' ? serviceType : ''),
    })
  }

  function renderOemPopupBody(loc) {
    if (!loc.active) {
      return (
        <div className="ccv-popup-pending">
          <p>Product service coverage is not currently available in this area.</p>
          <button
            type="button"
            className="outline-btn ccv-popup-btn w-full"
            onClick={() => {
              const firstActive = allLocations.find((l) => l.active)
              if (firstActive) selectLocation(firstActive)
              else setSelectedPin('')
            }}
          >
            Explore available areas
          </button>
        </div>
      )
    }

    const lookup = loc.lookup || {}
    const eligibleCount = lookup.uniqueEligibleCount ?? loc.eligibleCount ?? 0
    const supportedCategories = loc.supportedCategories || []
    const isUnsupportedSelection = lookup.status === 'product_unsupported'
    const noTechs = lookup.status === 'no_technicians'
    const canCreate = !isUnsupportedSelection && !noTechs && eligibleCount > 0

    return (
      <>
        <div className="ccv-popup-stats tabular-nums">
          <span>
            <Users size={13} aria-hidden="true" />
            <b>{eligibleCount}</b> eligible {eligibleCount === 1 ? 'technician' : 'technicians'}
          </span>
          <span>
            <Wrench size={13} aria-hidden="true" />
            <b>{supportedCategories.length}</b> supported product{' '}
            {supportedCategories.length === 1 ? 'category' : 'categories'}
          </span>
        </div>

        {(isUnsupportedSelection || noTechs) && lookup.message && (
          <div className="ocv-popup-warn">{lookup.message}</div>
        )}

        {supportedCategories.length > 0 && (
          <div className="ccv-popup-services">
            <span className="ccv-popup-svc-label">Available services</span>
            <div className="ccv-popup-svc-chips">
              {supportedCategories.map((cid) => (
                <span key={cid} className="ccv-popup-svc-chip">
                  {getServiceById(cid)?.name || cid}
                </span>
              ))}
            </div>
          </div>
        )}

        <p className="ccv-popup-note">
          Eligibility is subject to appointment availability. Contact details are hidden.
        </p>

        <div className="ccv-popup-actions">
          <button
            type="button"
            className="outline-btn ccv-popup-btn"
            onClick={() => setAvailDrawerPin(loc.pincode)}
          >
            View services
          </button>
          <button
            type="button"
            className="btn ccv-popup-btn"
            disabled={!canCreate}
            onClick={() => handleCreateTicket({ pincode: loc.pincode })}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Create ticket</span>
          </button>
        </div>
      </>
    )
  }

  return (
    <div className="oem-coverage">
      {/* 1. Page Header */}
      <header className="ocv-page-head">
        <div>
          <h1 className="ocv-page-title">Service Coverage</h1>
          <p className="ocv-page-subtitle">
            Explore product service coverage and technician eligibility across your service
            network.
          </p>
        </div>
        <span className="ocv-sample-pill" role="note">
          <Info size={13} aria-hidden="true" />
          <span>Sample coverage data</span>
        </span>
      </header>

      {/* 2. Compact Dark Teal Product Coverage Search Banner */}
      <OEMCoverageSearch
        query={query}
        modelId={modelId}
        serviceType={serviceType}
        models={availableModels}
        serviceTypes={availableServiceTypes}
        pincodeCoverage={state.pincodeCoverage}
        selectedPin={selectedPin}
        validationError={lookupError}
        hasActiveFilters={hasActiveFilters}
        onQueryChange={(val) => {
          setQuery(val)
          if (lookupError) setLookupError('')
        }}
        onModelChange={setModelId}
        onServiceTypeChange={setServiceType}
        onSubmitLookup={handleSubmitLookup}
        onSelectSuggestion={(entry) => selectLocation(entry)}
        onSelectChip={(entry) => selectLocation(entry)}
        onReset={handleReset}
      />

      {/* 3. Full-Width Shared Delhi NCR Illustrative Coverage Map */}
      <div ref={mapWrapRef}>
        <DelhiNcrCoverageMap
          locations={allLocations}
          allLocations={allLocations}
          selectedLocation={selectedLocation}
          onSelectLocation={(loc) => selectLocation(loc)}
          onClearSelection={() => setSelectedPin('')}
          renderPopupBody={renderOemPopupBody}
        />
      </div>

      {/* 4. Compact Collapsible OEM Coverage Directory */}
      <OemCoverageDirectory
        locations={allLocations}
        selectedPin={selectedPin}
        expanded={dirExpanded}
        onToggleExpand={() => setDirExpanded((v) => !v)}
        onViewOnMap={(loc) => selectLocation(loc, { scroll: true })}
      />

      {/* 5. Product Service Availability Drawer */}
      <OemServiceAvailabilityDrawer
        location={availDrawerLocation}
        selectedModel={selectedModel}
        selectedServiceType={serviceType}
        onClose={() => setAvailDrawerPin('')}
        onCreateTicket={handleCreateTicket}
        onViewTechnicians={(loc) => {
          setSelectedPin(loc.pincode)
          setAvailDrawerPin('')
          setTechDrawerOpen(true)
        }}
      />

      {/* 6. Public-Safe Technician Eligibility Drawer */}
      <TechnicianEligibilityDrawer
        open={techDrawerOpen}
        areaName={selectedLocation?.areaName || availDrawerLocation?.areaName || ''}
        pincode={selectedLocation?.pincode || availDrawerLocation?.pincode || ''}
        technicians={selectedLocation?.lookup?.uniqueEligiblePros || []}
        onClose={() => setTechDrawerOpen(false)}
      />
    </div>
  )
}
