import { useState } from 'react'
import { ChevronDown, Info, MapPin } from 'lucide-react'
import {
  getEligibleProvidersForArea,
  groupCoverageByCity,
  hasGeographicCoordinates,
} from '../../../utils/corporateCoverage'

export default function CoverageMap({
  pincodeCoverage = [],
  providers = [],
  selectedPin = '',
  onSelectLocation,
}) {
  const [mobileExpanded, setMobileExpanded] = useState(false)
  const hasCoords = hasGeographicCoordinates(pincodeCoverage)
  const cityGroups = groupCoverageByCity(pincodeCoverage)

  return (
    <section className="ccv-explorer-card ccv-map-card" aria-labelledby="ccv-map-heading">
      <div className="ccv-card-head">
        <div>
          <h2 id="ccv-map-heading" className="ccv-card-title">
            Coverage map
          </h2>
          <p className="ccv-card-sub">
            Interactive Delhi NCR coverage area selector
          </p>
        </div>

        <button
          type="button"
          className="ccv-mob-collapse-btn"
          aria-expanded={mobileExpanded}
          onClick={() => setMobileExpanded((v) => !v)}
        >
          <span>{mobileExpanded ? 'Hide areas' : 'Show areas'}</span>
          <ChevronDown
            size={15}
            className={mobileExpanded ? 'is-rotated' : ''}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className={'ccv-map-body' + (mobileExpanded ? ' is-mob-open' : '')}>
        {!hasCoords && (
          <div className="ccv-coord-note" role="note">
            <Info size={14} aria-hidden="true" />
            <span>
              Exact geographic coordinates are not stored in the current dataset. Select any area
              below to inspect coverage without misleading map pins.
            </span>
          </div>
        )}

        {/* Interactive Legend */}
        <div className="ccv-legend" aria-hidden="true">
          <span>
            <i className="is-active" />
            Active coverage
          </span>
          <span>
            <i className="is-pending" />
            Pending expansion
          </span>
        </div>

        {/* Grouped Location Selector */}
        <div className="ccv-city-groups">
          {cityGroups.map(({ city, entries }) => (
            <div key={city} className="ccv-city-group">
              <span className="ccv-city-label">{city}</span>
              <div className="ccv-marker-grid">
                {entries.map((entry) => {
                  const selected = selectedPin === entry.pincode
                  const proCount = entry.active
                    ? getEligibleProvidersForArea(providers, entry.pincode).length
                    : null
                  return (
                    <button
                      key={entry.pincode}
                      type="button"
                      aria-pressed={selected}
                      className={
                        'ccv-marker-card' +
                        (entry.active ? ' is-active' : ' is-pending') +
                        (selected ? ' is-selected' : '')
                      }
                      onClick={() => onSelectLocation(entry)}
                    >
                      <span className="ccv-marker-top">
                        <span className="ccv-marker-pin" aria-hidden="true">
                          <MapPin size={15} />
                        </span>
                        <span
                          className={
                            'ccv-status-dot-pill' + (entry.active ? ' is-active' : ' is-pending')
                          }
                        >
                          {entry.active ? 'Active' : 'Pending'}
                        </span>
                      </span>
                      <strong className="ccv-marker-area">{entry.areaName}</strong>
                      <span className="ccv-marker-pin-code tabular-nums">
                        PIN {entry.pincode}
                      </span>
                      <small className="ccv-marker-meta tabular-nums">
                        {entry.active
                          ? `${proCount} eligible · ${(entry.serviceIds || []).length} services`
                          : 'Planned expansion area'}
                      </small>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
