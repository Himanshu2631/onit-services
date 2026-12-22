import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, List, Map as MapIcon, MapPinPlus } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  computeAreasSummary,
  enrichProviderAreas,
  filterProviderAreas,
  mergeSelectedPins,
} from '../../../utils/providerAreas'
import AreasSummaryStrip from './AreasSummaryStrip'
import AreasListSection from './AreasListSection'
import AreasCoverageMap from './AreasCoverageMap'
import AddAreaDrawer from './AddAreaDrawer'
import RemoveAreaDialog from './RemoveAreaDialog'
import './providerAreas.css'

export default function ProviderAreasPage({ provider }) {
  const { state, actions } = usePlatform()
  const searchInputRef = useRef(null)
  const toastTimerRef = useRef(null)

  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const [selectedPin, setSelectedPin] = useState('')
  const [mobileView, setMobileView] = useState('list')
  const [addOpen, setAddOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(() => {
    setSelectedPin('')
    setAddOpen(false)
    setRemoveTarget(null)
    setSearch('')
  }, [provider?.id])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const enrichedAll = useMemo(
    () =>
      enrichProviderAreas({
        pincodeCoverage: state.pincodeCoverage,
        provider,
      }),
    [state.pincodeCoverage, provider],
  )

  const summary = useMemo(() => computeAreasSummary(enrichedAll), [enrichedAll])

  const filteredAreas = useMemo(
    () => filterProviderAreas(enrichedAll, { tab, search }),
    [enrichedAll, tab, search],
  )

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleAddArea(area) {
    if (!area?.isActivePlatform || area.isSelected) return
    const nextPins = mergeSelectedPins(provider?.pincodes, [area.pincode], state.pincodeCoverage)
    actions.updateProviderAreas(provider.id, nextPins)
    setSelectedPin(area.pincode)
    showToast(`${area.areaName} added to your service areas.`)
  }

  function handleAddMultiple(pins) {
    const nextPins = mergeSelectedPins(provider?.pincodes, pins, state.pincodeCoverage)
    actions.updateProviderAreas(provider.id, nextPins)
    if (pins.length === 1) {
      const area = enrichedAll.find((a) => a.pincode === pins[0])
      setSelectedPin(pins[0])
      showToast(`${area?.areaName || pins[0]} added to your service areas.`)
    } else {
      showToast(`${pins.length} service areas added.`)
    }
  }

  function handleConfirmRemove(area) {
    const current = Array.isArray(provider?.pincodes) ? provider.pincodes : []
    const nextPins = current.filter((pin) => pin !== area.pincode)
    if (nextPins.length === 0) {
      setRemoveTarget(null)
      return
    }
    actions.updateProviderAreas(provider.id, nextPins)
    setRemoveTarget(null)
    showToast(`${area.areaName} removed from your service areas.`)
  }

  return (
    <div className="prov-areas-page">
      {/* 1. Page Header */}
      <header className="par-header">
        <div>
          <h1>Service Areas</h1>
          <p>Choose the areas where you are available to receive job requests.</p>
        </div>
        <button
          type="button"
          className="par-btn-primary"
          onClick={() => setAddOpen(true)}
        >
          <MapPinPlus size={17} aria-hidden="true" />
          <span>Add service area</span>
        </button>
      </header>

      {toast && (
        <div className="par-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Compact Soft Mint Coverage Summary */}
      <AreasSummaryStrip summary={summary} />

      {/* 3. Mobile List / Map View Switcher */}
      <div className="par-mob-switch" role="tablist" aria-label="Switch between list and map view">
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'list'}
          className={mobileView === 'list' ? 'is-active' : ''}
          onClick={() => setMobileView('list')}
        >
          <List size={16} aria-hidden="true" />
          <span>List view</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'map'}
          className={mobileView === 'map' ? 'is-active' : ''}
          onClick={() => setMobileView('map')}
        >
          <MapIcon size={16} aria-hidden="true" />
          <span>Map view</span>
        </button>
      </div>

      {/* 4. Balanced 55/45 Desktop Two-Column Layout */}
      <div className={'par-layout is-mob-' + mobileView}>
        <AreasListSection
          search={search}
          tab={tab}
          summary={summary}
          filteredAreas={filteredAreas}
          selectedPin={selectedPin}
          searchInputRef={searchInputRef}
          onSearchChange={setSearch}
          onTabChange={setTab}
          onFocusPin={(pin) => {
            setSelectedPin(pin)
            if (window.innerWidth <= 768) setMobileView('map')
          }}
          onAddArea={handleAddArea}
          onPromptRemove={setRemoveTarget}
        />

        <AreasCoverageMap
          areas={enrichedAll}
          selectedPin={selectedPin}
          onSelectPin={setSelectedPin}
          onResetSelection={() => setSelectedPin('')}
          onAddArea={handleAddArea}
          onPromptRemove={setRemoveTarget}
        />
      </div>

      {/* 5. Add Service Area Drawer */}
      <AddAreaDrawer
        open={addOpen}
        areas={enrichedAll}
        onClose={() => setAddOpen(false)}
        onAddSelected={handleAddMultiple}
      />

      {/* 6. Remove Confirmation Dialog */}
      <RemoveAreaDialog
        area={removeTarget}
        isLastArea={summary.selectedCount <= 1}
        onKeep={() => setRemoveTarget(null)}
        onConfirmRemove={handleConfirmRemove}
      />
    </div>
  )
}
