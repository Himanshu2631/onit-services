import { useState } from 'react'
import { ChevronDown, Info, MapPin, RotateCcw } from 'lucide-react'
import {
  getEligibleOemTechnicians,
  groupCoverageByCity,
  hasGeographicCoordinates,
} from '../../../utils/oemCoverage'

export default function OEMCoverageMap({
  pincodeCoverage = [],
  oemCategories = [],
  providers = [],
  selectedPin = '',
  onSelectLocation,
  onResetSelection,
}) {
  const [mobileExpanded, setMobileExpanded] = useState(false)
  const hasCoords = hasGeographicCoordinates(pincodeCoverage)
  const cityGroups = groupCoverageByCity(pincodeCoverage)

  return (
    <section className="ocv-card ocv-map-card" aria-labelledby="ocv-map-heading">
      <div className="ocv-card-head">
        <div>
          <h2 id="ocv-map-heading" className="ocv-card-title">
            Coverage map
          </h2>
          <p className="ocv-card-sub">
            Interactive Delhi NCR area selector for your OEM network
          </p>
        </div>

        <div className="ocv-map-controls">
          {selectedPin && (
            <button
              type="button"
              className="ocv-reset-view-btn"
              onClick={onResetSelection}
              title="Reset view"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            className="ocv-mob-collapse-btn"
            aria-expanded={mobileExpanded}
            onClick={() => setMobileExpanded((v) => !v)}
          >
            <span>{mobileExpanded ? 'Hide map' : 'Show map'}</span>
            <ChevronDown
              size={15}
              className={mobileExpanded ? 'is-rotated' : ''}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <div className={'ocv-map-body' + (mobileExpanded ? ' is-mob-open' : '')}>
        {!hasCoords && (
          <div className="ocv-coord-note" role="note">
            <Info size={14} aria-hidden="true" />
            <span>
              Exact geographic coordinates are not stored in the current dataset. Select any area
              below to inspect coverage without misleading map pins.
            </span>
          </div>
        )}

        <div className="ocv-legend" aria-hidden="true">
          <span>
            <i className="is-active" />
            Active coverage
          </span>
          <span>
            <i className="is-pending" />
            Pending expansion
          </span>
        </div>

        <div className="ocv-city-groups">
          {cityGroups.map(({ city, entries }) => (
            <div key={city} className="ocv-city-group">
              <span className="ocv-city-label">{city}</span>
              <div className="ocv-marker-grid">
                {entries.map((entry) => {
                  const selected = selectedPin === entry.pincode
                  const mappedOemCats = oemCategories.filter((cid) =>
                    (entry.serviceIds || []).includes(cid),
                  )
                  const proCount = entry.active
                    ? getEligibleOemTechnicians({
                        providers,
                        pincode: entry.pincode,
                        categoryIds: oemCategories,
                      }).length
                    : null
                  return (
                    <button
                      key={entry.pincode}
                      type="button"
                      aria-pressed={selected}
                      className={
                        'ocv-marker-card' +
                        (entry.active ? ' is-active' : ' is-pending') +
                        (selected ? ' is-selected' : '')
                      }
                      onClick={() => onSelectLocation(entry)}
                    >
                      <span className="ocv-marker-top">
                        <span className="ocv-marker-pin" aria-hidden="true">
                          <MapPin size={15} />
                        </span>
                        <span
                          className={
                            'ocv-status-pill' + (entry.active ? ' is-active' : ' is-pending')
                          }
                        >
                          {entry.active ? 'Active' : 'Pending'}
                        </span>
                      </span>
                      <strong className="ocv-marker-area">{entry.areaName}</strong>
                      <span className="ocv-marker-pin-code tabular-nums">
                        PIN {entry.pincode}
                      </span>
                      <small className="ocv-marker-meta tabular-nums">
                        {entry.active
                          ? `${proCount} eligible · ${mappedOemCats.length} OEM categories`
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
