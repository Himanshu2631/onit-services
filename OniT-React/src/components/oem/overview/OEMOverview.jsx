import { useEffect, useMemo, useState } from 'react'
import { usePlatform } from '../../../context/AppContext'
import { computeOemOverviewBundle } from '../../../utils/oemOverview'
import TicketDetailsDrawer from '../tickets/TicketDetailsDrawer'
import '../tickets/oemTickets.css'
import OEMGreeting from './OEMGreeting'
import OEMOverviewMetrics from './OEMOverviewMetrics'
import ServiceOperationsPanel from './ServiceOperationsPanel'
import OEMAttentionPanel from './OEMAttentionPanel'
import PriorityTicketQueue from './PriorityTicketQueue'
import ServiceTrendChart from './ServiceTrendChart'
import WarrantyOverview from './WarrantyOverview'
import ProductServiceActivity from './ProductServiceActivity'
import ResolutionPerformance from './ResolutionPerformance'
import './oemOverview.css'

export default function OEMOverview({
  oemName,
  products = [],
  jobs = [],
  partsUsage = [],
  invoices = [],
  selectedCategory = 'all',
  rangeDays = 30,
  onRangeDaysChange,
}) {
  const { state } = usePlatform()
  const [selectedTicketId, setSelectedTicketId] = useState('')
  const [lastUpdatedAt, setLastUpdatedAt] = useState(() => Date.now())

  const bundle = useMemo(
    () =>
      computeOemOverviewBundle({
        jobs,
        products,
        providers: state.serviceProviders,
        partsUsage,
        invoices,
        selectedCategory,
        rangeDays,
        now: lastUpdatedAt,
      }),
    [jobs, products, state.serviceProviders, partsUsage, invoices, selectedCategory, rangeDays, lastUpdatedAt],
  )

  // Reflect actual client-side recalculations when ticket data or category changes
  useEffect(() => {
    setLastUpdatedAt(Date.now())
  }, [jobs, products, selectedCategory, rangeDays])

  const selectedTicketRow = selectedTicketId
    ? bundle.ticketRows.find((r) => r.id === selectedTicketId) || null
    : null

  return (
    <div className="oem-overview">
      {/* 1. Personalised Greeting */}
      <OEMGreeting
        oemName={oemName}
        summarySentence={bundle.summarySentence}
        selectedCategory={selectedCategory}
        lastUpdatedAt={lastUpdatedAt}
      />

      {/* 2. Four Colour-Coded Primary KPI Cards */}
      <OEMOverviewMetrics kpis={bundle.kpis} />

      {/* 3. Operational Section (60/40 Desktop; Attention first on Mobile via CSS grid order) */}
      <div className="oo-ops-grid">
        <div className="oo-ops-left">
          <ServiceOperationsPanel tatSummary={bundle.tatSummary} />
        </div>
        <div className="oo-ops-right">
          <OEMAttentionPanel rows={bundle.attentionRows} />
        </div>
      </div>

      {/* 4. Priority Ticket Queue */}
      <PriorityTicketQueue
        tickets={bundle.priorityTickets}
        onSelectTicket={(row) => setSelectedTicketId(row.id)}
      />

      {/* 5. Analytics Section (65/35 Desktop) */}
      <div className="oo-analytics-grid">
        <ServiceTrendChart
          data={bundle.trendData}
          rangeDays={rangeDays}
          onRangeDaysChange={onRangeDaysChange}
        />
        <WarrantyOverview
          total={bundle.warrantyOverview.total}
          rows={bundle.warrantyOverview.rows}
        />
      </div>

      {/* 6. Performance Section (50/50 Desktop) */}
      <div className="oo-perf-grid">
        <ProductServiceActivity
          totalTickets={bundle.productActivity.totalTickets}
          rows={bundle.productActivity.rows}
        />
        <ResolutionPerformance
          tatPerf={bundle.tatPerf}
          avgTatHours={bundle.kpis.avgTatHours}
        />
      </div>

      {/* Reused Service Tickets Details Drawer */}
      <TicketDetailsDrawer
        row={selectedTicketRow}
        initialTab="overview"
        onClose={() => setSelectedTicketId('')}
      />
    </div>
  )
}
