import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, ArrowRight, Download, Info, RotateCcw, Search, X } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  computeWarrantySummary,
  enrichWarrantyRecords,
  filterAndSortWarrantyRecords,
} from '../../../utils/oemWarranty'
import { toCsv, triggerCsvDownload } from '../../../utils/csv'
import OemTicketDrawer from '../OemTicketDrawer'
import WarrantyChecker from './WarrantyChecker'
import WarrantySummaryCards from './WarrantySummaryCards'
import WarrantyAssessmentTable from './WarrantyAssessmentTable'
import WarrantyDetailsDrawer from './WarrantyDetailsDrawer'
import './oemWarranty.css'

export default function OEMWarrantyManagement({
  jobs = [],
  products = [],
  partsUsage = [],
  invoices = [],
  selectedCategory = 'all',
}) {
  const { state } = usePlatform()
  const [searchParams] = useSearchParams()
  const lastTriggerRef = useRef(null)

  const initialStatusParam = searchParams.get('status')
  const validStatuses = ['in_warranty', 'out_of_warranty', 'pending_verification', 'not_applicable']
  const [showInfo, setShowInfo] = useState(false)
  const [statusFilter, setStatusFilter] = useState(
    initialStatusParam && validStatuses.includes(initialStatusParam) ? initialStatusParam : 'all',
  )
  const [modelFilter, setModelFilter] = useState('all')
  const [dateRange, setDateRange] = useState('all')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('pending_first')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [selectedRowId, setSelectedRowId] = useState('')
  const [ticketJob, setTicketJob] = useState(null)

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

  const records = useMemo(
    () =>
      enrichWarrantyRecords({
        jobs,
        products,
        providers: state.serviceProviders,
      }),
    [jobs, products, state.serviceProviders],
  )

  const summary = useMemo(() => computeWarrantySummary(records), [records])

  const filtered = useMemo(
    () =>
      filterAndSortWarrantyRecords(records, {
        statusFilter,
        modelFilter,
        dateRange,
        search,
        sortBy,
      }),
    [records, statusFilter, modelFilter, dateRange, search, sortBy],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const selectedRow = selectedRowId
    ? records.find((r) => r.id === selectedRowId) || null
    : null

  const isFiltered =
    statusFilter !== 'all' ||
    modelFilter !== 'all' ||
    dateRange !== 'all' ||
    Boolean(search.trim())

  function handleClearFilters() {
    setStatusFilter('all')
    setModelFilter('all')
    setDateRange('all')
    setSearch('')
    setSortBy('pending_first')
    setPage(1)
  }

  function handleExportCsv() {
    const todaySlug = new Date().toISOString().slice(0, 10)
    const headers = [
      'Ticket Reference',
      'Product Model',
      'Purchase Date',
      'Warranty Duration',
      'Expiry Date',
      'Service Request Date',
      'Warranty Status',
      'Assessment Source',
      'Assessment Reason',
    ]
    const rows = filtered.map((r) => [
      r.job.ref,
      r.productSku || r.categoryName,
      r.purchaseDateText,
      r.warrantyPeriodText,
      r.expiryText,
      r.requestDateText,
      r.statusLabel,
      r.assessmentSource,
      r.reasonText,
    ])
    triggerCsvDownload(`onit-oem-warranty-${todaySlug}.csv`, toCsv(headers, rows))
  }

  return (
    <div className="oem-warranty">
      {/* 1. Page Header */}
      <header className="owm-page-head">
        <div>
          <h1 className="owm-page-title">Warranty Management</h1>
          <p className="owm-page-subtitle">
            Verify product warranties, review service eligibility and manage pending assessments.
          </p>
        </div>

        <div className="owm-head-actions">
          <button
            type="button"
            className="owm-how-btn"
            aria-expanded={showInfo}
            onClick={() => setShowInfo((v) => !v)}
          >
            <span>How warranty works</span>
            <Info size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="owm-export-btn"
            disabled={filtered.length === 0}
            onClick={handleExportCsv}
          >
            <Download size={14} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </header>

      {showInfo && (
        <div className="owm-info-banner" role="note">
          <Info size={15} aria-hidden="true" />
          <ul>
            <li>Warranty eligibility is assessed as of the service request date.</li>
            <li>Warranty duration depends on the registered product model.</li>
            <li>Missing purchase details remain pending verification rather than guessed.</li>
            <li>
              Product warranty is separate from the customer 30-day repeat-service review window.
            </li>
            <li>
              Being within warranty does not automatically guarantee free repairs or replacement
              parts.
            </li>
          </ul>
        </div>
      )}

      {/* 2 & 3. Standalone Read-only Warranty Checker */}
      <WarrantyChecker models={availableModels} />

      {/* 4. Interactive Summary Cards */}
      <WarrantySummaryCards
        summary={summary}
        statusFilter={statusFilter}
        onSelectStatus={(st) => {
          setStatusFilter(st)
          setPage(1)
        }}
      />

      {/* 5. Pending Verification Attention Panel */}
      {summary.pending > 0 && statusFilter !== 'pending_verification' && (
        <div className="owm-attention-bar" role="status">
          <div className="owm-att-left">
            <AlertCircle size={17} aria-hidden="true" />
            <div>
              <strong className="tabular-nums">
                {summary.pending}{' '}
                {summary.pending === 1 ? 'request requires' : 'requests require'} warranty
                verification
              </strong>
              <p>Review requests with incomplete or unresolved warranty information.</p>
            </div>
          </div>
          <button
            type="button"
            className="owm-att-btn"
            onClick={() => {
              setStatusFilter('pending_verification')
              setPage(1)
            }}
          >
            <span>Review pending requests</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 6. History Toolbar */}
      <section className="owm-history-section" aria-label="Warranty assessment history">
        <div className="owm-history-head">
          <div>
            <h2>Warranty assessments</h2>
            <p>Review warranty decisions associated with service tickets.</p>
          </div>
          <span className="owm-result-count tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        <div className="owm-toolbar-card">
          <div className="owm-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="owm-search-input"
              placeholder="Search ticket, product or model"
              aria-label="Search ticket, product or model"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
            {search && (
              <button
                type="button"
                className="owm-search-clear"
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

          <div className="owm-filter-fields">
            <select
              className="owm-select"
              aria-label="Filter by product model"
              value={modelFilter}
              onChange={(e) => {
                setModelFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="all">All models</option>
              {availableModels.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku || p.name}
                </option>
              ))}
            </select>

            <select
              className="owm-select"
              aria-label="Filter by request date range"
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value)
                setPage(1)
              }}
            >
              <option value="all">All dates</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>

            <select
              className="owm-select"
              aria-label="Sort warranty assessments"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="pending_first">Pending verification first</option>
              <option value="newest">Newest requests</option>
              <option value="oldest">Oldest requests</option>
              <option value="expiry_asc">Nearest valid expiry</option>
            </select>

            {isFiltered && (
              <button type="button" className="owm-clear-btn" onClick={handleClearFilters}>
                <RotateCcw size={13} aria-hidden="true" />
                <span>Clear filters</span>
              </button>
            )}
          </div>
        </div>

        {/* 7. Assessment Table */}
        <WarrantyAssessmentTable
          rows={pageRows}
          totalCount={filtered.length}
          page={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
          onSelectRow={(row, el) => {
            lastTriggerRef.current = el || null
            setSelectedRowId(row.id)
          }}
        />
      </section>

      {/* 8. Warranty Details Drawer (read-only) */}
      <WarrantyDetailsDrawer
        row={selectedRow}
        onClose={() => {
          setSelectedRowId('')
          window.requestAnimationFrame(() => lastTriggerRef.current?.focus?.())
        }}
        onViewTicket={(job) => {
          setSelectedRowId('')
          setTicketJob(job)
        }}
      />

      {/* Related Ticket Drawer */}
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
