import { useEffect, useMemo, useRef, useState } from 'react'
import { Info } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  buildOemCoverageMatrix,
  getOemCoverageModels,
  getOemSupportedServiceTypes,
  resolveOemCoverageLookup,
} from '../../../utils/oemCoverage'
import OEMCoverageSearch from './OEMCoverageSearch'
import OEMCoverageMap from './OEMCoverageMap'
import ProductAvailabilityPanel from './ProductAvailabilityPanel'
import ProductCoverageMatrix from './ProductCoverageMatrix'
import TechnicianEligibilityDrawer from './TechnicianEligibilityDrawer'
import './oemCoverage.css'

export default function OEMServiceCoverage({
  oem,
  products = [],
  selectedCategory = 'all',
  onCreateTicketPrefill,
}) {
  const { state } = usePlatform()
  const explorerRef = useRef(null)

  const oemCategories = useMemo(
    () => (Array.isArray(oem?.categories) ? oem.categories : []),
    [oem],
  )
  const initialPin = useMemo(
    () => state.pincodeCoverage.find((e) => e?.active)?.pincode || '',
    [state.pincodeCoverage],
  )

  const [query, setQuery] = useState(initialPin)
  const [submittedQuery, setSubmittedQuery] = useState(initialPin)
  const [modelId, setModelId] = useState('all')
  const [serviceType, setServiceType] = useState('all')
  const [statusTab, setStatusTab] = useState('all')
  const [cityFilter, setCityFilter] = useState('all')
  const [techDrawerOpen, setTechDrawerOpen] = useState(false)

  const availableModels = useMemo(
    () => getOemCoverageModels(products, selectedCategory),
    [products, selectedCategory],
  )
  const availableServiceTypes = useMemo(
    () => getOemSupportedServiceTypes(availableModels, modelId),
    [availableModels, modelId],
  )

  useEffect(() => {
    if (modelId !== 'all' && !availableModels.some((m) => m.id === modelId)) {
      setModelId('all')
    }
  }, [availableModels, modelId])

  const lookup = useMemo(
    () =>
      resolveOemCoverageLookup({
        query: submittedQuery,
        oemCategories,
        selectedCategory,
        modelId,
        serviceType,
        products,
        pincodeCoverage: state.pincodeCoverage,
        providers: state.serviceProviders,
      }),
    [
      submittedQuery,
      oemCategories,
      selectedCategory,
      modelId,
      serviceType,
      products,
      state.pincodeCoverage,
      state.serviceProviders,
    ],
  )

  const matrix = useMemo(
    () =>
      buildOemCoverageMatrix({
        pincodeCoverage: state.pincodeCoverage,
        oemCategories,
        providers: state.serviceProviders,
        statusTab,
        cityFilter,
      }),
    [state.pincodeCoverage, oemCategories, state.serviceProviders, statusTab, cityFilter],
  )

  function scrollToExplorer() {
    explorerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  function handleSelectLocation(entry) {
    setQuery(entry.pincode)
    setSubmittedQuery(entry.pincode)
    scrollToExplorer()
  }

  function handleSelectMatrixCell(row, serviceId) {
    setQuery(row.pincode)
    setSubmittedQuery(row.pincode)
    const matchModel = availableModels.find((p) => p.serviceId === serviceId)
    if (matchModel) setModelId(matchModel.id)
    scrollToExplorer()
  }

  function handleCreateTicket(prefill = {}) {
    onCreateTicketPrefill?.({
      pincode: prefill.pincode || lookup.pincode || '',
      productId: prefill.productId || (modelId !== 'all' ? modelId : ''),
      serviceType: serviceType !== 'all' ? serviceType : '',
    })
  }

  const selectedPin = lookup.entry?.pincode || ''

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

      {/* 2. Dark Teal Coverage Search Banner */}
      <OEMCoverageSearch
        query={query}
        modelId={modelId}
        serviceType={serviceType}
        models={availableModels}
        serviceTypes={availableServiceTypes}
        pincodeCoverage={state.pincodeCoverage}
        selectedPin={selectedPin}
        validationError={lookup.error}
        onQueryChange={setQuery}
        onModelChange={setModelId}
        onServiceTypeChange={setServiceType}
        onSubmitLookup={() => setSubmittedQuery(query)}
        onSelectSuggestion={(entry) => {
          setQuery(entry.pincode)
          setSubmittedQuery(entry.pincode)
        }}
        onSelectChip={(entry) => {
          setQuery(entry.pincode)
          setSubmittedQuery(entry.pincode)
        }}
      />

      {/* 4 & 5. Two-Column Interactive Coverage Explorer (55% / 45%) */}
      <div className="ocv-explorer-grid" ref={explorerRef}>
        <OEMCoverageMap
          pincodeCoverage={state.pincodeCoverage}
          oemCategories={oemCategories}
          providers={state.serviceProviders}
          selectedPin={selectedPin}
          onSelectLocation={handleSelectLocation}
          onResetSelection={() => {
            setQuery('')
            setSubmittedQuery('')
            setModelId('all')
            setServiceType('all')
          }}
        />
        <ProductAvailabilityPanel
          lookup={lookup}
          onCheckAnother={() => {
            setQuery('')
            setSubmittedQuery('')
          }}
          onSelectAnotherModel={() => {
            setModelId('all')
            setServiceType('all')
          }}
          onOpenTechnicians={() => setTechDrawerOpen(true)}
          onCreateTicket={handleCreateTicket}
        />
      </div>

      {/* 6. Product Coverage Matrix */}
      <ProductCoverageMatrix
        matrix={matrix}
        pincodeCoverage={state.pincodeCoverage}
        statusTab={statusTab}
        cityFilter={cityFilter}
        selectedPin={selectedPin}
        onStatusTabChange={setStatusTab}
        onCityChange={setCityFilter}
        onSelectLocation={handleSelectLocation}
        onSelectCell={handleSelectMatrixCell}
      />

      {/* 7. Public-Safe Technician Eligibility Drawer */}
      <TechnicianEligibilityDrawer
        open={techDrawerOpen}
        areaName={lookup.entry?.areaName || ''}
        pincode={lookup.pincode || ''}
        technicians={lookup.uniqueEligiblePros || []}
        onClose={() => setTechDrawerOpen(false)}
      />
    </div>
  )
}
