import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Download, Info, Plus } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  computePartsSummary,
  enrichPartsCatalogue,
  enrichPartsUsage,
  filterAndSortUsageEntries,
  formatShortDate,
} from '../../../utils/oemParts'
import { toCsv, triggerCsvDownload } from '../../../utils/csv'
import OemTicketDrawer from '../OemTicketDrawer'
import PartsSummaryCards from './PartsSummaryCards'
import ConsumptionHistory from './ConsumptionHistory'
import PartsCatalogue from './PartsCatalogue'
import PartsExpenditureBreakdown from './PartsExpenditureBreakdown'
import RecordUsageDrawer from './RecordUsageDrawer'
import PartUsageDetails from './PartUsageDetails'
import './oemParts.css'

const PAGE_SIZE = 10

export default function OEMPartsMaterials({
  oemId,
  jobs = [],
  products = [],
  parts = [],
  partsUsage = [],
  invoices = [],
  selectedCategory = 'all',
}) {
  const { actions } = usePlatform()
  const lastTriggerRef = useRef(null)
  const toastTimerRef = useRef(null)

  const [tab, setTab] = useState('history')
  const [search, setSearch] = useState('')
  const [modelFilter, setModelFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const [recordOpen, setRecordOpen] = useState(false)
  const [prefillPartId, setPrefillPartId] = useState('')
  const [selectedEntryId, setSelectedEntryId] = useState('')
  const [ticketJob, setTicketJob] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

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

  const enrichedUsage = useMemo(
    () =>
      enrichPartsUsage({
        partsUsage,
        jobs,
        products,
        invoices,
        parts,
        selectedCategory,
      }),
    [partsUsage, jobs, products, invoices, parts, selectedCategory],
  )

  const summary = useMemo(() => computePartsSummary(enrichedUsage), [enrichedUsage])

  const filteredUsage = useMemo(
    () => filterAndSortUsageEntries(enrichedUsage, { search, modelFilter, sortBy }),
    [enrichedUsage, search, modelFilter, sortBy],
  )

  const filteredTotal = filteredUsage.reduce((s, e) => s + e.totalCost, 0)
  const filteredQty = filteredUsage.reduce((s, e) => s + e.quantity, 0)
  const totalPages = Math.max(1, Math.ceil(filteredUsage.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageEntries = filteredUsage.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const catalogue = useMemo(
    () => enrichPartsCatalogue({ parts, products, selectedCategory }),
    [parts, products, selectedCategory],
  )

  const selectedEntry = selectedEntryId
    ? enrichedUsage.find((u) => u.id === selectedEntryId) || null
    : null

  const isFiltered = Boolean(search.trim()) || modelFilter !== 'all'

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleExportCsv() {
    const todaySlug = new Date().toISOString().slice(0, 10)
    const headers = [
      'Part ID',
      'Part Name',
      'Product Model',
      'Ticket Reference',
      'Quantity',
      'Unit Cost (INR)',
      'Total Cost (INR)',
      'Recorded Date',
    ]
    const rows = filteredUsage.map((e) => [
      e.partRef,
      e.partName,
      e.productSku || e.productName || '',
      e.jobRef || e.jobId,
      e.quantity,
      e.unitCost,
      e.totalCost,
      e.usedAt ? formatShortDate(e.usedAt) : '',
    ])
    triggerCsvDownload(`onit-oem-parts-usage-${todaySlug}.csv`, toCsv(headers, rows))
  }

  return (
    <div className="oem-parts">
      {/* 1. Page Header */}
      <header className="opm-page-head">
        <div>
          <h1 className="opm-page-title">Parts &amp; Materials</h1>
          <p className="opm-page-subtitle">
            Track spare parts usage, material costs and consumption across service tickets.
          </p>
        </div>

        <div className="opm-head-actions">
          <button
            type="button"
            className="opm-export-btn"
            disabled={filteredUsage.length === 0}
            onClick={handleExportCsv}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            className="opm-primary-btn"
            onClick={() => {
              setPrefillPartId('')
              setRecordOpen(true)
            }}
          >
            <Plus size={16} aria-hidden="true" />
            <span>Record part usage</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className="opm-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Four Summary Cards */}
      <PartsSummaryCards summary={summary} />

      {/* 3. Functional Tabs */}
      <div className="opm-tabs-row">
        <div className="opm-seg" role="tablist" aria-label="Parts & Materials view">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            className={'opm-seg-btn' + (tab === 'history' ? ' is-active' : '')}
            onClick={() => setTab('history')}
          >
            Consumption history ({summary.recordCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'catalogue'}
            className={'opm-seg-btn' + (tab === 'catalogue' ? ' is-active' : '')}
            onClick={() => setTab('catalogue')}
          >
            Parts catalogue ({catalogue.length})
          </button>
        </div>
      </div>

      {/* 4. Active Tab View */}
      {tab === 'history' ? (
        <>
          <ConsumptionHistory
            entries={pageEntries}
            allFilteredTotal={filteredTotal}
            allFilteredQty={filteredQty}
            models={availableModels}
            search={search}
            modelFilter={modelFilter}
            sortBy={sortBy}
            page={safePage}
            pageSize={PAGE_SIZE}
            totalCount={filteredUsage.length}
            isFiltered={isFiltered}
            onSearchChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            onModelChange={(val) => {
              setModelFilter(val)
              setPage(1)
            }}
            onSortChange={setSortBy}
            onClearFilters={() => {
              setSearch('')
              setModelFilter('all')
              setSortBy('newest')
              setPage(1)
            }}
            onPageChange={setPage}
            onSelectEntry={(entry, el) => {
              lastTriggerRef.current = el || null
              setSelectedEntryId(entry.id)
            }}
            onOpenTicket={(job) => setTicketJob(job)}
          />

          <PartsExpenditureBreakdown
            entries={enrichedUsage}
            onFilterByModel={(pid) => {
              setModelFilter(pid)
              setPage(1)
            }}
          />
        </>
      ) : (
        <PartsCatalogue
          catalogue={catalogue}
          models={availableModels}
          onRecordForPart={(part) => {
            setPrefillPartId(part.id)
            setRecordOpen(true)
          }}
        />
      )}

      <p className="opm-demo-note" role="note">
        <Info size={13} aria-hidden="true" />
        <span>Demo consumption records. Live warehouse inventory is not connected.</span>
      </p>

      {/* Record Part Usage Drawer */}
      <RecordUsageDrawer
        open={recordOpen}
        oemId={oemId}
        jobs={jobs}
        products={products}
        parts={parts}
        prefillPartId={prefillPartId}
        onClose={() => setRecordOpen(false)}
        onRecorded={showToast}
        onSubmitUsage={actions.addPartsUsage}
      />

      {/* Read-only Usage Details Drawer */}
      <PartUsageDetails
        entry={selectedEntry}
        onClose={() => {
          setSelectedEntryId('')
          window.requestAnimationFrame(() => lastTriggerRef.current?.focus?.())
        }}
        onOpenTicket={(job) => {
          setSelectedEntryId('')
          setTicketJob(job)
        }}
      />

      {/* Linked Ticket Drawer */}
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
