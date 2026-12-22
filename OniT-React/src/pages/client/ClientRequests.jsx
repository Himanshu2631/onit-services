import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download } from 'lucide-react'
import { getServiceById } from '../../data/catalog'
import { toCsv, triggerCsvDownload } from '../../utils/csv'
import {
  buildActiveFilterChips,
  computeRequestSummary,
  filterAndSortRequests,
} from '../../utils/corporateRequests'
import { usePlatform } from '../../context/AppContext'
import RequestSummaryCards from '../../components/client/requests/RequestSummaryCards'
import PriorityAttentionBanner from '../../components/client/requests/PriorityAttentionBanner'
import RequestFilters from '../../components/client/requests/RequestFilters'
import RequestTable from '../../components/client/requests/RequestTable'
import RequestBoard from '../../components/client/requests/RequestBoard'
import RequestDetailsDrawer from '../../components/client/requests/RequestDetailsDrawer'
import '../../components/client/requests/corporateRequests.css'

export default function ClientRequests({
  jobs = [],
  sites = [],
  complaints = [],
  invoices = [],
  selectedSiteId = 'all',
  onNewRequest,
}) {
  const { selectors } = usePlatform()
  const [searchParams] = useSearchParams()
  const lastTriggerRef = useRef(null)

  const [historyTab, setHistoryTab] = useState('all')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get('priority') || 'all')
  const [dateRange, setDateRange] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [viewMode, setViewMode] = useState('list')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [activeJobId, setActiveJobId] = useState('')

  const siteScopedCount = useMemo(
    () =>
      jobs.filter((j) => selectedSiteId === 'all' || j.siteId === selectedSiteId).length,
    [jobs, selectedSiteId],
  )

  const summary = useMemo(
    () => computeRequestSummary(jobs, selectedSiteId),
    [jobs, selectedSiteId],
  )

  const filtered = useMemo(
    () =>
      filterAndSortRequests({
        jobs,
        sites,
        selectedSiteId,
        historyTab,
        statusFilter,
        serviceFilter,
        priorityFilter,
        dateRange,
        search,
        sortBy,
        getProviderName: selectors.providerName,
      }),
    [
      jobs,
      sites,
      selectedSiteId,
      historyTab,
      statusFilter,
      serviceFilter,
      priorityFilter,
      dateRange,
      search,
      sortBy,
      selectors.providerName,
    ],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)
  const activeJob = jobs.find((j) => j.id === activeJobId) || null

  const activeChips = useMemo(
    () =>
      buildActiveFilterChips({
        statusFilter,
        serviceFilter,
        priorityFilter,
        dateRange,
      }),
    [statusFilter, serviceFilter, priorityFilter, dateRange],
  )

  const isFiltered =
    historyTab !== 'all' ||
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    serviceFilter !== 'all' ||
    priorityFilter !== 'all' ||
    dateRange !== 'all'

  function clearAllFilters() {
    setHistoryTab('all')
    setSearch('')
    setStatusFilter('all')
    setServiceFilter('all')
    setPriorityFilter('all')
    setDateRange('all')
    setSortBy('newest')
    setPage(1)
  }

  function handleRemoveChip(key) {
    if (key === 'status') setStatusFilter('all')
    if (key === 'service') setServiceFilter('all')
    if (key === 'priority') setPriorityFilter('all')
    if (key === 'dateRange') setDateRange('all')
    setPage(1)
  }

  function handleSelectJob(job, triggerEl) {
    lastTriggerRef.current = triggerEl || null
    setActiveJobId(job.id)
  }

  function handleCloseDrawer() {
    setActiveJobId('')
    window.requestAnimationFrame(() => {
      lastTriggerRef.current?.focus?.()
    })
  }

  function exportCsv() {
    const headers = [
      'Ticket ID',
      'Customer',
      'Site',
      'PIN',
      'Service',
      'Task',
      'Scheduled Date',
      'Created',
      'Priority',
      'Provider',
      'Status',
    ]
    const rows = filtered.map((j) => [
      j.ref,
      j.customerName || '',
      j.siteLabel || '',
      j.pincode || '',
      getServiceById(j.serviceId)?.name || j.serviceId,
      j.taskLabel || '',
      j.scheduledDate || '',
      j.createdAt ? new Date(j.createdAt).toLocaleDateString('en-IN') : '',
      j.priority || 'Medium',
      selectors.providerName(j.assignedProviderId),
      j.status,
    ])
    triggerCsvDownload('onit-corporate-requests.csv', toCsv(headers, rows))
  }

  return (
    <div className="corp-requests">
      {/* 1. Page Header */}
      <header className="crq-page-head">
        <div>
          <h1 className="crq-page-title">Service Requests</h1>
          <p className="crq-page-subtitle">
            Manage service requests, track job progress and review your organisation&apos;s
            booking history.
          </p>
        </div>
        <button
          type="button"
          className="crq-export-btn"
          disabled={!filtered.length}
          onClick={exportCsv}
        >
          <Download size={15} aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </header>

      {/* 2. Interactive Summary Cards */}
      <RequestSummaryCards
        summary={summary}
        statusFilter={statusFilter}
        onSelectStatus={(next) => {
          setHistoryTab('all')
          setStatusFilter(next)
          setPage(1)
        }}
      />

      {/* 3. Conditional Priority Attention Banner */}
      <PriorityAttentionBanner
        count={summary.urgentUnassigned}
        isActive={statusFilter === 'urgent_unassigned'}
        onViewRequests={() => {
          setHistoryTab('all')
          setStatusFilter('urgent_unassigned')
          setPage(1)
        }}
        onClearFilter={() => {
          setStatusFilter('all')
          setPage(1)
        }}
      />

      {/* 4 & 5. Filters, History Tabs & List/Board Switcher */}
      <RequestFilters
        historyTab={historyTab}
        search={search}
        statusFilter={statusFilter}
        serviceFilter={serviceFilter}
        priorityFilter={priorityFilter}
        dateRange={dateRange}
        sortBy={sortBy}
        viewMode={viewMode}
        activeChips={activeChips}
        shownCount={filtered.length}
        totalCount={siteScopedCount}
        isFiltered={isFiltered}
        onHistoryTabChange={(tab) => {
          setHistoryTab(tab)
          setPage(1)
        }}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        onStatusChange={(val) => {
          setStatusFilter(val)
          setPage(1)
        }}
        onServiceChange={(val) => {
          setServiceFilter(val)
          setPage(1)
        }}
        onPriorityChange={(val) => {
          setPriorityFilter(val)
          setPage(1)
        }}
        onDateRangeChange={(val) => {
          setDateRange(val)
          setPage(1)
        }}
        onSortChange={setSortBy}
        onViewModeChange={setViewMode}
        onRemoveChip={handleRemoveChip}
        onClearAll={clearAllFilters}
      />

      {/* 6 & 7. List View / Board View / Empty States */}
      {siteScopedCount === 0 ? (
        <section className="crq-empty-state">
          <h2>No service requests have been created yet.</h2>
          <p>Requests submitted for your business sites or customers will appear here.</p>
          {onNewRequest && (
            <button type="button" className="crq-btn-primary" onClick={onNewRequest}>
              Create your first request
            </button>
          )}
        </section>
      ) : filtered.length === 0 ? (
        <section className="crq-empty-state" role="status">
          <h2>No service requests found.</h2>
          <p>Try adjusting your search query or clearing active filters.</p>
          {isFiltered && (
            <button type="button" className="crq-btn-outline" onClick={clearAllFilters}>
              Clear filters
            </button>
          )}
        </section>
      ) : viewMode === 'board' ? (
        <RequestBoard
          jobs={filtered}
          statusFilter={statusFilter}
          historyTab={historyTab}
          getProviderName={selectors.providerName}
          onSelectJob={handleSelectJob}
        />
      ) : (
        <RequestTable
          rows={pageRows}
          totalFiltered={filtered.length}
          page={safePage}
          pageSize={pageSize}
          invoices={invoices}
          getProviderName={selectors.providerName}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setPageSize(sz)
            setPage(1)
          }}
          onSelectJob={handleSelectJob}
        />
      )}

      {/* 8. Service Request Details Drawer */}
      <RequestDetailsDrawer
        job={activeJob}
        complaints={complaints}
        invoices={invoices}
        onClose={handleCloseDrawer}
      />
    </div>
  )
}
