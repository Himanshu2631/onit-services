import { useEffect, useMemo, useState } from 'react'
import { Download, Info, Printer, RotateCcw } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import { toCsv, triggerCsvDownload } from '../../../utils/csv'
import {
  buildOemPerformanceBreakdown,
  computeDetailedTatBreakdown,
  computeDetailedWarrantyAnalysis,
  computeGroupedTrendSeries,
  computeOemMisInsights,
  computeOemMisKpis,
  computeOemPreviousComparisons,
  computeOperationalCosts,
  computeServiceTypeDistribution,
  filterOemMisJobs,
  formatMisTatHours,
  getActiveOemModels,
  resolveDateBounds,
  toLocalIsoDate,
  WARRANTY_LABELS,
} from '../../../utils/oemReports'
import MISReportFilters from './MISReportFilters'
import MISMetricCards from './MISMetricCards'
import ServiceTrendChart from './ServiceTrendChart'
import ServiceDistributionChart from './ServiceDistributionChart'
import TATPerformancePanel from './TATPerformancePanel'
import WarrantyAnalysisPanel from './WarrantyAnalysisPanel'
import OperationalCostSummary from './OperationalCostSummary'
import ProductPerformanceTable from './ProductPerformanceTable'
import MISReportPrintSheet from './MISReportPrintSheet'
import './oemReports.css'

