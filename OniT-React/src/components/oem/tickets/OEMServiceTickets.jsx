import { useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Columns3,
  Download,
  List,
  Search,
  X,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { usePlatform } from '../../../context/AppContext'
import {
  computeTicketSummary,
  enrichOemTickets,
  filterAndSortOemTickets,
  getOemTabCounts,
  getStatusLabel,
} from '../../../utils/oemTickets'
import { toCsv, triggerCsvDownload } from '../../../utils/csv'
import TicketSummaryCards from './TicketSummaryCards'
import TicketTable from './TicketTable'
import TicketBoard from './TicketBoard'
import TicketDetailsDrawer from './TicketDetailsDrawer'
import './oemTickets.css'

const HISTORY_TABS = [
  { id: 'all', label: 'All tickets' },
  { id: 'active', label: 'Active' },
  { id: 'unassigned', label: 'Unassigned' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
]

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
  const initialPriority = searchParams.get('priority')

  const [viewMode, setViewMode] = useState('list')
  const [historyTab, setHistoryTab] = useState(
    initialStatus === 'active'
      ? 'active'
      : initialStatus === 'completed'
        ? 'completed'
        : initialStatus === 'cancelled'
          ? 'cancelled'
          : 'all',
  )
  const [quickFilter, setQuickFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [urlStatusFilter, setUrlStatusFilter] = useState(
    initialStatus && !['active', 'completed', 'cancelled', 'all'].includes(initialStatus)
      ? initialStatus
      : 'all',
  )
  const [urlPriorityFilter, setUrlPriorityFilter] = useState(
    initialPriority && ['Urgent', 'High', 'Medium', 'Low'].includes(initialPriority)
      ? initialPriority
      : 'all',
  )
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [drawerState, setDrawerState] = useState({ id: '', tab: 'overview' })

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
  const tabCounts = useMemo(() => getOemTabCounts(enrichedAll), [enrichedAll])

  const filtered = useMemo(
    () =>
      filterAndSortOemTickets(enrichedAll, {
        historyTab,
        quickFilter,
        search,
        statusFilter: urlStatusFilter,
        priorityFilter: urlPriorityFilter,
        sortBy: 'attention',
      }),
    [enrichedAll, historyTab, quickFilter, search, urlStatusFilter, urlPriorityFilter],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const activeRow = drawerState.id
    ? enrichedAll.find((r) => r.id === drawerState.id) || null
    : null

  const quickChipLabel =
    quickFilter === 'awaiting'
      ? 'Awaiting assignment'
      : quickFilter === 'in_progress'
        ? 'In progress'
        : quickFilter === 'overdue'
          ? 'Overdue'
          : quickFilter === 'urgent_attention'
            ? 'Urgent attention'
            : ''

  const activeChips = []
  if (quickChipLabel) {
    activeChips.push({
      key: 'quick',
      label: quickChipLabel,
      clear: () => setQuickFilter('all'),
    })
  }
  if (urlStatusFilter !== 'all') {
    activeChips.push({
      key: 'status',
      label: getStatusLabel(urlStatusFilter),
      clear: () => setUrlStatusFilter('all'),
    })
  }
  if (urlPriorityFilter !== 'all') {
    activeChips.push({
      key: 'priority',
      label: `${urlPriorityFilter} priority`,
      clear: () => setUrlPriorityFilter('all'),
    })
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

  function handleSummarySelect(key) {
    setQuickFilter(key)
    setHistoryTab('all')
    setUrlStatusFilter('all')
    setPage(1)
  }

  function handleTabChange(tabId) {
    setHistoryTab(tabId)
    setQuickFilter('all')
    setUrlStatusFilter('all')
    setPage(1)
  }

  return (
    <div className="oem-tickets">
      {/* 1. Page Header */}
      <header className="otk-page-head">
        <div>
          <h1 className="otk-page-title">Service Tickets</h1>
          <p className="otk-page-subtitle">
            Manage product service requests and track after-sales operations.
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

      {/* 2. Compact Interactive Summary Cards */}
      <TicketSummaryCards
        summary={summary}
        quickFilter={quickFilter}
        onSelect={handleSummarySelect}
      />

      {/* Compact Urgent Attention Notice */}
      {summary.urgentAttention > 0 && (
        <div
          className={
            'otk-attention-bar' + (quickFilter === 'urgent_attention' ? ' is-active' : '')
          }
          role="status"
        >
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
              if (quickFilter === 'urgent_attention') {
                setQuickFilter('all')
              } else {
                setQuickFilter('urgent_attention')
                setHistoryTab('all')
                setUrlStatusFilter('all')
              }
              setPage(1)
            }}
          >
            {quickFilter === 'urgent_attention' ? 'Show all tickets' : 'Review tickets →'}
          </button>
        </div>
      )}

      {/* 3. Simplified Single-Row Toolbar */}
      <section className="otk-toolbar-section" aria-label="Ticket filters">
        <div className="otk-single-toolbar">
          <div className="otk-history-tabs" role="tablist" aria-label="Ticket status filter">
            {HISTORY_TABS.map((t) => {
              const active =
                historyTab === t.id &&
                quickFilter === 'all' &&
                urlStatusFilter === 'all'
              const count = tabCounts[t.id]
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={'otk-hist-tab' + (active ? ' is-active' : '')}
                  onClick={() => handleTabChange(t.id)}
                >
                  <span>{t.label}</span>
                  {typeof count === 'number' && (
                    <b className="otk-tab-count tabular-nums">{count}</b>
                  )}
                </button>
              )
            })}
          </div>

          <div className="otk-single-right">
            <div className="otk-search-wrap otk-search-inline">
              <Search size={16} className="otk-search-icon" aria-hidden="true" />
              <input
                type="search"
                className="otk-search-input otk-search-lg"
                placeholder="Search ticket, model, serial or technician"
                aria-label="Search ticket, model, serial or technician"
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
                  <X size={15} aria-hidden="true" />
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
        </div>

        <div className="otk-meta-row">
          <span className="otk-count-line tabular-nums" role="status" aria-live="polite">
            Showing {filtered.length} of {enrichedAll.length}{' '}
            {enrichedAll.length === 1 ? 'ticket' : 'tickets'}
          </span>

          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              className="otk-chip"
              onClick={() => {
                chip.clear()
                setPage(1)
              }}
              aria-label={`Remove ${chip.label} filter`}
            >
              <span>{chip.label}</span>
              <X size={12} aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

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
