import { useState } from 'react'
import { ArrowRight, Check, ChevronDown, Clock, Minus } from 'lucide-react'
import { getCoverageCities, getCoverageTabCounts } from '../../../utils/oemCoverage'

export default function ProductCoverageMatrix({
  matrix,
  pincodeCoverage = [],
  statusTab,
  cityFilter,
  selectedPin = '',
  onStatusTabChange,
  onCityChange,
  onSelectLocation,
  onSelectCell,
}) {
  const [expandedPin, setExpandedPin] = useState('')
  const counts = getCoverageTabCounts(pincodeCoverage)
  const cities = getCoverageCities(pincodeCoverage)
  const { columns = [], rows = [] } = matrix

  return (
    <section className="ocv-matrix-card" aria-labelledby="ocv-matrix-heading">
      <div className="ocv-matrix-head">
        <div>
          <h2 id="ocv-matrix-heading" className="ocv-section-title">
            Product coverage by location
          </h2>
          <p className="ocv-section-sub">
            Compare product service support across your coverage areas.
          </p>
        </div>

        <div className="ocv-matrix-controls">
          <div className="ocv-tabs" role="tablist" aria-label="Filter locations by coverage status">
            {[
              { id: 'all', label: 'All locations', count: counts.all },
              { id: 'active', label: 'Active', count: counts.active },
              { id: 'pending', label: 'Pending', count: counts.pending },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusTab === tab.id}
                className={'ocv-tab-btn' + (statusTab === tab.id ? ' is-active' : '')}
                onClick={() => onStatusTabChange(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums">({tab.count})</span>
              </button>
            ))}
          </div>

          {cities.length > 1 && (
            <select
              className="ocv-city-select"
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => onCityChange(e.target.value)}
            >
              <option value="all">All cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Desktop / Tablet Matrix Table */}
      <div className="ocv-matrix-wrap">
        <table className="ocv-matrix-table">
          <thead>
            <tr>
              <th scope="col">Location</th>
              <th scope="col">PIN code</th>
              {columns.map((col) => (
                <th key={col.serviceId} scope="col" className="is-center">
                  {col.name}
                </th>
              ))}
              <th scope="col" className="is-center">Eligible pros</th>
              <th scope="col">Status</th>
              <th scope="col" className="is-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isSelected = selectedPin === row.pincode
              return (
                <tr
                  key={row.pincode}
                  className={isSelected ? 'is-selected' : ''}
                >
                  <td>
                    <strong>{row.areaName}</strong>
                    <small className="ocv-cell-city">{row.city}</small>
                  </td>
                  <td className="tabular-nums">{row.pincode}</td>
                  {row.categoryCells.map((cell) => (
                    <td key={cell.serviceId} className="is-center">
                      {cell.status === 'supported' ? (
                        <button
                          type="button"
                          className="ocv-matrix-cell-btn is-supported"
                          title={`${cell.name} supported — ${cell.eligibleCount} eligible ${cell.eligibleCount === 1 ? 'technician' : 'technicians'}`}
                          aria-label={`${row.areaName}, ${cell.name}: supported, ${cell.eligibleCount} eligible technicians`}
                          onClick={() => onSelectCell(row, cell.serviceId)}
                        >
                          <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                        </button>
                      ) : cell.status === 'pending' ? (
                        <span
                          className="ocv-matrix-ind is-pending"
                          title={`${cell.name} — pending coverage`}
                          aria-label="Pending coverage"
                        >
                          <Clock size={14} aria-hidden="true" />
                        </span>
                      ) : (
                        <span
                          className="ocv-matrix-ind is-unsupported"
                          title={`${cell.name} — unsupported`}
                          aria-label="Unsupported"
                        >
                          <Minus size={14} aria-hidden="true" />
                        </span>
                      )}
                    </td>
                  ))}
                  <td className="is-center tabular-nums">
                    {row.uniqueEligibleCount !== null ? (
                      <strong>{row.uniqueEligibleCount}</strong>
                    ) : (
                      <span className="ocv-dash">—</span>
                    )}
                  </td>
                  <td>
                    <span
                      className={'ocv-status-pill' + (row.active ? ' is-active' : ' is-pending')}
                    >
                      {row.active ? 'Active' : 'Pending'}
                    </span>
                  </td>
                  <td className="is-right">
                    <button
                      type="button"
                      className="ocv-view-cov-btn"
                      onClick={() => onSelectLocation(row)}
                    >
                      <span>View coverage</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Expandable Rows */}
      <ul className="ocv-mobile-matrix" aria-label="Product coverage areas">
        {rows.map((row) => {
          const expanded = expandedPin === row.pincode
          return (
            <li key={row.pincode} className="ocv-mob-row">
              <button
                type="button"
                className="ocv-mob-row-head"
                aria-expanded={expanded}
                onClick={() => setExpandedPin(expanded ? '' : row.pincode)}
              >
                <div>
                  <strong>{row.areaName}</strong>
                  <small className="tabular-nums">
                    {row.city} · PIN {row.pincode}
                  </small>
                </div>
                <span className="ocv-mob-row-right">
                  <span
                    className={'ocv-status-pill' + (row.active ? ' is-active' : ' is-pending')}
                  >
                    {row.active ? 'Active' : 'Pending'}
                  </span>
                  <ChevronDown
                    size={16}
                    className={expanded ? 'is-rotated' : ''}
                    aria-hidden="true"
                  />
                </span>
              </button>

              {expanded && (
                <div className="ocv-mob-row-body">
                  <ul className="ocv-mob-cats">
                    {row.categoryCells.map((cell) => (
                      <li key={cell.serviceId}>
                        <span>{cell.name}</span>
                        <strong className="tabular-nums">
                          {cell.status === 'supported'
                            ? `${cell.eligibleCount} eligible`
                            : cell.status === 'pending'
                              ? 'Pending'
                              : 'Unsupported'}
                        </strong>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="ocv-btn-outline is-full"
                    onClick={() => onSelectLocation(row)}
                  >
                    <span>View coverage</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
