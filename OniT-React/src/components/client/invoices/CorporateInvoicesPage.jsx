import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Info } from 'lucide-react'
import {
  computeInvoiceSummary,
  enrichCorporateInvoices,
  filterAndSortInvoices,
  formatShortDate,
} from '../../../utils/corporateInvoices'
import { toCsv, triggerCsvDownload } from '../../../utils/csv'
import TicketDrawer from '../TicketDrawer'
import OutstandingBalanceCard from './OutstandingBalanceCard'
import PaymentOverviewChart from './PaymentOverviewChart'
import InvoiceFilters from './InvoiceFilters'
import InvoiceTable from './InvoiceTable'
import InvoiceDetailsDrawer from './InvoiceDetailsDrawer'
import PaymentDemoModal from './PaymentDemoModal'
import './corporateInvoices.css'

export default function CorporateInvoicesPage({
  client,
  invoices = [],
  jobs = [],
  complaints = [],
  selectedSiteId = 'all',
}) {
  const lastTriggerRef = useRef(null)
  const [searchParams] = useSearchParams()
  const rawStatus = searchParams.get('status') || 'all'
  const validStatus = ['all', 'outstanding', 'unpaid', 'overdue', 'paid'].includes(rawStatus)
    ? rawStatus
    : 'all'

  const [statusTab, setStatusTab] = useState(validStatus)

  useEffect(() => {
    setStatusTab(validStatus)
  }, [validStatus])
  const [search, setSearch] = useState('')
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

  const enrichedAll = useMemo(
    () => enrichCorporateInvoices({ invoices, jobs, selectedSiteId }),
    [invoices, jobs, selectedSiteId],
  )
  const summary = useMemo(() => computeInvoiceSummary(enrichedAll), [enrichedAll])

  const { items: filtered, dateError } = useMemo(
    () =>
      filterAndSortInvoices(enrichedAll, {
        statusTab,
        search,
        dateRange,
        customStart,
        customEnd,
        amountRange,
        sortBy,
      }),
    [enrichedAll, statusTab, search, dateRange, customStart, customEnd, amountRange, sortBy],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const selectedInvoice = selectedInvoiceId
    ? enrichedAll.find((i) => i.id === selectedInvoiceId) || null
    : null

  const isFiltered =
    statusTab !== 'all' ||
    Boolean(search.trim()) ||
    dateRange !== 'all' ||
    amountRange !== 'all'

  function handleClearFilters() {
    setStatusTab('all')
    setSearch('')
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
      'Invoice ID',
      'Ticket Reference',
      'Service',
      'Site',
      'Issue Date',
      'Due Date',
      'Amount (INR)',
      'Balance Due (INR)',
      'Payment Status',
    ]
    const rows = filtered.map((inv) => [
      inv.refLabel,
      inv.jobRef,
      inv.serviceName,
      inv.siteLabel,
      inv.issuedAt ? formatShortDate(inv.issuedAt) : '',
      inv.dueDate ? formatShortDate(inv.dueDate) : '',
      inv.totalAmount,
      inv.balanceAmount,
      inv.displayStatus,
    ])
    triggerCsvDownload(`onit-corporate-invoices-${todaySlug}.csv`, toCsv(headers, rows))
  }

  return (
    <div className="corp-invoices">
      {/* 1. Page Header */}
      <header className="civ-page-head no-print">
        <div>
          <h1 className="civ-page-title">Invoices &amp; Payments</h1>
          <p className="civ-page-subtitle">
            Manage invoices, monitor outstanding balances and review payment history across your
            business locations.
          </p>
        </div>

        <button
          type="button"
          className="civ-export-btn"
          disabled={!filtered.length}
          onClick={handleExportCsv}
        >
          <Download size={15} aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </header>

      {/* 2, 3 & 4. Two-Column Financial Overview (55% / 45%) */}
      <div className="civ-overview-grid no-print">
        <OutstandingBalanceCard
          summary={summary}
          onViewOutstanding={() => {
            setStatusTab('outstanding')
            setPage(1)
          }}
          onViewOverdue={() => {
            setStatusTab('overdue')
            setPage(1)
          }}
        />
        <PaymentOverviewChart
          summary={summary}
          activeStatus={statusTab}
          onSelectStatus={(next) => {
            setStatusTab(next)
            setPage(1)
          }}
        />
      </div>

      {/* 6. Invoice History & Filters */}
      {enrichedAll.length === 0 ? (
        <section className="civ-empty-state no-print">
          <h2>No invoices available yet.</h2>
          <p>Invoices linked to your corporate service requests will appear here.</p>
        </section>
      ) : (
        <div className="civ-history-section no-print">
          <InvoiceFilters
            summary={summary}
            statusTab={statusTab}
            search={search}
            dateRange={dateRange}
            customStart={customStart}
            customEnd={customEnd}
            amountRange={amountRange}
            sortBy={sortBy}
            dateError={dateError}
            shownCount={filtered.length}
            isFiltered={isFiltered}
            onStatusTabChange={(st) => {
              setStatusTab(st)
              setPage(1)
            }}
            onSearchChange={(val) => {
              setSearch(val)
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
            onClear={handleClearFilters}
          />

          {filtered.length === 0 ? (
            <section className="civ-empty-state" role="status">
              <h2>No invoices match your filters.</h2>
              <p>Try expanding the date range or clearing active filters.</p>
              {isFiltered && (
                <button type="button" className="civ-btn-outline" onClick={handleClearFilters}>
                  Clear filters
                </button>
              )}
            </section>
          ) : (
            <InvoiceTable
              rows={pageRows}
              totalFiltered={filtered.length}
              page={safePage}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(sz) => {
                setPageSize(sz)
                setPage(1)
              }}
              onViewInvoice={(inv, el) => handleOpenInvoice(inv, el, false)}
              onPrintInvoice={(inv) => handleOpenInvoice(inv, null, true)}
              onViewRequest={(job) => setTicketJob(job)}
              onPreviewPayment={(inv) => setPaymentDemoInv(inv)}
            />
          )}
        </div>
      )}

      {/* Discreet Prototype Disclosure */}
      <footer className="civ-disclosure no-print" role="note">
        <Info size={14} aria-hidden="true" />
        <span>Demo billing data. No real payments are processed.</span>
      </footer>

      {/* 8. Printable Invoice Preview Drawer */}
      <InvoiceDetailsDrawer
        invoice={selectedInvoice}
        client={client}
        autoPrint={autoPrint}
        onAutoPrintHandled={() => setAutoPrint(false)}
        onClose={handleCloseInvoice}
        onViewRequest={(job) => setTicketJob(job)}
        onPreviewPayment={(inv) => setPaymentDemoInv(inv)}
      />

      {/* 10. Isolated Payment Simulation Modal */}
      <PaymentDemoModal
        invoice={paymentDemoInv}
        companyName={client?.companyName}
        onClose={() => setPaymentDemoInv(null)}
      />

      {/* Reuses existing Corporate Request Drawer */}
      <TicketDrawer
        job={ticketJob}
        complaints={complaints}
        onClose={() => setTicketJob(null)}
      />
    </div>
  )
}
