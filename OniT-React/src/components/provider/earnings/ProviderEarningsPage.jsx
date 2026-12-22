import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Download } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import { toCsv, triggerCsvDownload } from '../../../utils/csv'
import {
  buildCsvFilename,
  computeCalendarSnapshot,
  computeEarningsChartSeries,
  computeRangeTotals,
  enrichProviderEarnings,
  filterAndSortHistory,
  filterByRollingRange,
} from '../../../utils/providerEarnings'
import EarningsWalletPanel from './EarningsWalletPanel'
import EarningsSnapshotCard from './EarningsSnapshotCard'
import { EarningsChartCard, PendingSummaryCard } from './EarningsAnalyticsRow'
import PaymentHistorySection from './PaymentHistorySection'
import PaymentDetailsDrawer from './PaymentDetailsDrawer'
import './providerEarnings.css'

const RANGES = [7, 30, 90]

export default function ProviderEarningsPage({
  provider,
  jobs = [],
  earnings = [],
  onOpenJobDetail = null,
}) {
  const { actions } = usePlatform()
  const toastTimerRef = useRef(null)

  const [rangeDays, setRangeDays] = useState(30)
  const [hideAmounts, setHideAmounts] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [selectedId, setSelectedId] = useState('')
  const [toast, setToast] = useState('')

  useEffect(() => {
    setSelectedId('')
    setStatusFilter('all')
    setSearch('')
  }, [provider?.id])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const allEnriched = useMemo(
    () => enrichProviderEarnings({ earnings, jobs, providerId: provider?.id }),
    [earnings, jobs, provider?.id],
  )
  const snapshot = useMemo(() => computeCalendarSnapshot(allEnriched), [allEnriched])

  const rangeItems = useMemo(
    () => filterByRollingRange(allEnriched, rangeDays),
    [allEnriched, rangeDays],
  )
  const totals = useMemo(() => computeRangeTotals(rangeItems), [rangeItems])
  const chartSeries = useMemo(
    () => computeEarningsChartSeries(rangeItems, rangeDays),
    [rangeItems, rangeDays],
  )
  const filteredHistory = useMemo(
    () => filterAndSortHistory(rangeItems, { statusFilter, search, sortBy }),
    [rangeItems, statusFilter, search, sortBy],
  )

  const selectedRecord = selectedId
    ? allEnriched.find((e) => e.id === selectedId) || null
    : null

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleExportCsv() {
    if (!filteredHistory.length) {
      showToast('No payment records to export for the selected filters.')
      return
    }
    const headers = [
      'Job ID',
      'Service Category',
      'Date',
      'Customer Charge (INR)',
      'Technician Earnings (INR)',
      'Settlement Status',
      'Settlement Date',
    ]
    const rows = filteredHistory.map((e) => [
      e.jobRef,
      e.serviceName,
      e.dateText || '',
      e.grossAmount,
      e.payoutAmount,
      e.statusLabel,
      e.settledDateText || '',
    ])
    triggerCsvDownload(buildCsvFilename(), toCsv(headers, rows))
    showToast(`Exported ${filteredHistory.length} payment records.`)
  }

  function handleSimulateSettle(record) {
    if (!record || record.status === 'settled') return
    actions.updateEarningStatus(record.id, 'settled')
    showToast(`Simulated settlement completed for #${record.jobRef}.`)
  }

  function handleViewPending() {
    setStatusFilter('pending')
    document.getElementById('pea-history')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="prov-earnings-page">
      {/* 1. Page Header */}
      <header className="pea-header">
        <div>
          <h1>Earnings &amp; Payments</h1>
          <p>Track your earnings, payment history and pending payouts.</p>
          <small className="pea-disclosure">
            Demo earnings · No real payments are processed. Sample calculations do not represent
            OniT&apos;s official commission policy.
          </small>
        </div>

        <div className="pea-head-actions">
          <div className="pea-seg-control" role="group" aria-label="Reporting date range">
            {RANGES.map((d) => (
              <button
                key={d}
                type="button"
                className={rangeDays === d ? 'is-active' : ''}
                aria-pressed={rangeDays === d}
                onClick={() => setRangeDays(d)}
              >
                Last {d} days
              </button>
            ))}
          </div>

          <button
            type="button"
            className="pea-export-btn"
            disabled={!filteredHistory.length}
            onClick={handleExportCsv}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className="pea-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Responsive Layout Grid (exact mobile order: Wallet → Snapshot → Pending → History → Chart) */}
      <div className="pea-layout">
        <div className="pea-area-wallet">
          <EarningsWalletPanel
            totals={totals}
            rangeDays={rangeDays}
            hideAmounts={hideAmounts}
            onTogglePrivacy={() => setHideAmounts((v) => !v)}
          />
        </div>

        <div className="pea-area-snapshot">
          <EarningsSnapshotCard snapshot={snapshot} hideAmounts={hideAmounts} />
        </div>

        <div className="pea-area-chart">
          <EarningsChartCard
            series={chartSeries}
            rangeDays={rangeDays}
            hideAmounts={hideAmounts}
            onResetRange={() => setRangeDays(90)}
          />
        </div>

        <div className="pea-area-pending">
          <PendingSummaryCard
            totals={totals}
            hideAmounts={hideAmounts}
            onViewPending={handleViewPending}
            onSelectRecord={(rec) => setSelectedId(rec.id)}
          />
        </div>

        <div className="pea-area-history">
          <PaymentHistorySection
            rangeCount={rangeItems.length}
            totals={totals}
            filtered={filteredHistory}
            statusFilter={statusFilter}
            search={search}
            sortBy={sortBy}
            hideAmounts={hideAmounts}
            onStatusChange={setStatusFilter}
            onSearchChange={setSearch}
            onSortChange={setSortBy}
            onClearFilters={() => {
              setStatusFilter('all')
              setSearch('')
              setSortBy('newest')
            }}
            onChangeRange={() => setRangeDays(90)}
            onSelectRecord={(rec) => setSelectedId(rec.id)}
          />
        </div>
      </div>

      {/* 3. Earnings Breakdown Drawer */}
      <PaymentDetailsDrawer
        record={selectedRecord}
        hideAmounts={hideAmounts}
        onClose={() => setSelectedId('')}
        onOpenJob={onOpenJobDetail}
        onSimulateSettle={handleSimulateSettle}
      />
    </div>
  )
}
