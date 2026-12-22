import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
  Search,
  Wrench,
  X,
} from 'lucide-react'
import {
  computeOemPerformanceTotals,
  formatMisTatHours,
  sortOemPerformanceRows,
} from '../../../utils/oemReports'
import { computeTicketTat, classifyOemWarranty, WARRANTY_LABELS } from '../../../utils/oemAnalytics'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { StatusBadge } from '../../common/DashboardUI'

const MODES = [
  { id: 'product', label: 'By product model' },
  { id: 'category', label: 'By category' },
  { id: 'service_type', label: 'By service type' },
]

function SortIcon({ active, dir }) {
  if (!active) return <ArrowUpDown size={13} className="mis-sort-icon" aria-hidden="true" />
  return dir === 'asc' ? (
    <ArrowUp size={13} className="mis-sort-icon is-active" aria-hidden="true" />
  ) : (
    <ArrowDown size={13} className="mis-sort-icon is-active" aria-hidden="true" />
  )
}

function RowTicketsDrawer({ row, onClose }) {
  const titleId = useId()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!row) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [row, onClose])

  if (!row) return null

  return (
    <div className="mis-drawer-layer no-print" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="mis-drawer-backdrop"
        aria-label="Close ticket breakdown"
        onClick={onClose}
      />
      <aside className="mis-drawer-panel">
        <header className="mis-drawer-head">
          <div className="min-w-0">
            <h3 id={titleId} className="mis-drawer-title">
              {row.name}
            </h3>
            <p className="mis-drawer-sub tabular-nums">
              {row.subtitle} · {row.total} {row.total === 1 ? 'ticket' : 'tickets'}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="mis-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="mis-drawer-body">
          <div className="mis-drawer-summary">
            <div>
              <span>Completed</span>
              <strong className="tabular-nums">{row.completed}</strong>
            </div>
            <div>
              <span>In warranty</span>
              <strong className="tabular-nums">{row.warrantyCount}</strong>
            </div>
            <div>
              <span>Avg TAT</span>
              <strong className="tabular-nums">{formatMisTatHours(row.avgTatHours)}</strong>
            </div>
            <div>
              <span>Completion</span>
              <strong className="tabular-nums">
                {row.completionRate !== null ? `${Math.round(row.completionRate)}%` : '—'}
              </strong>
            </div>
          </div>

          <ul className="mis-drawer-list">
            {(row.jobs || []).map((job) => {
              const tat = computeTicketTat(job)
              const wty = classifyOemWarranty(job)
              return (
                <li key={job.id} className="mis-drawer-ticket">
                  <div className="mis-drawer-ticket-top">
                    <strong className="tabular-nums">#{job.ref}</strong>
                    <StatusBadge status={job.status} />
                  </div>
                  <div className="mis-drawer-ticket-meta">
                    <span>{job.serviceType || 'Repair'}</span>
                    <span>·</span>
                    <span>{WARRANTY_LABELS[wty]}</span>
                    {job.serialNumber && (
                      <>
                        <span>·</span>
                        <span className="tabular-nums">{job.serialNumber}</span>
                      </>
                    )}
                  </div>
                  <small className="mis-drawer-ticket-tat tabular-nums">
                    TAT: {tat.label}
                    {tat.elapsedHours !== null ? ` (${formatMisTatHours(tat.elapsedHours)})` : ''}
                  </small>
                </li>
              )
            })}
          </ul>
        </div>
      </aside>
    </div>
  )
}

