import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Info } from 'lucide-react'
import {
  computeOemInvoiceSummary,
  enrichOemInvoices,
  filterAndSortOemInvoices,
  formatShortDate,
  getOemInvoiceModels,
} from '../../../utils/oemInvoices'
import { toCsv, triggerCsvDownload } from '../../../utils/csv'
import PaymentDemoModal from '../../client/invoices/PaymentDemoModal'
import OemTicketDrawer from '../OemTicketDrawer'
import OemOutstandingBalanceCard from './OemOutstandingBalanceCard'
import OemCostBreakdownChart from './OemCostBreakdownChart'
import OemInvoiceFilters from './OemInvoiceFilters'
import OemInvoiceTable from './OemInvoiceTable'
import OemInvoiceDetailsDrawer from './OemInvoiceDetailsDrawer'
import './oemInvoices.css'

export default function OemInvoicesPage({
  oem,
  invoices = [],
  jobs = [],
  products = [],
  partsUsage = [],
  selectedCategory = 'all',
}) {
  const lastTriggerRef = useRef(null)

  const [statusTab, setStatusTab] = useState('all')
  const [search, setSearch] = useState('')
  const [modelFilter, setModelFilter] = useState('all')
  const [dateRange, setDateRange] = useState('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [amountRange, setAmountRange] = useState('all')
  const [sortBy, setSortBy] = useState('overdue_first')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [selectedInvoiceId, setSelectedInvoiceId] = useState('')
  const [autoPrint, setAutoPrint] = useState(false)
  const [paymentDemoInv, setPaymentDemoInv] = useState(null)
  const [ticketJob, setTicketJob] = useState(null)

  const availableModels = useMemo(
    () => getOemInvoiceModels(products, selectedCategory),
    [products, selectedCategory],
  )

  // Reset dependent model filter if top navbar category excludes it
  useEffect(() => {
    if (modelFilter !== 'all' && !availableModels.some((m) => m.id === modelFilter)) {
      setModelFilter('all')
    }
  }, [availableModels, modelFilter])

  const { allItems, scopedItems, dateError } = useMemo(
    () =>
      enrichOemInvoices({
        invoices,
        jobs,
        products,
        partsUsage,
        selectedCategory,
        modelFilter,
        dateRange,
        customStart,
        customEnd,
      }),
    [invoices, jobs, products, partsUsage, selectedCategory, modelFilter, dateRange, customStart, customEnd],
  )

  // Financial overview respects category, model & date range (not status tab/search)
  const summary = useMemo(() => computeOemInvoiceSummary(scopedItems), [scopedItems])

  const filtered = useMemo(
    () =>
      filterAndSortOemInvoices(scopedItems, {
        statusTab,
        search,
        amountRange,
        sortBy,
      }),
    [scopedItems, statusTab, search, amountRange, sortBy],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const selectedInvoice = selectedInvoiceId
    ? allItems.find((i) => i.id === selectedInvoiceId) || null
    : null

  const isFiltered =
    statusTab !== 'all' ||
    Boolean(search.trim()) ||
    modelFilter !== 'all' ||
    dateRange !== 'all' ||
    amountRange !== 'all'

  function handleClearFilters() {
    setStatusTab('all')
    setSearch('')
    setModelFilter('all')
    setDateRange('all')
    setCustomStart('')
    setCustomEnd('')
    setAmountRange('all')
    setSortBy('overdue_first')
    setPage(1)
  }

  function handleOpenInvoice(inv, triggerEl, shouldPrint = false) {
    lastTriggerRef.current = triggerEl || null
    setAutoPrint(shouldPrint)
    setSelectedInvoiceId(inv.id)
  }

  function handleCloseInvoice() {
    setSelectedInvoiceId('')
    setAutoPrint(false)
    window.requestAnimationFrame(() => lastTriggerRef.current?.focus?.())
  }

  function handleExportCsv() {
    const todaySlug = new Date().toISOString().slice(0, 10)
    const headers = [
      'Invoice Reference',
      'Ticket Reference',
      'Product Model',
      'Service Charges (INR)',
      'Parts Charges (INR)',
      'Total Amount (INR)',
      'Due Date',
      'Payment Status',
    ]
    const rows = filtered.map((inv) => [
      inv.refLabel,
      inv.jobRef || inv.jobId,
      inv.productSku || inv.serviceName || '',
      inv.serviceCharge,
      inv.partsCost,
      inv.totalAmount,
      inv.dueDate ? formatShortDate(inv.dueDate) : '',
      inv.displayStatus.charAt(0).toUpperCase() + inv.displayStatus.slice(1),
    ])
    triggerCsvDownload(`onit-oem-invoices-${todaySlug}.csv`, toCsv(headers, rows))
  }

  return (
    <div className="oem-invoices">
      {/* 1. Page Header */}
      <header className="oi-page-head no-print">
        <div>
          <h1 className="oi-page-title">Invoices &amp; Payments</h1>
          <p className="oi-page-subtitle">
            Track service charges, spare parts costs and payments across your product portfolio.
          </p>
        </div>

        <button
          type="button"
          className="oi-export-btn"
          disabled={filtered.length === 0}
          onClick={handleExportCsv}
        >
          <Download size={15} aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </header>

      {/* 2 & 3. Two-Column Financial Overview (55% / 45%) */}
      <div className="oi-overview-grid no-print">
        <OemOutstandingBalanceCard
          summary={summary}
          onViewOutstanding={() => {
            setStatusTab('outstanding')
            setPage(1)
          }}
        />
        <OemCostBreakdownChart summary={summary} />
      </div>

      {/* 4. Interactive Status Tabs & Filter Toolbar */}
      <div className="no-print">
        <OemInvoiceFilters
          summary={summary}
          statusTab={statusTab}
          search={search}
          models={availableModels}
          modelFilter={modelFilter}
          dateRange={dateRange}
          customStart={customStart}
          customEnd={customEnd}
          dateError={dateError}
          amountRange={amountRange}
          sortBy={sortBy}
          isFiltered={isFiltered}
          onStatusTabChange={(tab) => {
            setStatusTab(tab)
            setPage(1)
          }}
          onSearchChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          onModelChange={(val) => {
            setModelFilter(val)
            setPage(1)
          }}
          onDateRangeChange={(val) => {
            setDateRange(val)
            setPage(1)
          }}
          onCustomStartChange={(val) => {
            setCustomStart(val)
            setPage(1)
          }}
          onCustomEndChange={(val) => {
            setCustomEnd(val)
            setPage(1)
          }}
          onAmountRangeChange={(val) => {
            setAmountRange(val)
            setPage(1)
          }}
          onSortChange={setSortBy}
          onClearFilters={handleClearFilters}
        />
      </div>

      {/* 5. Invoice Table & Mobile Cards */}
      <div className="no-print">
        <OemInvoiceTable
          rows={pageRows}
          totalCount={filtered.length}
          page={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
          onOpenInvoice={(inv, el) => handleOpenInvoice(inv, el, false)}
          onDownloadPdf={(inv, el) => handleOpenInvoice(inv, el, true)}
          onPrintInvoice={(inv, el) => handleOpenInvoice(inv, el, true)}
          onViewTicket={(job) => setTicketJob(job)}
          onPreviewPayment={(inv) => setPaymentDemoInv(inv)}
        />
      </div>

      {/* Discreet demo billing notice */}
      <p className="oi-demo-footer no-print" role="note">
        <Info size={13} aria-hidden="true" />
        <span>Demo billing data. No real payments are processed.</span>
      </p>

      {/* 6. Invoice Details & Printable A4 Drawer */}
      <OemInvoiceDetailsDrawer
        invoice={selectedInvoice}
        oem={oem}
        autoPrint={autoPrint}
        onAutoPrintHandled={() => setAutoPrint(false)}
        onClose={handleCloseInvoice}
        onViewTicket={(job) => {
          setSelectedInvoiceId('')
          setTicketJob(job)
        }}
        onPreviewPayment={(inv) => setPaymentDemoInv(inv)}
      />

      {/* 7. Reused Corporate Payment Demonstration Modal (strictly isolated) */}
      <div className="oi-demo-host no-print">
        <PaymentDemoModal
          invoice={paymentDemoInv}
          companyName={oem?.companyName || 'OEM Manufacturer'}
          onClose={() => setPaymentDemoInv(null)}
        />
      </div>

      {/* Related OEM Ticket Drawer */}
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
