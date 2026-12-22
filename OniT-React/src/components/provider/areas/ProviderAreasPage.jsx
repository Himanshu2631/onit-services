import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, MapPinPlus, RotateCcw } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  computeAreasSummary,
  enrichProviderAreas,
  filterProviderAreas,
  mergeSelectedPins,
} from '../../../utils/providerAreas'
import AreasSummaryStrip from './AreasSummaryStrip'
import AreasCoverageMap from './AreasCoverageMap'
import AreasListSection from './AreasListSection'
import AddAreaDrawer from './AddAreaDrawer'
import RemoveAreaDialog from './RemoveAreaDialog'
import './providerAreas.css'

export default function ProviderAreasPage({ provider }) {
  const { state, actions } = usePlatform()
  const [searchParams] = useSearchParams()
  const pinParam = (searchParams.get('pin') || '').trim()
  const searchInputRef = useRef(null)
  const mapSectionRef = useRef(null)
  const toastTimerRef = useRef(null)

  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const [selectedPin, setSelectedPin] = useState(pinParam)
  const [addOpen, setAddOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    setSelectedPin(pinParam)
    setAddOpen(false)
    setRemoveTarget(null)
    setSearch('')
    setTab('all')
    setToast(null)
  }, [provider?.id, pinParam])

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

  function showToast(message, undoArea = null) {
    setToast({ message, undoArea })
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), undoArea ? 6000 : 3500)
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
    showToast(`${area.areaName} removed from your service areas.`, area)
  }

  function handleUndoRemove() {
    const area = toast?.undoArea
    if (!area?.pincode) return
    const nextPins = mergeSelectedPins(provider?.pincodes, [area.pincode], state.pincodeCoverage)
    actions.updateProviderAreas(provider.id, nextPins)
    setSelectedPin(area.pincode)
    showToast(`${area.areaName} restored to your service areas.`)
  }

  function handleViewOnMap(pin) {
    setSelectedPin(pin)
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function handleResetMap() {
    setSelectedPin('')
    setSearch('')
    setTab('all')
  }

  return (
    <div className="prov-areas-page">
      {/* 1. Page Header */}
      <header className="par-header">
        <div>
          <h1>Service Areas</h1>
          <p>Manage where you receive service requests.</p>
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
          <span>{toast.message}</span>
          {toast.undoArea && (
            <button type="button" className="par-toast-undo" onClick={handleUndoRemove}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Undo</span>
            </button>
          )}
        </div>
      )}

      {/* 2. Compact Light Mint Coverage Summary */}
      <AreasSummaryStrip summary={summary} />

      {/* 3. Full-Width Interactive Delhi NCR Coverage Map */}
      <div ref={mapSectionRef}>
        <AreasCoverageMap
          areas={filteredAreas}
          allAreas={enrichedAll}
          selectedPin={selectedPin}
          onSelectPin={setSelectedPin}
          onResetMap={handleResetMap}
          onAddArea={handleAddArea}
          onPromptRemove={setRemoveTarget}
        />
      </div>

      {/* 4. Interactive Service Area Cards Directory */}
      <AreasListSection
        search={search}
        tab={tab}
        summary={summary}
        filteredAreas={filteredAreas}
        selectedPin={selectedPin}
        searchInputRef={searchInputRef}
        onSearchChange={setSearch}
        onTabChange={setTab}
        onViewOnMap={handleViewOnMap}
        onAddArea={handleAddArea}
        onPromptRemove={setRemoveTarget}
      />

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