export default function ProductPerformanceTable({
  rows = [],
  mode = 'product',
  onModeChange,
}) {
  const [sortKey, setSortKey] = useState('total')
  const [sortDir, setSortDir] = useState('desc')
  const [search, setSearch] = useState('')
  const [selectedRow, setSelectedRow] = useState(null)

  const searchedRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.sku || '').toLowerCase().includes(q) ||
        (r.subtitle || '').toLowerCase().includes(q),
    )
  }, [rows, search])

  const sortedRows = useMemo(
    () => sortOemPerformanceRows(searchedRows, sortKey, sortDir),
    [searchedRows, sortKey, sortDir],
  )
  const totals = useMemo(() => computeOemPerformanceTotals(sortedRows), [sortedRows])

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortKey(key)
      setSortDir(key === 'name' ? 'asc' : 'desc')
    }
  }

  const entityColLabel =
    mode === 'product'
      ? 'Product model'
      : mode === 'category'
        ? 'Product category'
        : 'Service type'

  return (
    <section className="mis-perf-section" aria-labelledby="mis-perf-heading">
      <div className="mis-perf-head">
        <div>
          <h2 id="mis-perf-heading" className="mis-section-title">
            Performance breakdown
          </h2>
          <p className="mis-section-sub">
            Compare service activity across products, categories and service types.
            Ticket volume reflects demand, not defect or failure rate.
          </p>
        </div>

        <div className="mis-seg no-print" role="tablist" aria-label="Performance breakdown view">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              className={'mis-seg-btn' + (mode === m.id ? ' is-active' : '')}
              onClick={() => {
                onModeChange(m.id)
                setSearch('')
                setSelectedRow(null)
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search bar */}
      <div className="mis-perf-toolbar no-print">
        <div className="mis-search-wrap">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            className="mis-search-input"
            placeholder={
              mode === 'product'
                ? 'Search product models or SKU...'
                : mode === 'category'
                  ? 'Search categories...'
                  : 'Search service types...'
            }
            aria-label="Search performance breakdown"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="mis-search-clear"
              aria-label="Clear search"
              onClick={() => setSearch('')}
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>
        <span className="mis-perf-count tabular-nums">
          {sortedRows.length} {sortedRows.length === 1 ? 'row' : 'rows'}
        </span>
      </div>

      {sortedRows.length === 0 ? (
        <div className="mis-inline-empty">
          No matching records for &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <div className="mis-table-wrap">
            <table className="mis-table">
              <thead>
                <tr>
                  <th scope="col">
                    <button
                      type="button"
                      className="mis-th-btn"
                      onClick={() => handleSort('name')}
                    >
                      <span>{entityColLabel}</span>
                      <SortIcon active={sortKey === 'name'} dir={sortDir} />
                    </button>
                  </th>
                  <th scope="col" className="is-num">
                    <button
                      type="button"
                      className="mis-th-btn is-right"
                      onClick={() => handleSort('total')}
                    >
                      <span>Total tickets</span>
                      <SortIcon active={sortKey === 'total'} dir={sortDir} />
                    </button>
                  </th>
                  <th scope="col" className="is-num">Completed</th>
                  <th scope="col" className="is-num">
                    <button
                      type="button"
                      className="mis-th-btn is-right"
                      onClick={() => handleSort('warrantyCount')}
                    >
                      <span>Warranty</span>
                      <SortIcon active={sortKey === 'warrantyCount'} dir={sortDir} />
                    </button>
                  </th>
                  <th scope="col" className="is-num">
                    <button
                      type="button"
                      className="mis-th-btn is-right"
                      onClick={() => handleSort('avgTatHours')}
                    >
                      <span>Avg TAT</span>
                      <SortIcon active={sortKey === 'avgTatHours'} dir={sortDir} />
                    </button>
                  </th>
                  <th scope="col" className="is-rate">
                    <button
                      type="button"
                      className="mis-th-btn is-right"
                      onClick={() => handleSort('completionRate')}
                    >
                      <span>Completion rate</span>
                      <SortIcon active={sortKey === 'completionRate'} dir={sortDir} />
                    </button>
                  </th>
                  <th scope="col" className="is-action no-print">
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedRows.map((row) => {
                  const pct = row.completionRate !== null ? Math.round(row.completionRate) : null
                  return (
                    <tr
                      key={row.id}
                      className="mis-table-row"
                      onClick={() => setSelectedRow(row)}
                    >
                      <td>
                        <div className="mis-entity-cell">
                          <span className="mis-entity-thumb" aria-hidden="true">
                            {row.serviceId ? (
                              <ServiceThumbnail
                                serviceId={row.serviceId}
                                size={28}
                                className="mis-entity-img"
                                fallbackClassName="mis-entity-fallback"
                              />
                            ) : (
                              <Wrench size={15} className="text-brand" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <strong className="mis-entity-name">{row.name}</strong>
                            <small className="mis-entity-sub">{row.subtitle}</small>
                          </div>
                        </div>
                      </td>
                      <td className="is-num tabular-nums">
                        <strong>{row.total}</strong>
                      </td>
                      <td className="is-num tabular-nums">{row.completed}</td>
                      <td className="is-num tabular-nums">{row.warrantyCount}</td>
                      <td className="is-num tabular-nums">{formatMisTatHours(row.avgTatHours)}</td>
                      <td className="is-rate">
                        {pct !== null ? (
                          <div className="mis-rate-cell">
                            <div className="mis-rate-bar" aria-hidden="true">
                              <span style={{ width: `${pct}%` }} />
                            </div>
                            <strong className="tabular-nums">{pct}%</strong>
                          </div>
                        ) : (
                          <span className="mis-dash">—</span>
                        )}
                      </td>
                      <td className="is-action no-print">
                        <button
                          type="button"
                          className="mis-row-btn"
                          aria-label={`Inspect ${row.name} tickets`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedRow(row)
                          }}
                        >
                          <span>Details</span>
                          <ChevronRight size={14} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total (weighted)</th>
                  <td className="is-num tabular-nums">{totals.total}</td>
                  <td className="is-num tabular-nums">{totals.completed}</td>
                  <td className="is-num tabular-nums">{totals.warrantyCount}</td>
                  <td className="is-num tabular-nums">{formatMisTatHours(totals.avgTatHours)}</td>
                  <td className="is-rate tabular-nums">
                    {totals.completionRate !== null
                      ? `${Math.round(totals.completionRate)}%`
                      : '—'}
                  </td>
                  <td className="is-action no-print" />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Mobile compact cards */}
          <ul className="mis-mobile-perf-list no-print" aria-label="Performance rows">
            {sortedRows.map((row) => {
              const pct = row.completionRate !== null ? Math.round(row.completionRate) : null
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    className="mis-mobile-perf-card"
                    onClick={() => setSelectedRow(row)}
                  >
                    <div className="mis-mobile-perf-top">
                      <div className="mis-entity-cell">
                        <span className="mis-entity-thumb" aria-hidden="true">
                          {row.serviceId ? (
                            <ServiceThumbnail
                              serviceId={row.serviceId}
                              size={26}
                              className="mis-entity-img"
                              fallbackClassName="mis-entity-fallback"
                            />
                          ) : (
                            <Wrench size={14} className="text-brand" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <strong className="mis-entity-name">{row.name}</strong>
                          <small className="mis-entity-sub">{row.subtitle}</small>
                        </div>
                      </div>
                      <ChevronRight size={16} className="mis-mobile-chev" aria-hidden="true" />
                    </div>
                    <div className="mis-mobile-perf-stats tabular-nums">
                      <span><strong>{row.total}</strong> tickets</span>
                      <span><strong>{row.warrantyCount}</strong> warranty</span>
                      <span>TAT <strong>{formatMisTatHours(row.avgTatHours)}</strong></span>
                      <span>{pct !== null ? `${pct}%` : '—'} done</span>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <RowTicketsDrawer row={selectedRow} onClose={() => setSelectedRow(null)} />
    </section>
  )
}
