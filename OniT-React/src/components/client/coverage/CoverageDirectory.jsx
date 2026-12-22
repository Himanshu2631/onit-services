import { useMemo, useState } from 'react'
import { ArrowRight, MapPin } from 'lucide-react'
import {
  buildCoverageDirectoryRows,
  getCoverageCities,
  getCoverageTabCounts,
} from '../../../utils/corporateCoverage'

export default function CoverageDirectory({
  pincodeCoverage = [],
  providers = [],
  selectedPin = '',
  onViewCoverage,
}) {
  const [statusTab, setStatusTab] = useState('all')
  const [cityFilter, setCityFilter] = useState('all')

  const counts = useMemo(() => getCoverageTabCounts(pincodeCoverage), [pincodeCoverage])
  const cities = useMemo(() => getCoverageCities(pincodeCoverage), [pincodeCoverage])
  const rows = useMemo(
    () =>
      buildCoverageDirectoryRows({
        pincodeCoverage,
        providers,
        statusTab,
        cityFilter,
      }),
    [pincodeCoverage, providers, statusTab, cityFilter],
  )

  return (
    <section className="ccv-dir-section" aria-labelledby="ccv-dir-heading">
      <div className="ccv-dir-head">
        <div>
          <h2 id="ccv-dir-heading" className="ccv-section-title">
            Coverage directory
          </h2>
          <p className="ccv-section-sub">Explore locations and service availability.</p>
        </div>

        <div className="ccv-dir-controls">
          <div className="ccv-seg-tabs" role="tablist" aria-label="Filter coverage status">
            {[
              { id: 'all', label: 'All areas', count: counts.all },
              { id: 'active', label: 'Active', count: counts.active },
              { id: 'pending', label: 'Pending', count: counts.pending },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={statusTab === t.id}
                className={'ccv-seg-tab' + (statusTab === t.id ? ' is-active' : '')}
                onClick={() => setStatusTab(t.id)}
              >
                <span>{t.label}</span>
                <b className="tabular-nums">{t.count}</b>
              </button>
            ))}
          </div>

          {cities.length > 1 && (
            <select
              className="ccv-select"
              aria-label="Filter directory by city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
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

      <div className="ccv-table-card">
        <table className="ccv-table">
          <thead>
            <tr>
              <th scope="col">Area</th>
              <th scope="col">PIN code</th>
              <th scope="col">City</th>
              <th scope="col">Eligible professionals</th>
              <th scope="col">Mapped services</th>
              <th scope="col">Status</th>
              <th scope="col" className="is-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isSelected = row.pincode === selectedPin
              return (
                <tr
                  key={row.pincode}
                  className={'ccv-table-row' + (isSelected ? ' is-selected' : '')}
                  onClick={() => onViewCoverage(row)}
                >
                  <td>
                    <span className="ccv-area-cell">
                      <MapPin size={15} aria-hidden="true" />
                      <strong>{row.areaName}</strong>
                    </span>
                  </td>
                  <td className="tabular-nums">{row.pincode}</td>
                  <td>{row.city}</td>
                  <td className="tabular-nums">
                    {row.active && row.eligibleCount !== null
                      ? `${row.eligibleCount} ${row.eligibleCount === 1 ? 'professional' : 'professionals'}`
                      : '—'}
                  </td>
                  <td className="tabular-nums">
                    {row.active
                      ? `${row.mappedCount} ${row.mappedCount === 1 ? 'category' : 'categories'}`
                      : '—'}
                  </td>
                  <td>
                    <span className={'ccv-badge' + (row.active ? ' is-active' : ' is-pending')}>
                      {row.active ? 'Active' : 'Pending'}
                    </span>
                  </td>
                  <td className="is-right">
                    <button
                      type="button"
                      className="ccv-req-link"
                      onClick={(e) => {
                        e.stopPropagation()
                        onViewCoverage(row)
                      }}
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

        {/* Mobile Cards */}
        <div className="ccv-mobile-list">
          {rows.map((row) => (
            <button
              key={row.pincode}
              type="button"
              className="ccv-mob-card"
              onClick={() => onViewCoverage(row)}
            >
              <div className="ccv-mob-top">
                <span className="ccv-area-cell">
                  <MapPin size={15} aria-hidden="true" />
                  <strong>{row.areaName}</strong>
                </span>
                <span className={'ccv-badge' + (row.active ? ' is-active' : ' is-pending')}>
                  {row.active ? 'Active' : 'Pending'}
                </span>
              </div>
              <span className="ccv-mob-meta tabular-nums">
                {row.city} · PIN {row.pincode}
              </span>
              <div className="ccv-mob-foot tabular-nums">
                <span>
                  {row.active && row.eligibleCount !== null
                    ? `${row.eligibleCount} eligible · ${row.mappedCount} services`
                    : 'Planned expansion area'}
                </span>
                <span className="ccv-req-link">
                  View coverage
                  <ArrowRight size={13} aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
