import { Clock, Plus, RotateCcw, Trash2 } from 'lucide-react'
import DelhiNcrCoverageMap from '../../common/coverage/DelhiNcrCoverageMap'

const PROVIDER_LEGEND = [
  { variant: 'active', label: 'Selected area' },
  { variant: 'available', label: 'Available to add' },
  { variant: 'pending', label: 'Coming soon' },
]

function getProviderMarkerVariant(loc) {
  if (loc?.isSelected) return 'active'
  if (loc?.status === 'available') return 'available'
  return 'pending'
}

function getProviderMarkerBadge(loc) {
  if (loc?.isSelected) return { variant: 'active', label: 'Selected' }
  if (loc?.status === 'available') return { variant: 'available', label: 'Available' }
  return { variant: 'pending', label: 'Coming soon' }
}

export default function AreasCoverageMap({
  areas = [],
  allAreas = [],
  selectedPin = '',
  onSelectPin,
  onResetMap,
  onAddArea,
  onPromptRemove,
}) {
  const selectedLocation = selectedPin
    ? areas.find((a) => a.pincode === selectedPin) ||
      allAreas.find((a) => a.pincode === selectedPin) ||
      null
    : null

  return (
    <section className="par-map-section" aria-label="Interactive service area coverage map">
      <DelhiNcrCoverageMap
        locations={areas}
        allLocations={allAreas}
        selectedLocation={selectedLocation}
        onSelectLocation={(loc) => onSelectPin?.(loc.pincode)}
        onClearSelection={() => onSelectPin?.('')}
        disclaimerLabel="Illustrative coverage map"
        emptyMessage="No service areas match your current search or filter."
        getMarkerVariant={getProviderMarkerVariant}
        getMarkerBadge={getProviderMarkerBadge}
        getMarkerAriaLabel={(loc) => {
          const status = loc.isSelected
            ? 'Selected service area'
            : loc.status === 'available'
              ? 'Available to add'
              : 'Coming soon'
          return `${loc.areaName} (${loc.pincode}) — ${status}`
        }}
        legendItems={PROVIDER_LEGEND}
        legendRight={
          <button
            type="button"
            className="par-reset-btn"
            onClick={onResetMap}
            title="Reset map selection and filters"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Reset map</span>
          </button>
        }
        renderPopupBody={(loc) => (
          <div className="par-map-popup-body">
            {loc.isSelected ? (
              <>
                <p className="par-popup-desc">
                  You receive matching job requests in this service area.
                </p>
                <button
                  type="button"
                  className="par-popup-action is-remove"
                  onClick={() => onPromptRemove?.(loc)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Remove area</span>
                </button>
              </>
            ) : loc.status === 'available' ? (
              <>
                <p className="par-popup-desc">
                  Active on OniT and available to add to your coverage.
                </p>
                <button
                  type="button"
                  className="par-popup-action is-add"
                  onClick={() => onAddArea?.(loc)}
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>Add service area</span>
                </button>
              </>
            ) : (
              <>
                <p className="par-popup-desc">
                  Service expansion is planned for this location.
                </p>
                <button type="button" className="par-popup-action is-disabled" disabled>
                  <Clock size={14} aria-hidden="true" />
                  <span>Coming soon</span>
                </button>
              </>
            )}
          </div>
        )}
      />
    </section>
  )
}
