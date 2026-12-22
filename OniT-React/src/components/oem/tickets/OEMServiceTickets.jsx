import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Columns3,
  Download,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { usePlatform } from '../../../context/AppContext'
import {
  computeTicketSummary,
  enrichOemTickets,
  filterAndSortOemTickets,
  TICKET_STATUS_META,
} from '../../../utils/oemTickets'
import { VALID_OEM_SERVICE_TYPES } from '../../../utils/oemAnalytics'
import { toCsv, triggerCsvDownload, VALID_PRIORITIES } from '../../../utils/csv'
import TicketSummaryCards from './TicketSummaryCards'
import TicketTable from './TicketTable'
import TicketBoard from './TicketBoard'
import TicketDetailsDrawer from './TicketDetailsDrawer'
import './oemTickets.css'

export default function OEMServiceTickets({
  jobs = [],
  products = [],
  partsUsage = [],
  invoices = [],
  selectedCategory = 'all',
}) {
  const { state } = usePlatform()
  const [searchParams] = useSearchParams()
  const lastTriggerRef = useRef(null)

  const initialStatus = searchParams.get('status')
  const [viewMode, setViewMode] = useState('list')
  const [quickFilter, setQuickFilter] = useState(
    initialStatus === 'active' ? 'all' : 'all',
  )
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(
    initialStatus && initialStatus !== 'active' ? initialStatus : 'all',
  )
  const [warrantyFilter, setWarrantyFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [tatFilter, setTatFilter] = useState('all')
  const [modelFilter, setModelFilter] = useState('all')
  const [serviceTypeFilter, setServiceTypeFilter] = useState('all')
  const [assignmentFilter, setAssignmentFilter] = useState('all')
  const [dateRange, setDateRange] = useState('all')
  const [sortBy, setSortBy] = useState('attention')
  const [moreOpen, setMoreOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [drawerState, setDrawerState] = useState({ id: '', tab: 'overview' })

  const availableModels = useMemo(() => {
    const active = products.filter((p) => !p.archived)
    if (!selectedCategory || selectedCategory === 'all') return active
    return active.filter((p) => p.serviceId === selectedCategory)
  }, [products, selectedCategory])

  useEffect(() => {
    if (modelFilter !== 'all' && !availableModels.some((m) => m.id === modelFilter)) {
      setModelFilter('all')
    }
  }, [availableModels, modelFilter])

  const enrichedAll = useMemo(
    () =>
      enrichOemTickets({
        jobs,
        products,
        providers: state.serviceProviders,
        partsUsage,
        invoices,
        selectedCategory,
      }),
    [jobs, products, state.serviceProviders, partsUsage, invoices, selectedCategory],
  )

  const summary = useMemo(() => computeTicketSummary(enrichedAll), [enrichedAll])

  const filtered = useMemo(
    () =>
      filterAndSortOemTickets(enrichedAll, {
        quickFilter,
        search,
        statusFilter,
        warrantyFilter,
        priorityFilter,
        tatFilter,
        modelFilter,
        serviceTypeFilter,
        assignmentFilter,
        dateRange,
        sortBy,
      }),
    [
      enrichedAll,
      quickFilter,
      search,
      statusFilter,
      warrantyFilter,
      priorityFilter,
      tatFilter,
      modelFilter,
      serviceTypeFilter,
      assignmentFilter,
      dateRange,
      sortBy,
    ],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const activeRow = drawerState.id
    ? enrichedAll.find((r) => r.id === drawerState.id) || null
    : null

  const activeChips = useMemo(() => {
    const chips = []
    if (quickFilter !== 'all') chips.push({ key: 'quick', label: quickFilter.replace('_', ' '), clear: () => setQuickFilter('all') })
    if (statusFilter !== 'all') chips.push({ key: 'status', label: statusFilter.replace('_', ' '), clear: () => setStatusFilter('all') })
    if (warrantyFilter !== 'all') chips.push({ key: 'wty', label: warrantyFilter.replace('_', ' '), clear: () => setWarrantyFilter('all') })
    if (priorityFilter !== 'all') chips.push({ key: 'prio', label: priorityFilter, clear: () => setPriorityFilter('all') })
    if (tatFilter !== 'all') chips.push({ key: 'tat', label: tatFilter.replaceAll('_', ' '), clear: () => setTatFilter('all') })
    if (modelFilter !== 'all') {
      const m = products.find((p) => p.id === modelFilter)
      chips.push({ key: 'model', label: m?.sku || 'Model', clear: () => setModelFilter('all') })
    }
    if (serviceTypeFilter !== 'all') chips.push({ key: 'type', label: serviceTypeFilter, clear: () => setServiceTypeFilter('all') })
    if (assignmentFilter !== 'all') chips.push({ key: 'assign', label: assignmentFilter, clear: () => setAssignmentFilter('all') })
    if (dateRange !== 'all') chips.push({ key: 'date', label: `Last ${dateRange}`, clear: () => setDateRange('all') })
    return chips
  }, [quickFilter, statusFilter, warrantyFilter, priorityFilter, tatFilter, modelFilter, products, serviceTypeFilter, assignmentFilter, dateRange])

  const isFiltered = activeChips.length > 0 || Boolean(search.trim())

  function handleClearAll() {
    setQuickFilter('all')
    setSearch('')
    setStatusFilter('all')
    setWarrantyFilter('all')
    setPriorityFilter('all')
    setTatFilter('all')
    setModelFilter('all')
    setServiceTypeFilter('all')
    setAssignmentFilter('all')
    setDateRange('all')
    setSortBy('attention')
    setPage(1)
  }

  function handleExportCsv() {
    const todaySlug = new Date().toISOString().slice(0, 10)
    const headers = [
      'Ticket Reference',
      'Model / SKU',
      'Serial Number',
      'Service Type',
      'Location',
      'PIN Code',
      'Warranty Status',
      'Technician',
      'Turnaround Time',
      'Priority',
      'Status',
    ]
    const rows = filtered.map((r) => [
      r.job.ref,
      r.productSku || r.categoryName,
      r.job.serialNumber || '',
      r.serviceType,
      r.job.siteLabel || '',
      r.job.pincode,
      r.warrantyLabel,
      r.providerName || 'Awaiting assignment',
      r.tatBadge.text,
      r.priority,
      r.statusLabel,
    ])
    triggerCsvDownload(`onit-oem-tickets-${todaySlug}.csv`, toCsv(headers, rows))
  }

  return (
    <div className="oem-tickets">
      {/* 1. Page Header */}
      <header className="otk-page-head">
        <div>
          <h1 className="otk-page-title">Service Tickets</h1>
          <p className="otk-page-subtitle">
            Manage after-sales requests, monitor service progress and track product support across
            your portfolio.
          </p>
        </div>

        <button
          type="button"
          className="otk-export-btn"
          disabled={filtered.length === 0}
          onClick={handleExportCsv}
        >
          <Download size={15} aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </header>

      {/* 2. Interactive Summary Cards */}
      <TicketSummaryCards
        summary={summary}
        quickFilter={quickFilter}
        onSelect={(key) => {
          setQuickFilter(key)
          setPage(1)
        }}
      />

      {/* Compact Urgent Attention Notice */}
      {summary.urgentAttention > 0 && quickFilter !== 'urgent_attention' && (
        <div className="otk-attention-bar" role="status">
          <div className="otk-att-left">
            <AlertCircle size={16} aria-hidden="true" />
            <span className="tabular-nums">
              <strong>
                {summary.urgentAttention} urgent{' '}
                {summary.urgentAttention === 1 ? 'ticket requires' : 'tickets require'} attention
              </strong>{' '}
              (overdue or awaiting assignment).
            </span>
          </div>
          <button
            type="button"
            className="otk-att-btn"
            onClick={() => {
              setQuickFilter('urgent_attention')
              setPage(1)
            }}
          >
            Review tickets →
          </button>
        </div>
      )}

      {/* 3. Search, Filters & List/Board Switcher */}
      <section className="otk-toolbar-card" aria-label="Ticket filters">
        <div className="otk-top-row">
          <div className="otk-search-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="otk-search-input"
              placeholder="Search ticket, model, serial number or technician"
              aria-label="Search ticket, model, serial number or technician"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
            {search && (
              <button
                type="button"
                className="otk-search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setSearch('')
                  setPage(1)
                }}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="otk-view-switch" role="tablist" aria-label="View mode">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              className={'otk-view-seg' + (viewMode === 'list' ? ' is-active' : '')}
              onClick={() => setViewMode('list')}
            >
              <List size={15} aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'board'}
              className={'otk-view-seg' + (viewMode === 'board' ? ' is-active' : '')}
              onClick={() => setViewMode('board')}
            >
              <Columns3 size={15} aria-hidden="true" />
              <span>Board</span>
            </button>
          </div>
        </div>

        <div className="otk-filters-row">
          <select className="otk-select" aria-label="Filter by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="all">All statuses</option>
            {TICKET_STATUS_META.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>

          <select className="otk-select" aria-label="Filter by warranty" value={warrantyFilter} onChange={(e) => { setWarrantyFilter(e.target.value); setPage(1) }}>
            <option value="all">All warranty</option>
            <option value="in_warranty">In warranty</option>
            <option value="out_of_warranty">Expired / Non-warranty</option>
            <option value="pending_verification">Pending verification</option>
          </select>

          <select className="otk-select" aria-label="Filter by priority" value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1) }}>
            <option value="all">All priorities</option>
            {VALID_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>

          <select className="otk-select" aria-label="Filter by TAT status" value={tatFilter} onChange={(e) => { setTatFilter(e.target.value); setPage(1) }}>
            <option value="all">All TAT</option>
            <option value="overdue">Overdue</option>
            <option value="at_risk">At risk</option>
            <option value="on_track">On track</option>
            <option value="resolved_within_target">Resolved on time</option>
            <option value="resolved_late">Resolved late</option>
          </select>

          <select className="otk-select" aria-label="Sort tickets" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="attention">Requires attention</option>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="priority">Highest priority</option>
            <option value="most_overdue">Most overdue</option>
            <option value="nearest_deadline">Nearest deadline</option>
          </select>

          <button
            type="button"
            className="otk-more-btn"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((v) => !v)}
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
            <span>More filters</span>
          </button>

          {isFiltered && (
            <button type="button" className="otk-clear-btn" onClick={handleClearAll}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>

        {moreOpen && (
          <div className="otk-more-row">
            <select className="otk-select" aria-label="Filter by model" value={modelFilter} onChange={(e) => { setModelFilter(e.target.value); setPage(1) }}>
              <option value="all">All product models</option>
              {availableModels.map((p) => <option key={p.id} value={p.id}>{p.sku || p.name}</option>)}
            </select>
            <select className="otk-select" aria-label="Filter by service type" value={serviceTypeFilter} onChange={(e) => { setServiceTypeFilter(e.target.value); setPage(1) }}>
              <option value="all">All service types</option>
              {VALID_OEM_SERVICE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select className="otk-select" aria-label="Filter by assignment" value={assignmentFilter} onChange={(e) => { setAssignmentFilter(e.target.value); setPage(1) }}>
              <option value="all">All assignments</option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">Unassigned</option>
            </select>
            <select className="otk-select" aria-label="Filter by date range" value={dateRange} onChange={(e) => { setDateRange(e.target.value); setPage(1) }}>
              <option value="all">All dates</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </div>
        )}

        {activeChips.length > 0 && (
          <div className="otk-chips">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                className="otk-chip"
                onClick={() => {
                  chip.clear()
                  setPage(1)
                }}
              >
                <span>{chip.label}</span>
                <X size={12} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </section>

      <p className="otk-count-line tabular-nums">
        Showing {filtered.length} of {enrichedAll.length} tickets
      </p>

      {/* 4. List View / Board View */}
      {viewMode === 'list' ? (
        <TicketTable
          rows={pageRows}
          totalCount={filtered.length}
          page={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
          onSelectRow={(row, tab, el) => {
            lastTriggerRef.current = el || null
            setDrawerState({ id: row.id, tab: tab || 'overview' })
          }}
        />
      ) : (
        <TicketBoard
          rows={filtered}
          onSelectRow={(row, tab, el) => {
            lastTriggerRef.current = el || null
            setDrawerState({ id: row.id, tab: tab || 'overview' })
          }}
        />
      )}

      {/* 5. Unified 4-Tab Ticket Details Drawer */}
      <TicketDetailsDrawer
        row={activeRow}
        initialTab={drawerState.tab}
        onClose={() => {
          setDrawerState({ id: '', tab: 'overview' })
          window.requestAnimationFrame(() => lastTriggerRef.current?.focus?.())
        }}
      />
    </div>
  )
}
