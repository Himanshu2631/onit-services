import { Fragment, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, MapPin } from 'lucide-react'
import {
  computePerformanceTotals,
  formatResolutionDuration,
  sortPerformanceRows,
} from '../../../utils/corporateReports'
import ServiceThumbnail from '../../common/ServiceThumbnail'

const SORTABLE_COLS = [
  { key: 'name', label: 'Category', align: 'left' },
  { key: 'total', label: 'Total requests', align: 'right' },
  { key: 'completed', label: 'Completed', align: 'right' },
  { key: 'active', label: 'Active', align: 'right', sortable: false },
  { key: 'cancelled', label: 'Cancelled', align: 'right', sortable: false },
  { key: 'completionRate', label: 'Completion rate', align: 'right' },
]

function SortIcon({ active, dir }) {
  if (!active) return <ArrowUpDown size={13} className="cr-sort-icon" aria-hidden="true" />
  return dir === 'asc' ? (
    <ArrowUp size={13} className="cr-sort-icon is-active" aria-hidden="true" />
  ) : (
    <ArrowDown size={13} className="cr-sort-icon is-active" aria-hidden="true" />
  )
}

export default function PerformanceBreakdown({
  serviceRows = [],
  siteRows = [],
  mode = 'service',
  showModeToggle = false,
  onModeChange,
}) {
  const [sortKey, setSortKey] = useState('total')
  const [sortDir, setSortDir] = useState('desc')
  const [expandedId, setExpandedId] = useState('')

  const activeRows = mode === 'site' && showModeToggle ? siteRows : serviceRows
  const hasOther = activeRows.some((r) => (r.other || 0) > 0)

  const sortedRows = useMemo(
    () => sortPerformanceRows(activeRows, sortKey, sortDir),
    [activeRows, sortKey, sortDir],
  )
  const totals = useMemo(() => computePerformanceTotals(activeRows), [activeRows])

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortKey(key)
      setSortDir(key === 'name' ? 'asc' : 'desc')
    }
  }

  return (
    <section className="cr-perf-section" aria-labelledby="cr-perf-heading">
      <div className="cr-perf-head">
        <div>
          <h2 id="cr-perf-heading" className="cr-section-title">
            {mode === 'site' && showModeToggle ? 'Site performance' : 'Service performance'}
          </h2>
          <p className="cr-section-sub">
            {mode === 'site' && showModeToggle
              ? 'Compare requests, completion rates and resolution times across active sites.'
              : 'Compare requests and completion rates across service categories.'}
          </p>
        </div>

        {showModeToggle && (
          <div className="cr-seg" role="tablist" aria-label="Performance breakdown mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'service'}
              className={'cr-seg-btn' + (mode === 'service' ? ' is-active' : '')}
              onClick={() => {
                onModeChange('service')
                setExpandedId('')
              }}
            >
              By service
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'site'}
              className={'cr-seg-btn' + (mode === 'site' ? ' is-active' : '')}
              onClick={() => {
                onModeChange('site')
                setExpandedId('')
              }}
            >
              By site
            </button>
          </div>
        )}
      </div>

      <div className="cr-table-card">
        {/* Desktop Sortable Table */}
        <table className="cr-table">
          <thead>
            <tr>
              {SORTABLE_COLS.map((col) => {
                const isSortable = col.sortable !== false
                const label =
                  col.key === 'name'
                    ? mode === 'site' && showModeToggle
                      ? 'Business site'
                      : 'Service category'
                    : col.label
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={col.align === 'right' ? 'is-num' : ''}
                    aria-sort={
                      isSortable && sortKey === col.key
                        ? sortDir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        className="cr-sort-btn"
                        onClick={() => handleSort(col.key)}
                      >
                        <span>{label}</span>
                        <SortIcon active={sortKey === col.key} dir={sortDir} />
                      </button>
                    ) : (
                      label
                    )}
                  </th>
                )
              })}
              {hasOther && <th scope="col" className="is-num">Other</th>}
            </tr>
          </thead>

          <tbody>
            {sortedRows.map((row) => {
              const isOpen = expandedId === row.id
              return (
                <Fragment key={row.id}>
                  <tr
                    className={'cr-table-row' + (isOpen ? ' is-expanded' : '')}
                    onClick={() => setExpandedId((prev) => (prev === row.id ? '' : row.id))}
                  >
                    <td>
                      <div className="cr-cat-cell">
                        {mode === 'site' && showModeToggle ? (
                          <span className="cr-site-thumb" aria-hidden="true">
                            <MapPin size={17} />
                          </span>
                        ) : (
                          <span className="cr-svc-thumb" aria-hidden="true">
                            <ServiceThumbnail
                              serviceId={row.serviceId}
                              size={32}
                              className="cr-svc-img"
                              fallbackClassName="cr-svc-fallback"
                            />
                          </span>
                        )}
                        <div className="min-w-0">
                          <strong>{row.name}</strong>
                          {row.subtitle && <small className="tabular-nums">{row.subtitle}</small>}
                        </div>
                        <ChevronDown size={14} className="cr-row-chev" aria-hidden="true" />
                      </div>
                    </td>
                    <td className="is-num tabular-nums font-semibold">{row.total}</td>
                    <td className="is-num tabular-nums">{row.completed}</td>
                    <td className="is-num tabular-nums">{row.active}</td>
                    <td className="is-num tabular-nums">{row.cancelled}</td>
                    <td className="is-num">
                      <div className="cr-rate-cell">
                        <span className="tabular-nums font-semibold">
                          {row.completionRate.toFixed(1)}%
                        </span>
                        <span className="cr-rate-bar" aria-hidden="true">
                          <span
                            className="cr-rate-fill"
                            style={{ '--cr-rate': `${Math.min(100, row.completionRate)}%` }}
                          />
                        </span>
                      </div>
                    </td>
                    {hasOther && <td className="is-num tabular-nums">{row.other || 0}</td>}
                  </tr>

                  {isOpen && (
                    <tr className="cr-expand-row">
                      <td colSpan={hasOther ? 7 : 6}>
                        <div className="cr-expand-grid">
                          <div>
                            <span>Avg resolution time</span>
                            <strong className="tabular-nums">
                              {formatResolutionDuration(row.avgResolutionHours)}
                              {row.resolutionSampleCount > 0 &&
                                ` (${row.resolutionSampleCount} completed)`}
                            </strong>
                          </div>
                          {mode !== 'site' && (
                            <>
                              <div>
                                <span>In progress / assigned / accepted</span>
                                <strong className="tabular-nums">{row.inFlight ?? 0}</strong>
                              </div>
                              <div>
                                <span>Requested / under review</span>
                                <strong className="tabular-nums">{row.pending ?? 0}</strong>
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>

          <tfoot>
            <tr className="cr-totals-row">
              <td>Total (aggregate)</td>
              <td className="is-num tabular-nums">{totals.total}</td>
              <td className="is-num tabular-nums">{totals.completed}</td>
              <td className="is-num tabular-nums">{totals.active}</td>
              <td className="is-num tabular-nums">{totals.cancelled}</td>
              <td className="is-num tabular-nums">{totals.completionRate.toFixed(1)}%</td>
              {hasOther && <td className="is-num tabular-nums">{totals.other}</td>}
            </tr>
          </tfoot>
        </table>

        {/* Mobile Stacked Cards */}
        <div className="cr-mobile-list">
          {sortedRows.map((row) => (
            <div key={row.id} className="cr-mob-row">
              <div className="cr-mob-top">
                <div className="cr-cat-cell">
                  {mode === 'site' && showModeToggle ? (
                    <span className="cr-site-thumb" aria-hidden="true">
                      <MapPin size={16} />
                    </span>
                  ) : (
                    <span className="cr-svc-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={row.serviceId}
                        size={30}
                        className="cr-svc-img"
                        fallbackClassName="cr-svc-fallback"
                      />
                    </span>
                  )}
                  <div className="min-w-0">
                    <strong>{row.name}</strong>
                    {row.subtitle && <small className="tabular-nums">{row.subtitle}</small>}
                  </div>
                </div>
                <strong className="tabular-nums cr-mob-rate">
                  {row.completionRate.toFixed(1)}%
                </strong>
              </div>

              <span className="cr-rate-bar is-full" aria-hidden="true">
                <span
                  className="cr-rate-fill"
                  style={{ '--cr-rate': `${Math.min(100, row.completionRate)}%` }}
                />
              </span>

              <div className="cr-mob-stats tabular-nums">
                <span>Total: <b>{row.total}</b></span>
                <span>Completed: <b>{row.completed}</b></span>
                <span>Active: <b>{row.active}</b></span>
                <span>Cancelled: <b>{row.cancelled}</b></span>
                {hasOther && <span>Other: <b>{row.other || 0}</b></span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
