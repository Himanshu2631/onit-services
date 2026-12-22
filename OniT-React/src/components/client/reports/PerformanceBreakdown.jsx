import { Fragment, useMemo, useState } from 'react'
import {
  AirVent,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  LayoutGrid,
  MapPin,
  ShieldCheck,
  Truck,
  Wrench,
} from 'lucide-react'
import {
  SERVICE_PERFORMANCE_GROUPS,
  buildServiceGroupFilterCounts,
  computePerformanceTotals,
  formatPercentLabel,
  formatResolutionDuration,
  getServiceGroupMeta,
  groupServicePerformanceRows,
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

const GROUP_ICONS = {
  all: LayoutGrid,
  appliances: AirVent,
  maintenance: Wrench,
  security: ShieldCheck,
  logistics: Truck,
}

function SortIcon({ active, dir }) {
  if (!active) return <ArrowUpDown size={13} className="cr-sort-icon" aria-hidden="true" />
  return dir === 'asc' ? (
    <ArrowUp size={13} className="cr-sort-icon is-active" aria-hidden="true" />
  ) : (
    <ArrowDown size={13} className="cr-sort-icon is-active" aria-hidden="true" />
  )
}

function metricToneClass(val, tone) {
  if (!val) return 'cr-num-zero'
  return `cr-num-${tone}`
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
  const [groupFilter, setGroupFilter] = useState('all')
  const [isGlobalSort, setIsGlobalSort] = useState(false)
  const [collapsedGroups, setCollapsedGroups] = useState({})

  const isServiceView = !(mode === 'site' && showModeToggle)
  const groupCounts = useMemo(
    () => buildServiceGroupFilterCounts(serviceRows),
    [serviceRows],
  )
  const effectiveGroupFilter =
    groupFilter === 'all' || (groupCounts[groupFilter] || 0) > 0 ? groupFilter : 'all'

  const filteredServiceRows = useMemo(() => {
    if (effectiveGroupFilter === 'all') return serviceRows
    return serviceRows.filter((row) => getServiceGroupMeta(row.serviceId).id === effectiveGroupFilter)
  }, [serviceRows, effectiveGroupFilter])

  const activeRows = isServiceView ? filteredServiceRows : siteRows
  const hasOther = activeRows.some((r) => (r.other || 0) > 0)

  const sortedRows = useMemo(
    () => sortPerformanceRows(activeRows, sortKey, sortDir),
    [activeRows, sortKey, sortDir],
  )

  const groupedSections = useMemo(
    () => (isServiceView ? groupServicePerformanceRows(sortedRows) : []),
    [isServiceView, sortedRows],
  )

  const showGroupedHeaders =
    isServiceView && effectiveGroupFilter === 'all' && !isGlobalSort && groupedSections.length > 0

  const totals = useMemo(() => computePerformanceTotals(activeRows), [activeRows])

  function handleSort(key) {
    const nextDir = sortKey === key ? (sortDir === 'desc' ? 'asc' : 'desc') : key === 'name' ? 'asc' : 'desc'
    setSortKey(key)
    setSortDir(nextDir)
    if (isServiceView && effectiveGroupFilter === 'all') {
      setIsGlobalSort(true)
    }
  }

  function handleGroupChipClick(groupId) {
    setGroupFilter(groupId)
    setExpandedId('')
    if (groupId === 'all') {
      setIsGlobalSort(false)
      setSortKey('total')
      setSortDir('desc')
    }
  }

  function toggleGroupCollapse(groupId) {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }))
  }

  function renderDesktopRow(row) {
    const isOpen = expandedId === row.id
    const groupMeta = isServiceView ? getServiceGroupMeta(row.serviceId) : null
    const thumbStyle = groupMeta
      ? { background: groupMeta.bg, borderColor: `${groupMeta.accent}26` }
      : undefined

    return (
      <Fragment key={row.id}>
        <tr
          className={'cr-table-row' + (isOpen ? ' is-expanded' : '')}
          onClick={() => setExpandedId((prev) => (prev === row.id ? '' : row.id))}
        >
          <td>
            <div className="cr-cat-cell">
              {!isServiceView ? (
                <span className="cr-site-thumb" aria-hidden="true">
                  <MapPin size={18} />
                </span>
              ) : (
                <span className="cr-svc-thumb" style={thumbStyle} aria-hidden="true">
                  <ServiceThumbnail
                    serviceId={row.serviceId}
                    size={38}
                    className="cr-svc-img"
                    fallbackClassName="cr-svc-fallback"
                  />
                </span>
              )}
              <div className="min-w-0">
                <div className="cr-cat-name-row">
                  {groupMeta && (
                    <span
                      className="cr-cat-dot"
                      style={{ background: groupMeta.accent }}
                      aria-hidden="true"
                    />
                  )}
                  <strong>{row.name}</strong>
                </div>
                {row.subtitle && <small className="tabular-nums">{row.subtitle}</small>}
              </div>
              <ChevronDown size={15} className="cr-row-chev" aria-hidden="true" />
            </div>
          </td>
          <td className={'is-num tabular-nums cr-num-total' + (!row.total ? ' cr-num-zero' : '')}>
            {row.total}
          </td>
          <td className={'is-num tabular-nums ' + metricToneClass(row.completed, 'completed')}>
            {row.completed}
          </td>
          <td className={'is-num tabular-nums ' + metricToneClass(row.active, 'active')}>
            {row.active}
          </td>
          <td className={'is-num tabular-nums ' + metricToneClass(row.cancelled, 'cancelled')}>
            {row.cancelled}
          </td>
          <td className="is-num">
            <div className="cr-rate-cell">
              <span className="tabular-nums font-semibold cr-rate-pct">
                {formatPercentLabel(row.completionRate)}
              </span>
              <span className="cr-rate-bar" aria-hidden="true">
                <span
                  className="cr-rate-fill"
                  style={{ '--cr-rate': `${Math.min(100, row.completionRate)}%` }}
                />
              </span>
            </div>
          </td>
          {hasOther && (
            <td className={'is-num tabular-nums' + (!row.other ? ' cr-num-zero' : '')}>
              {row.other || 0}
            </td>
          )}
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
                {isServiceView && (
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
  }

  function renderMobileCard(row) {
    const groupMeta = isServiceView ? getServiceGroupMeta(row.serviceId) : null
    const isOpen = expandedId === row.id
    const thumbStyle = groupMeta
      ? { background: groupMeta.bg, borderColor: `${groupMeta.accent}26` }
      : undefined

    return (
      <div key={row.id} className="cr-mob-row">
        <button
          type="button"
          className="cr-mob-toggle"
          aria-expanded={isOpen}
          onClick={() => setExpandedId((prev) => (prev === row.id ? '' : row.id))}
        >
          <div className="cr-cat-cell min-w-0">
            {!isServiceView ? (
              <span className="cr-site-thumb" aria-hidden="true">
                <MapPin size={17} />
              </span>
            ) : (
              <span className="cr-svc-thumb" style={thumbStyle} aria-hidden="true">
                <ServiceThumbnail
                  serviceId={row.serviceId}
                  size={36}
                  className="cr-svc-img"
                  fallbackClassName="cr-svc-fallback"
                />
              </span>
            )}
            <div className="min-w-0 text-left">
              <div className="cr-cat-name-row">
                {groupMeta && (
                  <span
                    className="cr-cat-dot"
                    style={{ background: groupMeta.accent }}
                    aria-hidden="true"
                  />
                )}
                <strong className="truncate">{row.name}</strong>
              </div>
              {row.subtitle && <small className="tabular-nums">{row.subtitle}</small>}
            </div>
          </div>
          <div className="cr-mob-rate-wrap">
            <strong className="tabular-nums cr-mob-rate">
              {formatPercentLabel(row.completionRate)}
            </strong>
            <ChevronDown
              size={14}
              className={'cr-mob-chev' + (isOpen ? ' is-open' : '')}
              aria-hidden="true"
            />
          </div>
        </button>

        <span className="cr-rate-bar is-full" aria-hidden="true">
          <span
            className="cr-rate-fill"
            style={{ '--cr-rate': `${Math.min(100, row.completionRate)}%` }}
          />
        </span>

        <div className="cr-mob-stats tabular-nums">
          <span>Total: <b className={!row.total ? 'cr-num-zero' : ''}>{row.total}</b></span>
          <span>
            Completed: <b className={metricToneClass(row.completed, 'completed')}>{row.completed}</b>
          </span>
          <span>
            Active: <b className={metricToneClass(row.active, 'active')}>{row.active}</b>
          </span>
          <span>
            Cancelled: <b className={metricToneClass(row.cancelled, 'cancelled')}>{row.cancelled}</b>
          </span>
          {hasOther && <span>Other: <b>{row.other || 0}</b></span>}
        </div>

        {isOpen && (
          <div className="cr-mob-expand tabular-nums">
            <span>
              Avg resolution: <b>{formatResolutionDuration(row.avgResolutionHours)}</b>
            </span>
            {isServiceView && (
              <>
                <span>In flight: <b>{row.inFlight ?? 0}</b></span>
                <span>Pending: <b>{row.pending ?? 0}</b></span>
              </>
            )}
          </div>
        )}
      </div>
    )
  }

  const colCount = hasOther ? 7 : 6

  return (
    <section className="cr-perf-section" aria-labelledby="cr-perf-heading">
      <div className="cr-perf-head">
        <div>
          <h2 id="cr-perf-heading" className="cr-section-title">
            {!isServiceView ? 'Site performance' : 'Service performance'}
          </h2>
          <p className="cr-section-sub">
            {!isServiceView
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

      {/* Group filter chips — strictly for By service view */}
      {isServiceView && serviceRows.length > 0 && (
        <div className="cr-group-filters-row">
          <div className="cr-group-chips" role="tablist" aria-label="Filter by service group">
            {[
              { id: 'all', label: 'All services', count: groupCounts.all },
              ...SERVICE_PERFORMANCE_GROUPS.map((g) => ({
                id: g.id,
                label: g.chipLabel,
                count: groupCounts[g.id] || 0,
              })).filter((g) => g.count > 0),
            ].map((chip) => {
              const Icon = GROUP_ICONS[chip.id] || LayoutGrid
              const isSelected = effectiveGroupFilter === chip.id
              return (
                <button
                  key={chip.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={'cr-group-chip' + (isSelected ? ' is-active' : '')}
                  onClick={() => handleGroupChipClick(chip.id)}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{chip.label}</span>
                  <span className="cr-group-chip-count tabular-nums">({chip.count})</span>
                </button>
              )
            })}
          </div>

          {effectiveGroupFilter === 'all' && isGlobalSort && (
            <button
              type="button"
              className="cr-ungroup-reset"
              onClick={() => {
                setIsGlobalSort(false)
                setSortKey('total')
                setSortDir('desc')
              }}
            >
              Show grouped view
            </button>
          )}
        </div>
      )}

      <div className="cr-table-card">
        {/* Desktop Sortable Table */}
        <table className="cr-table">
          <thead>
            <tr>
              {SORTABLE_COLS.map((col) => {
                const isSortable = col.sortable !== false
                const label =
                  col.key === 'name'
                    ? !isServiceView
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
            {showGroupedHeaders
              ? groupedSections.map((group) => {
                  const Icon = GROUP_ICONS[group.id] || LayoutGrid
                  const isCollapsed = Boolean(collapsedGroups[group.id])
                  const svcWord = group.items.length === 1 ? 'service' : 'services'
                  const reqWord = group.summary.total === 1 ? 'request' : 'requests'

                  return (
                    <Fragment key={group.id}>
                      <tr className="cr-group-row">
                        <td colSpan={colCount} className="cr-group-cell">
                          <button
                            type="button"
                            className="cr-group-toggle"
                            style={{
                              '--cr-grp-accent': group.accent,
                              '--cr-grp-bg': group.bg,
                            }}
                            aria-expanded={!isCollapsed}
                            onClick={() => toggleGroupCollapse(group.id)}
                          >
                            <span className="cr-group-left">
                              <span className="cr-group-icon" aria-hidden="true">
                                <Icon size={15} />
                              </span>
                              <span className="cr-group-title">{group.label}</span>
                              <span className="cr-group-count tabular-nums">
                                {group.items.length} {svcWord}
                              </span>
                            </span>
                            <span className="cr-group-right">
                              <span className="cr-group-summary tabular-nums">
                                {group.summary.total} {reqWord} · {group.summary.completed} completed ·{' '}
                                {formatPercentLabel(group.summary.completionRate)} completion
                              </span>
                              <ChevronDown
                                size={15}
                                className={'cr-group-chev' + (!isCollapsed ? ' is-open' : '')}
                                aria-hidden="true"
                              />
                            </span>
                          </button>
                        </td>
                      </tr>
                      {!isCollapsed && group.items.map(renderDesktopRow)}
                    </Fragment>
                  )
                })
              : sortedRows.map(renderDesktopRow)}
          </tbody>

          <tfoot>
            <tr className="cr-totals-row">
              <td>
                {effectiveGroupFilter === 'all' || !isServiceView
                  ? 'Total (aggregate)'
                  : `Total (${SERVICE_PERFORMANCE_GROUPS.find((g) => g.id === effectiveGroupFilter)?.chipLabel || 'filtered'})`}
              </td>
              <td className="is-num tabular-nums">{totals.total}</td>
              <td className={'is-num tabular-nums ' + metricToneClass(totals.completed, 'completed')}>
                {totals.completed}
              </td>
              <td className={'is-num tabular-nums ' + metricToneClass(totals.active, 'active')}>
                {totals.active}
              </td>
              <td className={'is-num tabular-nums ' + metricToneClass(totals.cancelled, 'cancelled')}>
                {totals.cancelled}
              </td>
              <td className="is-num tabular-nums">{formatPercentLabel(totals.completionRate)}</td>
              {hasOther && <td className="is-num tabular-nums">{totals.other}</td>}
            </tr>
          </tfoot>
        </table>

        {/* Mobile Stacked Cards */}
        <div className="cr-mobile-list">
          {showGroupedHeaders
            ? groupedSections.map((group) => {
                const Icon = GROUP_ICONS[group.id] || LayoutGrid
                const isCollapsed = Boolean(collapsedGroups[group.id])
                const reqWord = group.summary.total === 1 ? 'request' : 'requests'
                return (
                  <div key={group.id} className="cr-mob-group">
                    <button
                      type="button"
                      className="cr-group-toggle cr-mob-group-toggle"
                      style={{
                        '--cr-grp-accent': group.accent,
                        '--cr-grp-bg': group.bg,
                      }}
                      aria-expanded={!isCollapsed}
                      onClick={() => toggleGroupCollapse(group.id)}
                    >
                      <span className="cr-group-left min-w-0">
                        <span className="cr-group-icon" aria-hidden="true">
                          <Icon size={14} />
                        </span>
                        <span className="min-w-0">
                          <span className="cr-group-title block truncate">{group.label}</span>
                          <span className="cr-group-summary block tabular-nums">
                            {group.summary.total} {reqWord} · {group.summary.completed} completed ·{' '}
                            {formatPercentLabel(group.summary.completionRate)}
                          </span>
                        </span>
                      </span>
                      <ChevronDown
                        size={15}
                        className={'cr-group-chev' + (!isCollapsed ? ' is-open' : '')}
                        aria-hidden="true"
                      />
                    </button>
                    {!isCollapsed && group.items.map(renderMobileCard)}
                  </div>
                )
              })
            : sortedRows.map(renderMobileCard)}
        </div>
      </div>
    </section>
  )
}