export default function OEMMISReports({
  oem,
  jobs = [],
  products = [],
  partsUsage = [],
  invoices = [],
  selectedCategory = 'all',
  onSelectCategory,
}) {
  const defaultEnd = useMemo(() => toLocalIsoDate(new Date()), [])
  const defaultStart = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - 29)
    return toLocalIsoDate(d)
  }, [])

  const [rangeMode, setRangeMode] = useState('90d')
  const [customStart, setCustomStart] = useState(defaultStart)
  const [customEnd, setCustomEnd] = useState(defaultEnd)
  const [modelFilter, setModelFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [warrantyFilter, setWarrantyFilter] = useState('all')
  const [granularity, setGranularity] = useState('weekly')
  const [perfMode, setPerfMode] = useState('product')
  const [showInfo, setShowInfo] = useState(false)

  const oemCategories = useMemo(
    () => (Array.isArray(oem?.categories) ? oem.categories : []),
    [oem],
  )
  const availableModels = useMemo(
    () => getActiveOemModels(products, selectedCategory),
    [products, selectedCategory],
  )

  // Reset dependent model filter if category switches and excludes current model
  useEffect(() => {
    if (
      modelFilter !== 'all' &&
      !availableModels.some((m) => m.id === modelFilter)
    ) {
      setModelFilter('all')
    }
  }, [availableModels, modelFilter])

  const bounds = useMemo(
    () => resolveDateBounds({ rangeMode, customStart, customEnd }),
    [rangeMode, customStart, customEnd],
  )

  const filteredJobs = useMemo(
    () =>
      bounds.valid
        ? filterOemMisJobs({
            jobs,
            startMs: bounds.startMs,
            endMs: bounds.endMs,
            selectedCategory,
            modelFilter,
            typeFilter,
            warrantyFilter,
          })
        : [],
    [jobs, bounds, selectedCategory, modelFilter, typeFilter, warrantyFilter],
  )

  const kpis = useMemo(() => computeOemMisKpis({ jobs: filteredJobs }), [filteredJobs])

  const comparisons = useMemo(
    () =>
      computeOemPreviousComparisons({
        allJobs: jobs,
        bounds,
        selectedCategory,
        modelFilter,
        typeFilter,
        warrantyFilter,
        currentKpis: kpis,
      }),
    [jobs, bounds, selectedCategory, modelFilter, typeFilter, warrantyFilter, kpis],
  )

  const trendSeries = useMemo(
    () => computeGroupedTrendSeries({ jobs: filteredJobs, bounds, granularity }),
    [filteredJobs, bounds, granularity],
  )

  const serviceDist = useMemo(
    () => computeServiceTypeDistribution(filteredJobs),
    [filteredJobs],
  )

  const tatBreakdown = useMemo(
    () => computeDetailedTatBreakdown({ jobs: filteredJobs }),
    [filteredJobs],
  )

  const warrantyAnalysis = useMemo(
    () => computeDetailedWarrantyAnalysis(filteredJobs),
    [filteredJobs],
  )

  const costs = useMemo(
    () => computeOperationalCosts({ filteredJobs, partsUsage, invoices }),
    [filteredJobs, partsUsage, invoices],
  )

  const productRows = useMemo(
    () => buildOemPerformanceBreakdown({ jobs: filteredJobs, products, mode: 'product' }),
    [filteredJobs, products],
  )
  const categoryRows = useMemo(
    () => buildOemPerformanceBreakdown({ jobs: filteredJobs, products, mode: 'category' }),
    [filteredJobs, products],
  )
  const serviceTypeRows = useMemo(
    () => buildOemPerformanceBreakdown({ jobs: filteredJobs, products, mode: 'service_type' }),
    [filteredJobs, products],
  )

  const activePerfRows =
    perfMode === 'category'
      ? categoryRows
      : perfMode === 'service_type'
        ? serviceTypeRows
        : productRows

  const insights = useMemo(
    () =>
      computeOemMisInsights({
        serviceDistRows: serviceDist.rows,
        productRows,
        warrantyByCategory: warrantyAnalysis.byCategory,
        categoryRows,
      }),
    [serviceDist.rows, productRows, warrantyAnalysis.byCategory, categoryRows],
  )

  const rangeLabel = useMemo(() => {
    if (rangeMode === '7d') return 'Last 7 days'
    if (rangeMode === '30d') return 'Last 30 days'
    if (rangeMode === '90d') return 'Last 90 days'
    return `${customStart} to ${customEnd}`
  }, [rangeMode, customStart, customEnd])

  const activeFilterChips = useMemo(() => {
    const chips = []
    if (rangeMode !== '90d') {
      chips.push({
        key: 'range',
        label: rangeLabel,
        onClear: () => setRangeMode('90d'),
      })
    }
    if (selectedCategory !== 'all') {
      chips.push({
        key: 'category',
        label: getServiceById(selectedCategory)?.name || selectedCategory,
        onClear: () => onSelectCategory?.('all'),
      })
    }
    if (modelFilter !== 'all') {
      const m = products.find((p) => p.id === modelFilter)
      chips.push({
        key: 'model',
        label: m?.sku || m?.name || 'Model',
        onClear: () => setModelFilter('all'),
      })
    }
    if (typeFilter !== 'all') {
      chips.push({
        key: 'type',
        label: typeFilter,
        onClear: () => setTypeFilter('all'),
      })
    }
    if (warrantyFilter !== 'all') {
      chips.push({
        key: 'wty',
        label: WARRANTY_LABELS[warrantyFilter] || warrantyFilter,
        onClear: () => setWarrantyFilter('all'),
      })
    }
    return chips
  }, [
    rangeMode,
    rangeLabel,
    selectedCategory,
    onSelectCategory,
    modelFilter,
    products,
    typeFilter,
    warrantyFilter,
  ])

  const appliedFiltersText =
    activeFilterChips.length > 0
      ? activeFilterChips.map((c) => c.label).join(' · ')
      : 'All categories, models, service types & warranty statuses'

  const perfModeLabel =
    perfMode === 'category'
      ? 'By category'
      : perfMode === 'service_type'
        ? 'By service type'
        : 'By product model'

  function handleClearAll() {
    setRangeMode('90d')
    setCustomStart(defaultStart)
    setCustomEnd(defaultEnd)
    setModelFilter('all')
    setTypeFilter('all')
    setWarrantyFilter('all')
    onSelectCategory?.('all')
  }

  function handleExportCsv() {
    const slug = bounds.slug || 'report'
    const headers = [
      perfModeLabel.replace('By ', ''),
      'Details',
      'Total Tickets',
      'Completed Tickets',
      'In-Warranty Tickets',
      'Avg TAT',
      'Completion Rate (%)',
    ]
    const rows = activePerfRows.map((r) => [
      r.name,
      r.subtitle,
      r.total,
      r.completed,
      r.warrantyCount,
      formatMisTatHours(r.avgTatHours),
      r.completionRate !== null ? r.completionRate.toFixed(1) : '—',
    ])
    triggerCsvDownload(
      `onit-oem-mis-${slug}-${perfMode}.csv`,
      toCsv(headers, rows),
    )
  }

  function handleExportFinancialCsv() {
    const slug = bounds.slug || 'report'
    const jobIds = new Set(filteredJobs.map((j) => j.id))
    const matchedParts = partsUsage.filter((u) => jobIds.has(u.jobId))
    const matchedInvoices = invoices.filter((inv) => jobIds.has(inv.jobId) && inv.status !== 'void')

    const headers = ['Record Type', 'Reference', 'Ticket ID', 'Status', 'Amount (INR)']
    const rows = [
      ...matchedParts.map((p) => ['Parts usage', p.partName, p.jobId, 'logged', p.totalCost]),
      ...matchedInvoices.map((inv) => [
        'Invoice',
        inv.id,
        inv.jobId,
        inv.status,
        inv.status === 'paid' ? inv.total : (inv.balanceDue ?? inv.total ?? 0),
      ]),
    ]
    triggerCsvDownload(`onit-oem-financials-${slug}.csv`, toCsv(headers, rows))
  }

  const canExport = bounds.valid && activePerfRows.length > 0

  return (
    <div className="oem-mis">
      {/* 1. Page Header */}
      <header className="mis-page-head no-print">
        <div className="mis-head-copy">
          <div className="mis-title-row">
            <h1 className="mis-page-title">MIS Reports &amp; Analytics</h1>
            <button
              type="button"
              className="mis-info-btn"
              aria-expanded={showInfo}
              aria-label="About reporting calculations"
              title="About reporting calculations"
              onClick={() => setShowInfo((v) => !v)}
            >
              <Info size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="mis-page-subtitle">
            Monitor product performance, warranty activity, service efficiency and operational costs.
          </p>
        </div>

        <div className="mis-head-actions">
          <button
            type="button"
            className="mis-outline-btn"
            disabled={!canExport}
            onClick={handleExportCsv}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            className="mis-outline-btn is-primary"
            disabled={!bounds.valid || filteredJobs.length === 0}
            onClick={() => window.print()}
          >
            <Printer size={15} aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </header>

      {/* Discreet expandable reporting disclosure */}
      {showInfo && (
        <div className="mis-info-banner no-print" role="note">
          <Info size={15} aria-hidden="true" />
          <p>
            All figures derive live from local browser prototype records for{' '}
            <strong>{oem?.companyName || 'this OEM account'}</strong>. Unavailable values display
            as &ldquo;—&rdquo;. Demo SLA targets and warranty snapshots are illustrative — not
            official commitments or audited financials.
          </p>
        </div>
      )}

      {/* 2. Compact Filter Toolbar */}
      <MISReportFilters
        rangeMode={rangeMode}
        customStart={customStart}
        customEnd={customEnd}
        dateError={bounds.valid ? '' : bounds.error}
        categories={oemCategories}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        models={availableModels}
        modelFilter={modelFilter}
        typeFilter={typeFilter}
        warrantyFilter={warrantyFilter}
        activeFilterChips={activeFilterChips}
        onRangeModeChange={setRangeMode}
        onCustomStartChange={setCustomStart}
        onCustomEndChange={setCustomEnd}
        onModelChange={setModelFilter}
        onTypeChange={setTypeFilter}
        onWarrantyChange={setWarrantyFilter}
        onClearAll={handleClearAll}
      />

      {/* Empty Filter State */}
      {bounds.valid && filteredJobs.length === 0 ? (
        <section className="mis-empty-state no-print" role="status">
          <h2>No service activity found for the selected filters.</h2>
          <p>
            Try expanding the date range, choosing all models or clearing one of the active
            filters.
          </p>
          <button type="button" className="mis-reset-cta" onClick={handleClearAll}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset filters</span>
          </button>
        </section>
      ) : bounds.valid ? (
        <div className="mis-content-stack no-print">
          {/* 3. Four Primary KPI Cards */}
          <MISMetricCards
            kpis={kpis}
            trendSeries={trendSeries}
            comparisons={comparisons}
          />

          {/* 4 & 5. Service Request Trends (65%) + Service Distribution (35%) */}
          <div className="mis-charts-grid">
            <ServiceTrendChart
              data={trendSeries}
              granularity={granularity}
              onGranularityChange={setGranularity}
            />
            <ServiceDistributionChart
              rows={serviceDist.rows}
              total={serviceDist.total}
              activeType={typeFilter}
              topInsight={insights.topServiceType}
              onSelectType={setTypeFilter}
            />
          </div>

          {/* 6 & 7. TAT Performance + Warranty Analysis */}
          <div className="mis-dual-grid">
            <TATPerformancePanel
              tat={tatBreakdown}
              longestTatInsight={insights.longestTatCategory}
            />
            <WarrantyAnalysisPanel
              analysis={warrantyAnalysis}
              activeWarranty={warrantyFilter}
              activeCategory={selectedCategory}
              topWarrantyInsight={insights.topWarrantyCat}
              onSelectWarranty={setWarrantyFilter}
              onSelectCategory={onSelectCategory}
            />
          </div>

          {/* 8. Dark Teal Financial Summary Panel */}
          <OperationalCostSummary
            costs={costs}
            onExportFinancialCsv={handleExportFinancialCsv}
          />

          {/* 9. Interactive Performance Breakdown Table */}
          <ProductPerformanceTable
            rows={activePerfRows}
            mode={perfMode}
            onModeChange={setPerfMode}
          />

          {/* Subtle footnote */}
          <p className="mis-footnote">
            Metrics reflect local prototype records for {oem?.companyName || 'this manufacturer'}.
            Zero denominators and missing timestamps display as &ldquo;—&rdquo;.
          </p>
        </div>
      ) : null}

      {/* Print / Save PDF Sheet (hidden on screen, sole visible surface in @media print) */}
      <MISReportPrintSheet
        companyName={oem?.companyName}
        rangeLabel={rangeLabel}
        appliedFiltersText={appliedFiltersText}
        kpis={kpis}
        costs={costs}
        tat={tatBreakdown}
        perfModeLabel={perfModeLabel}
        perfRows={activePerfRows}
      />
    </div>
  )
}
