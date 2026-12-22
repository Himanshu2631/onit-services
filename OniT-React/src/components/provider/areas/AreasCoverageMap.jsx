import { Link } from 'react-router-dom'
import { Check, Info, Lightbulb, MapPin, Plus, RotateCcw } from 'lucide-react'
import { groupAreasByCity, hasAreaCoordinates } from '../../../utils/providerAreas'

export default function AreasCoverageMap({
  areas = [],
  selectedPin = '',
  onSelectPin,
  onResetSelection,
  onAddArea,
  onPromptRemove,
}) {
  const hasCoords = hasAreaCoordinates(areas)
  const cityGroups = groupAreasByCity(areas)
  const activeEntry = selectedPin
    ? areas.find((a) => a.pincode === selectedPin) || null
    : null

  return (
    <div className="par-map-col">
      <section className="par-card par-map-card" aria-labelledby="par-map-heading">
        <div className="par-map-head">
          <div>
            <h2 id="par-map-heading">Your coverage map</h2>
            <p>Select a location to see its service availability.</p>
          </div>
          {selectedPin && (
            <button
              type="button"
              className="par-reset-btn"
              onClick={onResetSelection}
              title="Fit all locations"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Show all</span>
            </button>
          )}
        </div>

        {!hasCoords && (
          <div className="par-coord-note" role="note">
            <Info size={14} aria-hidden="true" />
            <span>
              Exact map coordinates are not stored in this dataset yet, so areas are grouped
              honestly by city without invented map pins.
            </span>
          </div>
        )}

        {/* City-grouped interactive coverage board */}
        <div className="par-city-groups">
          {cityGroups.map(({ city, entries }) => (
            <div key={city} className="par-city-group">
              <span className="par-city-label">{city}</span>
              <div className="par-marker-grid">
                {entries.map((entry) => {
                  const focused = selectedPin === entry.pincode
                  return (
                    <button
                      key={entry.pincode}
                      type="button"
                      aria-pressed={focused}
                      className={
                        'par-marker-tile' +
                        ` is-${entry.status}` +
                        (focused ? ' is-focused' : '')
                      }
                      onClick={() => onSelectPin(entry.pincode)}
                    >
                      <span className="par-marker-top">
                        <span className={`par-marker-dot is-${entry.status}`} aria-hidden="true">
                          {entry.isSelected ? <Check size={12} strokeWidth={2.8} /> : <MapPin size={12} />}
                        </span>
                        <small className="tabular-nums">{entry.pincode}</small>
                      </span>
                      <strong>{entry.areaName}</strong>
                      <span className="par-marker-state">
                        {entry.isSelected
                          ? 'Selected'
                          : entry.status === 'available'
                            ? 'Available'
                            : 'Coming soon'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Selected Location Popup Card */}
        {activeEntry && (
          <div className="par-popup" role="region" aria-label={`${activeEntry.areaName} details`}>
            <div>
              <strong>{activeEntry.areaName}</strong>
              <small className="tabular-nums">
                {activeEntry.city} · {activeEntry.pincode}
              </small>
              <span className={`par-popup-state is-${activeEntry.status}`}>
                {activeEntry.isSelected
                  ? 'Selected service area'
                  : activeEntry.status === 'available'
                    ? 'Available platform area — not yet added'
                    : 'Not yet active on OniT'}
              </span>
            </div>

            {activeEntry.isSelected ? (
              <button
                type="button"
                className="par-btn-remove-mini"
                onClick={() => onPromptRemove(activeEntry)}
              >
                Remove area
              </button>
            ) : activeEntry.status === 'available' ? (
              <button
                type="button"
                className="par-btn-add-mini"
                onClick={() => onAddArea(activeEntry)}
              >
                <Plus size={14} aria-hidden="true" />
                <span>Add area</span>
              </button>
            ) : null}
          </div>
        )}

        {/* Accessible Legend */}
        <ul className="par-legend" aria-label="Coverage map legend">
          <li>
            <i className="is-selected" aria-hidden="true" />
            <span>Selected area</span>
          </li>
          <li>
            <i className="is-available" aria-hidden="true" />
            <span>Available area</span>
          </li>
          <li>
            <i className="is-planned" aria-hidden="true" />
            <span>Unavailable / planned</span>
          </li>
        </ul>
      </section>

      {/* Compact Guidance Card */}
      <section className="par-guide-card" aria-labelledby="par-guide-heading">
        <div className="par-guide-head">
          <span className="par-guide-icon" aria-hidden="true">
            <Lightbulb size={18} />
          </span>
          <h2 id="par-guide-heading">How service areas work</h2>
        </div>

        <ul className="par-guide-list">
          <li>Choose locations where you are comfortable travelling.</li>
          <li>Your skills and selected areas help match job requests.</li>
          <li>Removing an area won&apos;t affect accepted jobs.</li>
        </ul>

        <Link to="/provider/support" className="par-guide-link">
          Need help?
        </Link>
      </section>
    </div>
  )
}
