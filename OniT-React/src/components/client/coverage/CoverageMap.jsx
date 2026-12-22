import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Plus, Users, Wrench } from 'lucide-react'
import DelhiNcrCoverageMap from '../../common/coverage/DelhiNcrCoverageMap'

export default function CoverageMap({
  locations = [],
  allLocations = [],
  selectedLocation = null,
  matchingSites = [],
  onSelectLocation,
  onClearSelection,
  onViewAllServices,
  onCreateRequest,
  onExploreAvailable,
}) {
  const [sitePickerOpen, setSitePickerOpen] = useState(false)

  useEffect(() => {
    setSitePickerOpen(false)
  }, [selectedLocation?.pincode])

  function handleCreateClick() {
    if (!selectedLocation) return
    if (matchingSites.length > 1) {
      setSitePickerOpen((v) => !v)
      return
    }
    onCreateRequest?.({
      siteId: matchingSites.length === 1 ? matchingSites[0].id : '',
      pincode: selectedLocation.pincode,
      serviceId: '',
    })
  }

  return (
    <DelhiNcrCoverageMap
      locations={locations}
      allLocations={allLocations}
      selectedLocation={selectedLocation}
      onSelectLocation={onSelectLocation}
      onClearSelection={onClearSelection}
      renderPopupBody={(loc) =>
        !loc.active ? (
          <div className="ccv-popup-pending">
            <p>Service coverage is planned for this area but is currently unavailable.</p>
            <button
              type="button"
              className="outline-btn ccv-popup-btn w-full"
              onClick={onExploreAvailable}
            >
              Explore available areas
            </button>
          </div>
        ) : (
          <>
            <div className="ccv-popup-stats tabular-nums">
              <span>
                <Users size={13} aria-hidden="true" />
                <b>{loc.eligibleCount ?? 0}</b> eligible{' '}
                {loc.eligibleCount === 1 ? 'professional' : 'professionals'}
              </span>
              <span>
                <Wrench size={13} aria-hidden="true" />
                <b>{loc.mappedCount}</b> mapped {loc.mappedCount === 1 ? 'service' : 'services'}
              </span>
            </div>

            {sitePickerOpen && matchingSites.length > 1 && (
              <div className="ccv-site-picker">
                <span>Choose business site ({loc.pincode})</span>
                {matchingSites.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="ccv-site-pick-btn"
                    onClick={() => {
                      setSitePickerOpen(false)
                      onCreateRequest?.({
                        siteId: s.id,
                        pincode: loc.pincode,
                        serviceId: '',
                      })
                    }}
                  >
                    <MapPin size={13} aria-hidden="true" />
                    <span className="truncate">{s.name}</span>
                  </button>
                ))}
              </div>
            )}

            {matchingSites.length === 0 && (
              <div className="ccv-popup-nosite">
                <span>No company site matches this PIN.</span>
                <Link to="/client/sites" className="ccv-site-hint-link">
                  Add site
                </Link>
              </div>
            )}

            <div className="ccv-popup-actions">
              <button
                type="button"
                className="outline-btn ccv-popup-btn"
                onClick={() => onViewAllServices?.(loc)}
              >
                View services
              </button>
              <button
                type="button"
                className="btn ccv-popup-btn"
                onClick={handleCreateClick}
              >
                <Plus size={14} aria-hidden="true" />
                <span>Create request</span>
              </button>
            </div>
          </>
        )
      }
    />
  )
}
