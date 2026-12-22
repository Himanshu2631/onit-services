import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Info, Target } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  AT_RISK_OPTIONS,
  computeTatSummary,
  DEFAULT_AT_RISK_RATIO,
  DEFAULT_TAT_TARGETS,
  enrichTatRows,
  filterAndSortTatRows,
} from '../../../utils/oemTat'
import OemTicketDrawer from '../OemTicketDrawer'
import TATSummaryCards from './TATSummaryCards'
import TicketHealthPanel from './TicketHealthPanel'
import ResolutionTargets from './ResolutionTargets'
import TATFilters from './TATFilters'
import TATMonitoringTable from './TATMonitoringTable'
import TATDetailsDrawer from './TATDetailsDrawer'
import './oemTat.css'

const PAGE_SIZE = 10

export default function OEMTATMonitoring({
  jobs = [],
  products = [],
  partsUsage = [],
  invoices = [],
  selectedCategory = 'all',
}) {
  const { state } = usePlatform()
  const [searchParams] = useSearchParams()
  const initialParam = searchParams.get('filter') || 'all'

  const [now, setNow] = useState(() => Date.now())
  const [atRiskRatio, setAtRiskRatio] = useState(DEFAULT_AT_RISK_RATIO)
  const [scopeTab, setScopeTab] = useState(
    initialParam === 'resolved_within_target' || initialParam === 'resolved_late'
      ? 'completed'
      : 'active',
  )
  const [stateFilter, setStateFilter] = useState(initialParam)
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [modelFilter, setModelFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('urgency')
  const [page, setPage] = useState(1)
  const [showInfo, setShowInfo] = useState(false)
  const [targetsHighlight, setTargetsHighlight] = useState(false)

  const [selectedRowId, setSelectedRowId] = useState('')
  const [ticketJob, setTicketJob] = useState(null)
  const lastTriggerRef = useRef(null)
  const targetsRef = useRef(null)

  // Refresh active elapsed durations once per minute; pause when tab is hidden
  useEffect(() => {
    let intervalId = null
    const start = () => {
      if (intervalId !== null) return
      intervalId = window.setInterval(() => {
        if (!document.hidden) setNow(Date.now())
      }, 60000)
    }
    const stop = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId)
        intervalId = null
      }
    }
    const onVisibility = () => {
      if (document.hidden) {
        stop()
      } else {
        setNow(Date.now())
        start()
      }
    }

    if (!document.hidden) start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const availableModels = useMemo(() => {
    const active = (Array.isArray(products) ? products : []).filter((p) => p && !p.archived)
    if (!selectedCategory || selectedCategory === 'all') return active
    return active.filter((p) => p.serviceId === selectedCategory)
  }, [products, selectedCategory])

  useEffect(() => {
    if (modelFilter !== 'all' && !availableModels.some((m) => m.id === modelFilter)) {
      setModelFilter('all')
    }
  }, [availableModels, modelFilter])

  const enrichedRows = useMemo(
    () =>
      enrichTatRows({
        jobs,
        products,
        providers: state.serviceProviders,
        partsUsage,
        now,
        targets: DEFAULT_TAT_TARGETS,
        atRiskRatio,
      }),
    [jobs, products, state.serviceProviders, partsUsage, now, atRiskRatio],
  )

  const summary = useMemo(
    () => computeTatSummary(enrichedRows, jobs, now, DEFAULT_TAT_TARGETS),
    [enrichedRows, jobs, now],
  )

  const filteredRows = useMemo(
    () =>
      filterAndSortTatRows(enrichedRows, {
        scopeTab,
        stateFilter,
        priorityFilter,
        modelFilter,
        search,
        sortBy,
      }),
    [enrichedRows, scopeTab, stateFilter, priorityFilter, modelFilter, search, sortBy],
  )

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const selectedRow = selectedRowId
    ? enrichedRows.find((r) => r.id === selectedRowId) || null
    : null

  const isFiltered =
    stateFilter !== 'all' ||
    priorityFilter !== 'all' ||
    modelFilter !== 'all' ||
    Boolean(search.trim())

  function handleSelectCard(key) {
    if (stateFilter === key) {
      setStateFilter('all')
      setPage(1)
      return
    }
    setStateFilter(key)
    if (key === 'resolved_within_target') {
      setScopeTab('completed')
    } else {
      setScopeTab('active')
    }
    setPage(1)
  }

  function handleReviewOverdue() {
    setScopeTab('active')
    setStateFilter('overdue')
    setSortBy('most_overdue')
    setPage(1)
  }

  function handleViewTargets() {
    if (targetsRef.current) {
      targetsRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
      targetsRef.current.focus({ preventScroll: true })
      setTargetsHighlight(true)
      window.setTimeout(() => setTargetsHighlight(false), 1600)
    }
  }

  function handleClearFilters() {
    setStateFilter('all')
    setPriorityFilter('all')
    setModelFilter('all')
    setSearch('')
    setSortBy('urgency')
    setPage(1)
  }

  function handleOpenDrawer(row, triggerEl) {
    lastTriggerRef.current = triggerEl || null
    setSelectedRowId(row.id)
  }

  function handleCloseDrawer() {
    setSelectedRowId('')
    window.requestAnimationFrame(() => lastTriggerRef.current?.focus?.())
  }

  return (
    <div className="oem-tat">
      {/* 1. Page Header */}
      <header className="otat-page-head">
        <div className="otat-head-copy">
          <div className="otat-title-row">
            <h1 className="otat-page-title">TAT Monitoring</h1>
            <button
              type="button"
              className="otat-info-btn"
              aria-expanded={showInfo}
              aria-label="About turnaround calculations"
              title="About turnaround calculations"
              onClick={() => setShowInfo((v) => !v)}
            >
              <Info size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="otat-page-subtitle">
            Track turnaround times, identify delayed tickets and monitor service performance.
          </p>
        </div>

        <div className="otat-head-controls">
          <label className="otat-threshold-wrap">
            <span>At-risk threshold:</span>
            <select
              className="otat-threshold-select"
              value={atRiskRatio}
              onChange={(e) => {
                setAtRiskRatio(Number(e.target.value))
                setPage(1)
              }}
            >
              {AT_RISK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="otat-targets-btn"
            onClick={handleViewTargets}
          >
            <Target size={14} aria-hidden="true" />
            <span>View targets</span>
          </button>
        </div>
      </header>

      {showInfo && (
        <div className="otat-info-banner" role="note">
          <Info size={15} aria-hidden="true" />
          <p>
            Tickets enter the at-risk state when their remaining time falls within the selected
            percentage of their target. Active elapsed times refresh once per minute while this
            tab is visible. Completed tickets freeze permanently at their completion timestamp and
            cancelled tickets are excluded.
          </p>
        </div>
      )}

      {/* 2. Interactive Performance Cards */}
      <TATSummaryCards
        summary={summary}
        activeStateFilter={stateFilter}
        onSelectCard={handleSelectCard}
      />

      {/* 3 & 4. Compact Two-Column Analytical Panels (60% / 40%) */}
      <div className="otat-analytics-grid">
        <TicketHealthPanel
          summary={summary}
          activeStateFilter={stateFilter}
          onSelectSegment={(key) => {
            setScopeTab('active')
            setStateFilter((prev) => (prev === key ? 'all' : key))
            setPage(1)
          }}
          onReviewOverdue={handleReviewOverdue}
        />
        <ResolutionTargets ref={targetsRef} highlighted={targetsHighlight} />
      </div>

      {/* 5. Monitoring Toolbar */}
      <TATFilters
        summary={summary}
        models={availableModels}
        scopeTab={scopeTab}
        stateFilter={stateFilter}
        priorityFilter={priorityFilter}
        modelFilter={modelFilter}
        search={search}
        sortBy={sortBy}
        isFiltered={isFiltered}
        onScopeTabChange={(tab) => {
          setScopeTab(tab)
          setStateFilter('all')
          setPage(1)
        }}
        onStateChange={(val) => {
          setStateFilter(val)
          if (val === 'resolved_within_target' || val === 'resolved_late') {
            setScopeTab('completed')
          }
          setPage(1)
        }}
        onPriorityChange={(val) => {
          setPriorityFilter(val)
          setPage(1)
        }}
        onModelChange={(val) => {
          setModelFilter(val)
          setPage(1)
        }}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        onSortChange={setSortBy}
        onClearFilters={handleClearFilters}
      />

      {/* 6. Compact Monitoring Table / Mobile Cards */}
      <TATMonitoringTable
        rows={pageRows}
        totalCount={filteredRows.length}
        page={safePage}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        onSelectRow={handleOpenDrawer}
      />

      {/* 7. Turnaround Details Drawer */}
      <TATDetailsDrawer
        row={selectedRow}
        onClose={handleCloseDrawer}
        onViewTicket={(job) => {
          setSelectedRowId('')
          setTicketJob(job)
        }}
      />

      {/* Existing OEM Ticket Drawer for View service ticket action */}
      <OemTicketDrawer
        job={ticketJob}
        products={products}
        partsUsage={partsUsage}
        invoices={invoices}
        onClose={() => setTicketJob(null)}
      />
    </div>
  )
}
