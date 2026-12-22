import { useMemo, useState } from 'react'
import { Download, Info, RotateCcw } from 'lucide-react'
import {
  buildCategoryPerformance,
  buildReportInsights,
  buildSitePerformanceRows,
  computeDistributionGroups,
  computePreviousPeriodComparison,
  computeReportMetrics,
  filterReportJobs,
  formatResolutionDuration,
  resolveDateBounds,
  toLocalIsoDate,
  computeGroupedTrendSeries,
} from '../../../utils/corporateReports'
import { toCsv, triggerCsvDownload } from '../../../utils/csv'
import ReportFilters from './ReportFilters'
import ReportMetricCards from './ReportMetricCards'
import RequestTrendChart from './RequestTrendChart'
import RequestDistributionChart from './RequestDistributionChart'
import ReportInsights from './ReportInsights'
import PerformanceBreakdown from './PerformanceBreakdown'
import './corporateReports.css'

export default function CorporateReportsPage({
  jobs = [],
  invoices = [],
  sites = [],
  selectedSiteId = 'all',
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
  const [serviceId, setServiceId] = useState('all')
  const [granularity, setGranularity] = useState('weekly')
  const [breakdownMode, setBreakdownMode] = useState('service')

  const activeSites = useMemo(
    () => (Array.isArray(sites) ? sites.filter((s) => !s.archived) : []),
    [sites],
  )
  const activeSiteName = useMemo(() => {
    if (selectedSiteId === 'all') return 'All Sites'
    return activeSites.find((s) => s.id === selectedSiteId)?.name || 'Selected Site'
  }, [activeSites, selectedSiteId])

  const bounds = useMemo(
    () => resolveDateBounds({ rangeMode, customStart, customEnd }),
    [rangeMode, customStart, customEnd],
  )

  const filteredJobs = useMemo(
    () =>
      bounds.valid
        ? filterReportJobs({
            jobs,
            startMs: bounds.startMs,
            endMs: bounds.endMs,
            siteId: selectedSiteId,
            serviceId,
          })
        : [],
    [jobs, bounds, selectedSiteId, serviceId],
  )

  const metrics = useMemo(
    () => computeReportMetrics({ filteredJobs, invoices }),
    [filteredJobs, invoices],
  )

  const comparison = useMemo(
    () =>
      computePreviousPeriodComparison({
        allJobs: jobs,
        bounds,
        siteId: selectedSiteId,
        serviceId,
        currentCount: metrics.total,
      }),
    [jobs, bounds, selectedSiteId, serviceId, metrics.total],
  )

  const trendSeries = useMemo(
    () => computeGroupedTrendSeries({ jobs: filteredJobs, bounds, granularity }),
    [filteredJobs, bounds, granularity],
  )

  const distribution = useMemo(
    () => computeDistributionGroups(filteredJobs),
    [filteredJobs],
  )

  const categoryRows = useMemo(
    () => buildCategoryPerformance(filteredJobs),
    [filteredJobs],
  )

  const siteRows = useMemo(
    () => buildSitePerformanceRows(activeSites, filteredJobs),
    [activeSites, filteredJobs],
  )

  const showSiteToggle = selectedSiteId === 'all' && siteRows.length > 1
  const effectiveMode = showSiteToggle ? breakdownMode : 'service'

  const insights = useMemo(
    () =>
      buildReportInsights({
        byCategory: categoryRows,
        outstandingAmount: metrics.outstandingAmount,
        outstandingInvoiceCount: metrics.outstandingInvoiceCount,
      }),
    [categoryRows, metrics.outstandingAmount, metrics.outstandingInvoiceCount],
  )

  const isFiltered = rangeMode !== '90d' || serviceId !== 'all'

  function handleResetFilters() {
    setRangeMode('90d')
    setCustomStart(defaultStart)
    setCustomEnd(defaultEnd)
    setServiceId('all')
    setGranularity('weekly')
  }

  function handleExportCsv() {
    const slug = bounds.slug || 'report'
    if (effectiveMode === 'site') {
      const headers = [
        'Business Site',
        'Total Requests',
        'Completed',
        'Active',
        'Cancelled',
        'Other',
        'Completion Rate (%)',
        'Avg Resolution Time',
      ]
      const rows = siteRows.map((r) => [
        r.name,
        r.total,
        r.completed,
        r.active,
        r.cancelled,
        r.other,
        r.completionRate.toFixed(1),
        formatResolutionDuration(r.avgResolutionHours),
      ])
      triggerCsvDownload(`onit-corporate-report-${slug}-by-site.csv`, toCsv(headers, rows))
      return
    }

    const headers = [
      'Service Category',
      'Total Requests',
      'Completed',
      'Active',
      'Cancelled',
      'Other',
      'Completion Rate (%)',
      'Avg Resolution Time',
    ]
    const rows = categoryRows.map((c) => [
      c.name,
      c.total,
      c.completed,
      c.active,
      c.cancelled,
      c.other,
      c.completionRate.toFixed(1),
      formatResolutionDuration(c.avgResolutionHours),
    ])
    triggerCsvDownload(`onit-corporate-report-${slug}-by-service.csv`, toCsv(headers, rows))
  }

  const canExport =
    bounds.valid && (effectiveMode === 'site' ? siteRows.length > 0 : categoryRows.length > 0)

  return (
    <div className="corp-reports">
      {/* 1. Page Header */}
      <header className="cr-page-head">
        <div>
          <h1 className="cr-page-title">Reports &amp; Analytics</h1>
          <p className="cr-page-subtitle">
            Monitor service performance, resolution times and spending across your business
            locations.
          </p>
        </div>

        <button
          type="button"
          className="cr-export-btn"
          disabled={!canExport}
          onClick={handleExportCsv}
        >
          <Download size={15} aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </header>

      {/* 2. Compact Filter Toolbar */}
      <ReportFilters
        rangeMode={rangeMode}
        customStart={customStart}
        customEnd={customEnd}
        serviceId={serviceId}
        dateError={bounds.valid ? '' : bounds.error}
        activeSiteName={activeSiteName}
        isFiltered={isFiltered}
        onRangeModeChange={setRangeMode}
        onCustomStartChange={setCustomStart}
        onCustomEndChange={setCustomEnd}
        onServiceChange={setServiceId}
        onReset={handleResetFilters}
      />

      {/* Empty Filter State */}
      {bounds.valid && filteredJobs.length === 0 ? (
        <section className="cr-empty-state" role="status">
          <h2>No requests found for the selected filters.</h2>
          <p>Try expanding the date range, choosing all services or switching sites.</p>
          {isFiltered && (
            <button type="button" className="cr-reset-btn is-primary" onClick={handleResetFilters}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </section>
      ) : (
        <>
          {/* 3. Four Interactive Statistics Cards */}
          <ReportMetricCards
            metrics={metrics}
            trendSeries={trendSeries}
            comparison={comparison}
          />

          {/* 4 & 5. Two-Column Analytics Grid (65% / 35%) */}
          <div className="cr-charts-grid">
            <RequestTrendChart
              data={trendSeries}
              granularity={granularity}
              onGranularityChange={setGranularity}
            />
            <RequestDistributionChart groups={distribution} total={metrics.total} />
          </div>

          {/* 6. Dynamic Dark Teal Key Insights Panel */}
          <ReportInsights insights={insights} />

          {/* 7 & 8. Service / Site Performance Breakdown */}
          <PerformanceBreakdown
            serviceRows={categoryRows}
            siteRows={siteRows}
            mode={effectiveMode}
            showModeToggle={showSiteToggle}
            onModeChange={setBreakdownMode}
          />
        </>
      )}

      {/* Discreet Sample-Data Disclosure */}
      <footer className="cr-disclosure" role="note">
        <Info size={14} aria-hidden="true" />
        <span>
          Prototype reporting note: all metrics, charts and resolution times are computed from
          local demonstration timestamps and records.
        </span>
      </footer>
    </div>
  )
}
