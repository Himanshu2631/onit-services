import { ChevronDown, MapPin } from 'lucide-react'

export default function CoverageDirectory({
  locations = [],
  selectedPin = '',
  expanded = false,
  onToggleExpand,
  onViewOnMap,
  hideHeaderToggle = false,
}) {
  return (
    <section className="ccv-dir-section" aria-labelledby="ccv-dir-heading">
      {!hideHeaderToggle && (
        <button
          type="button"
          className="ccv-dir-collapse-head"
          aria-expanded={expanded}
          onClick={onToggleExpand}
        >
          <div className="min-w-0 text-left">
            <h2 id="ccv-dir-heading" className="ccv-section-title">
              Coverage directory
            </h2>
            <p className="ccv-section-sub">
              Browse available locations in a list.
            </p>
          </div>
          <span className="ccv-dir-toggle-meta tabular-nums">
            <span>{locations.length} {locations.length === 1 ? 'area' : 'areas'}</span>
            <ChevronDown
              size={17}
              className={'ccv-dir-chev' + (expanded ? ' is-open' : '')}
              aria-hidden="true"
            />
          </span>
        </button>
      )}

      {(expanded || hideHeaderToggle) && (
        <div className="ccv-table-card">
          {locations.length === 0 ? (
            <div className="ccv-dir-empty">
              <p>No coverage locations match your current search or filter.</p>
            </div>
          ) : (
            <>
              <div className="ccv-table-scroll">
                <table className="ccv-table">
                  <thead>
                    <tr>
                      <th scope="col">Location</th>
                      <th scope="col">City</th>
                      <th scope="col">PIN code</th>
                      <th scope="col" className="is-right">Eligible professionals</th>
                      <th scope="col" className="is-right">Mapped services</th>
                      <th scope="col">Coverage status</th>
                      <th scope="col" className="is-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {locations.map((loc) => {
                      const isSelected = loc.pincode === selectedPin
                      return (
                        <tr
                          key={loc.pincode}
                          className={'ccv-table-row' + (isSelected ? ' is-selected' : '')}
                        >
                          <td>
                            <span className="ccv-area-cell">
                              <MapPin size={15} aria-hidden="true" />
                              <strong>{loc.areaName}</strong>
                            </span>
                          </td>
                          <td>{loc.city}</td>
                          <td className="tabular-nums">{loc.pincode}</td>
                          <td className="is-right tabular-nums">
                            {loc.active && loc.eligibleCount !== null ? loc.eligibleCount : '—'}
                          </td>
                          <td className="is-right tabular-nums">
                            {loc.active ? loc.mappedCount : '—'}
                          </td>
                          <td>
                            <span className={'ccv-badge' + (loc.active ? ' is-active' : ' is-pending')}>
                              {loc.active ? 'Active' : 'Coming soon'}
                            </span>
                          </td>
                          <td className="is-right">
                            <button
                              type="button"
                              className="ccv-req-link"
                              onClick={() => onViewOnMap?.(loc)}
                            >
                              View on map
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Compact Mobile List Rows */}
              <div className="ccv-mob-list">
                {locations.map((loc) => {
                  const isSelected = loc.pincode === selectedPin
                  return (
                    <div
                      key={loc.pincode}
                      className={'ccv-mob-item' + (isSelected ? ' is-selected' : '')}
                    >
                      <div className="ccv-mob-top">
                        <div className="min-w-0">
                          <strong className="ccv-mob-name truncate">{loc.areaName}</strong>
                          <small className="ccv-mob-meta tabular-nums">
                            {loc.city} · PIN {loc.pincode}
                          </small>
                        </div>
                        <span className={'ccv-badge' + (loc.active ? ' is-active' : ' is-pending')}>
                          {loc.active ? 'Active' : 'Coming soon'}
                        </span>
                      </div>

                      {loc.active && (
                        <div className="ccv-mob-stats tabular-nums">
                          <span>
                            <b>{loc.eligibleCount ?? 0}</b> eligible pros
                          </span>
                          <span>
                            <b>{loc.mappedCount}</b> mapped services
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        className="ccv-req-link ccv-mob-action"
                        onClick={() => onViewOnMap?.(loc)}
                      >
                        View on map
                      </button>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}
