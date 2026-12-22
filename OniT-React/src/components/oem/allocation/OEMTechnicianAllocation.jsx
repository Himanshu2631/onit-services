import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Info, RotateCcw, Search, X } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  buildTechnicianWorkloadRows,
  checkProviderEligibility,
  computeAllocationSummary,
  enrichUnassignedQueue,
  filterAndSortAllocationQueue,
  PRIORITY_ORDER,
} from '../../../utils/oemAllocation'
import { VALID_OEM_SERVICE_TYPES } from '../../../utils/oemAnalytics'
import OemTicketDrawer from '../OemTicketDrawer'
import AllocationSummaryCards from './AllocationSummaryCards'
import AllocationTicketCard from './AllocationTicketCard'
import TechnicianRecommendationPanel from './TechnicianRecommendationPanel'
import AssignmentConfirmation from './AssignmentConfirmation'
import TechnicianWorkloadView from './TechnicianWorkloadView'
import './oemAllocation.css'

export default function OEMTechnicianAllocation({
  oem,
  jobs = [],
  products = [],
  partsUsage = [],
  invoices = [],
}) {
  const { state, actions } = usePlatform()
  const toastTimerRef = useRef(null)

  const [tab, setTab] = useState('queue')
  const [showMatchingInfo, setShowMatchingInfo] = useState(false)
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [serviceTypeFilter, setServiceTypeFilter] = useState('all')
  const [eligibilityFilter, setEligibilityFilter] = useState('all')
  const [tatFocus, setTatFocus] = useState('all')
  const [sortBy, setSortBy] = useState('urgency')
  const [activeCard, setActiveCard] = useState('')

  const [selectedTicketId, setSelectedTicketId] = useState('')
  const [selectedCandidateId, setSelectedCandidateId] = useState('')
  const [mobileRecOpen, setMobileRecOpen] = useState(false)
  const [confirmPending, setConfirmPending] = useState(null)
  const [ticketJob, setTicketJob] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const oemCategories = useMemo(
    () => (Array.isArray(oem?.categories) ? oem.categories : []),
    [oem],
  )

  const queue = useMemo(
    () =>
      enrichUnassignedQueue({
        oemJobs: jobs,
        allJobs: state.jobs,
        products,
        providers: state.serviceProviders,
      }),
    [jobs, state.jobs, products, state.serviceProviders],
  )

  const summary = useMemo(() => computeAllocationSummary(queue), [queue])

  const filteredQueue = useMemo(
    () =>
      filterAndSortAllocationQueue(queue, {
        search,
        priorityFilter,
        serviceTypeFilter,
        eligibilityFilter,
        tatFocus,
        sortBy,
      }),
    [queue, search, priorityFilter, serviceTypeFilter, eligibilityFilter, tatFocus, sortBy],
  )

  const workloadRows = useMemo(
    () =>
      buildTechnicianWorkloadRows({
        providers: state.serviceProviders,
        allJobs: state.jobs,
        oemJobs: jobs,
        oemCategories,
      }),
    [state.serviceProviders, state.jobs, jobs, oemCategories],
  )

  // Keep selected ticket valid as queue updates
  useEffect(() => {
    if (filteredQueue.length === 0) {
      setSelectedTicketId('')
      setSelectedCandidateId('')
      return
    }
    if (!filteredQueue.some((i) => i.id === selectedTicketId)) {
      setSelectedTicketId(filteredQueue[0].id)
      setSelectedCandidateId(filteredQueue[0].rankedCandidates[0]?.provider.id || '')
    }
  }, [filteredQueue, selectedTicketId])

  const selectedItem = filteredQueue.find((i) => i.id === selectedTicketId) || null
  const isFiltered =
    Boolean(search.trim()) ||
    priorityFilter !== 'all' ||
    serviceTypeFilter !== 'all' ||
    eligibilityFilter !== 'all' ||
    tatFocus !== 'all'

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleSelectCard(key) {
    if (key === 'eligible') {
      setTab('workload')
      setActiveCard(key)
      return
    }
    setTab('queue')
    if (activeCard === key) {
      setActiveCard('')
      setPriorityFilter('all')
      setTatFocus('all')
      return
    }
    setActiveCard(key)
    if (key === 'unassigned') {
      setPriorityFilter('all')
      setTatFocus('all')
    } else if (key === 'urgent') {
      setPriorityFilter('Urgent')
      setTatFocus('all')
    } else if (key === 'at_risk') {
      setPriorityFilter('all')
      setTatFocus('at_risk_overdue')
    }
  }

  function handleClearFilters() {
    setSearch('')
    setPriorityFilter('all')
    setServiceTypeFilter('all')
    setEligibilityFilter('all')
    setTatFocus('all')
    setSortBy('urgency')
    setActiveCard('')
  }

  function handleConfirmAssign() {
    if (!confirmPending) return
    const { item, candidate } = confirmPending
    // Revalidate latest state before dispatching
    const latestJob = state.jobs.find((j) => j.id === item.id)
    const latestProv = state.serviceProviders.find((p) => p.id === candidate.provider.id)
    if (!latestJob || latestJob.assignedProviderId || ['completed', 'cancelled'].includes(latestJob.status)) {
      setConfirmPending(null)
      showToast('Ticket is no longer available for assignment.')
      return
    }
    const check = checkProviderEligibility(latestProv, latestJob, state.jobs)
    if (!check.eligible) {
      setConfirmPending(null)
      showToast(check.reasons[0] || 'Technician is no longer eligible.')
      return
    }

    actions.assignTechnician(latestJob.id, latestProv.id)
    setConfirmPending(null)
    setMobileRecOpen(false)
    showToast(`Assigned ${latestProv.name} to ticket #${latestJob.ref}.`)
  }

  return (
    <div className="oem-alloc">
      {/* 1. Page Header */}
      <header className="oal-page-head">
        <div>
          <h1 className="oal-page-title">Technician Allocation</h1>
          <p className="oal-page-subtitle">
            Assign eligible technicians, monitor workloads and prioritise urgent service requests.
          </p>
        </div>

        <button
          type="button"
          className="oal-how-btn"
          aria-expanded={showMatchingInfo}
          onClick={() => setShowMatchingInfo((v) => !v)}
        >
          <span>How matching works</span>
          <Info size={14} aria-hidden="true" />
        </button>
      </header>

      {showMatchingInfo && (
        <div className="oal-info-banner" role="note">
          <Info size={15} aria-hidden="true" />
          <div>
            <strong>Transparent rule-based eligibility</strong>
            <p>
              Technicians are checked against: required service skill (category), PIN code or
              area coverage, availability status, prior rejection history, and remaining job
              capacity. Eligible candidates are ordered by lower area distance and lower open
              workload — no AI scores or fabricated ratings are used.
            </p>
          </div>
        </div>
      )}

      {toast && (
        <div className="oal-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Summary Cards */}
      <AllocationSummaryCards
        summary={summary}
        activeCard={activeCard}
        onSelectCard={handleSelectCard}
      />

      {/* 3. Segmented View Switcher */}
      <div className="oal-seg" role="tablist" aria-label="Allocation workspace view">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'queue'}
          className={'oal-seg-btn' + (tab === 'queue' ? ' is-active' : '')}
          onClick={() => setTab('queue')}
        >
          Allocation queue ({summary.unassignedCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'workload'}
          className={'oal-seg-btn' + (tab === 'workload' ? ' is-active' : '')}
          onClick={() => setTab('workload')}
        >
          Technician workload ({workloadRows.length})
        </button>
      </div>

      {tab === 'queue' ? (
        <div className="oal-split">
          {/* Left Column: Unassigned Ticket Queue */}
          <section className="oal-queue-col" aria-label="Unassigned ticket queue">
            <div className="oal-queue-head">
              <h2>Unassigned tickets ({filteredQueue.length})</h2>
            </div>

            <div className="oal-toolbar-card">
              <div className="oal-search-wrap">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  className="oal-search-input"
                  placeholder="Search ticket, model or PIN code"
                  aria-label="Search ticket, model or PIN code"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    className="oal-search-clear"
                    aria-label="Clear search"
                    onClick={() => setSearch('')}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="oal-filter-fields">
                <select
                  className="oal-select"
                  aria-label="Filter by priority"
                  value={priorityFilter}
                  onChange={(e) => {
                    setPriorityFilter(e.target.value)
                    setActiveCard('')
                  }}
                >
                  <option value="all">All priorities</option>
                  {PRIORITY_ORDER.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>

                <select
                  className="oal-select"
                  aria-label="Filter by service type"
                  value={serviceTypeFilter}
                  onChange={(e) => setServiceTypeFilter(e.target.value)}
                >
                  <option value="all">All service types</option>
                  {VALID_OEM_SERVICE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                <select
                  className="oal-select"
                  aria-label="Filter by eligibility"
                  value={eligibilityFilter}
                  onChange={(e) => setEligibilityFilter(e.target.value)}
                >
                  <option value="all">All eligibility</option>
                  <option value="available">Technicians available</option>
                  <option value="none">No eligible technician</option>
                </select>

                <select
                  className="oal-select"
                  aria-label="Sort tickets"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="urgency">Urgency first</option>
                  <option value="nearest_deadline">Nearest deadline</option>
                  <option value="most_overdue">Most overdue</option>
                  <option value="oldest">Oldest first</option>
                  <option value="newest">Newest first</option>
                </select>

                {isFiltered && (
                  <button type="button" className="oal-clear-btn" onClick={handleClearFilters}>
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Clear filters</span>
                  </button>
                )}
              </div>
            </div>

            {filteredQueue.length === 0 ? (
              <div className="oal-empty-box" role="status">
                <h3>
                  {queue.length === 0
                    ? 'All active OEM tickets are assigned.'
                    : 'No tickets match your current filters.'}
                </h3>
                <p>
                  {queue.length === 0
                    ? 'New unassigned requests will appear here automatically.'
                    : 'Try clearing your search or adjusting the priority or eligibility filter.'}
                </p>
              </div>
            ) : (
              <div className="oal-queue-list">
                {filteredQueue.map((item) => (
                  <AllocationTicketCard
                    key={item.id}
                    item={item}
                    selected={item.id === selectedTicketId}
                    onSelect={(tid) => {
                      setSelectedTicketId(tid)
                      const next = filteredQueue.find((q) => q.id === tid)
                      setSelectedCandidateId(next?.rankedCandidates[0]?.provider.id || '')
                      if (window.innerWidth < 1024) setMobileRecOpen(true)
                    }}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Right Column: Sticky Recommendation Panel (desktop) */}
          <aside className="oal-rec-col">
            <TechnicianRecommendationPanel
              item={selectedItem}
              selectedCandidateId={selectedCandidateId}
              onSelectCandidate={setSelectedCandidateId}
              onAssignClick={(item, candidate) => setConfirmPending({ item, candidate })}
              onViewTicket={(job) => setTicketJob(job)}
            />
          </aside>
        </div>
      ) : (
        <TechnicianWorkloadView
          rows={workloadRows}
          oemCategories={oemCategories}
          onOpenTicket={(job) => setTicketJob(job)}
        />
      )}

      {/* Mobile Recommendation Drawer */}
      {mobileRecOpen && selectedItem && (
        <div className="oal-modal-layer is-drawer oal-mob-only" role="dialog" aria-modal="true" aria-label="Technician recommendations">
          <button
            type="button"
            className="oal-drawer-backdrop"
            aria-label="Close recommendations"
            onClick={() => setMobileRecOpen(false)}
          />
          <aside className="oal-drawer-panel is-flush">
            <TechnicianRecommendationPanel
              item={selectedItem}
              selectedCandidateId={selectedCandidateId}
              onSelectCandidate={setSelectedCandidateId}
              onAssignClick={(item, candidate) => setConfirmPending({ item, candidate })}
              onViewTicket={(job) => {
                setMobileRecOpen(false)
                setTicketJob(job)
              }}
              onCloseMobile={() => setMobileRecOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Assignment Confirmation Dialog */}
      <AssignmentConfirmation
        pending={confirmPending}
        onCancel={() => setConfirmPending(null)}
        onConfirm={handleConfirmAssign}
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
