import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Plus, ShieldCheck } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  computeComplaintCounts,
  enrichCorporateComplaints,
  filterAndSortComplaints,
  getAvailableComplaintCategories,
} from '../../../utils/corporateComplaints'
import TicketDrawer from '../TicketDrawer'
import ComplaintSummaryCards from './ComplaintSummaryCards'
import ComplaintFilters from './ComplaintFilters'
import ComplaintTable from './ComplaintTable'
import ComplaintDetailsDrawer from './ComplaintDetailsDrawer'
import RaiseComplaintDrawer from './RaiseComplaintDrawer'
import './corporateComplaints.css'

export default function CorporateComplaintsPage({
  session,
  jobs = [],
  sites = [],
  selectedSiteId = 'all',
}) {
  const { selectors, actions } = usePlatform()
  const rawComplaints = selectors.complaintsForSession(session)

  const [statusFilter, setStatusFilter] = useState('all')
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('unresolved')
  const [selectedComplaintId, setSelectedComplaintId] = useState('')
  const [raiseOpen, setRaiseOpen] = useState(false)
  const [ticketJob, setTicketJob] = useState(null)
  const [pendingViewId, setPendingViewId] = useState('')

  const lastTriggerRef = useRef(null)

  const enrichedAll = useMemo(
    () =>
      enrichCorporateComplaints({
        complaints: rawComplaints,
        jobs,
        sites,
        selectedSiteId,
      }),
    [rawComplaints, jobs, sites, selectedSiteId],
  )

  const counts = useMemo(() => computeComplaintCounts(enrichedAll), [enrichedAll])
  const categories = useMemo(
    () => getAvailableComplaintCategories(enrichedAll),
    [enrichedAll],
  )
  const hasTimestamps = useMemo(
    () => enrichedAll.some((c) => typeof c.createdAt === 'number' && Number.isFinite(c.createdAt)),
    [enrichedAll],
  )

  const filtered = useMemo(
    () =>
      filterAndSortComplaints(enrichedAll, {
        statusFilter,
        category,
        search,
        sortBy,
      }),
    [enrichedAll, statusFilter, category, search, sortBy],
  )

  const selectedComplaint = selectedComplaintId
    ? enrichedAll.find((c) => c.id === selectedComplaintId) || null
    : null

  // When a new complaint is created from the drawer, open its details once state updates
  useEffect(() => {
    if (!pendingViewId) return
    const match = enrichedAll.find((c) => c.id === pendingViewId)
    if (match) {
      setSelectedComplaintId(match.id)
      setPendingViewId('')
    }
  }, [pendingViewId, enrichedAll])

  const isFiltered = statusFilter !== 'all' || category !== 'all' || Boolean(search.trim())
  const allResolved = counts.total > 0 && counts.open === 0 && counts.investigating === 0

  function handleClearFilters() {
    setStatusFilter('all')
    setCategory('all')
    setSearch('')
  }

  function handleSelectComplaint(cmp, triggerEl) {
    lastTriggerRef.current = triggerEl || null
    setSelectedComplaintId(cmp.id)
  }

  function handleCloseDetails() {
    setSelectedComplaintId('')
    window.requestAnimationFrame(() => {
      lastTriggerRef.current?.focus?.()
    })
  }

  function handleSubmitComplaint({ jobId, category: cat, description, submissionKey }) {
    const beforeIds = new Set(rawComplaints.map((c) => c.id))
    actions.raiseComplaint({
      jobId,
      raisedByRole: session.role,
      raisedById: session.userId,
      category: cat,
      description,
      submissionKey,
    })
    // Compute predicted ref format from current state (real record is read when state updates)
    const fallbackMatch = selectors
      .complaintsForSession(session)
      .find((c) => !beforeIds.has(c.id))
    if (fallbackMatch) return fallbackMatch
    return { submissionKey, status: 'open' }
  }

  // Track latest created complaint matched by submissionKey cleanly
  const [lastSubmissionKey, setLastSubmissionKey] = useState('')
  const newlyCreatedComplaint = useMemo(() => {
    if (!lastSubmissionKey) return null
    return rawComplaints.find((c) => c.submissionKey === lastSubmissionKey) || null
  }, [rawComplaints, lastSubmissionKey])

  function handleRaiseSubmit(payload) {
    setLastSubmissionKey(payload.submissionKey)
    handleSubmitComplaint(payload)
    return { id: '', submissionKey: payload.submissionKey, status: 'open' }
  }

  return (
    <div className="corp-complaints">
      {/* 1. Page Header */}
      <header className="cc-page-head">
        <div>
          <h1 className="cc-page-title">Complaints &amp; Resolution</h1>
          <p className="cc-page-subtitle">
            Track reported issues, monitor progress and raise new complaints.
          </p>
        </div>
        <button
          type="button"
          className="cc-raise-btn"
          onClick={() => {
            setLastSubmissionKey('')
            setRaiseOpen(true)
          }}
        >
          <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
          <span>Raise complaint</span>
        </button>
      </header>

      {/* 2. Interactive Summary Cards */}
      <ComplaintSummaryCards
        counts={counts}
        statusFilter={statusFilter}
        onSelectStatus={setStatusFilter}
      />

      {allResolved && (
        <div className="cc-all-resolved" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>All reported complaints for this scope are resolved.</span>
        </div>
      )}

      {/* 3. Management Toolbar (only when complaints exist) */}
      {counts.total > 0 && (
        <ComplaintFilters
          search={search}
          category={category}
          categories={categories}
          sortBy={sortBy}
          hasTimestamps={hasTimestamps}
          isFiltered={isFiltered}
          shownCount={filtered.length}
          totalCount={counts.total}
          onSearchChange={setSearch}
          onCategoryChange={setCategory}
          onSortChange={setSortBy}
          onClear={handleClearFilters}
        />
      )}

      {/* 4. Complaint List / Empty States */}
      {counts.total === 0 ? (
        <section className="cc-empty-state">
          <span className="cc-empty-icon" aria-hidden="true">
            <ShieldCheck size={28} strokeWidth={1.8} />
          </span>
          <h2>No complaints yet</h2>
          <p>Reported issues and their resolution progress will appear here.</p>
          <button
            type="button"
            className="cc-raise-btn"
            onClick={() => {
              setLastSubmissionKey('')
              setRaiseOpen(true)
            }}
          >
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
            <span>Raise complaint</span>
          </button>
        </section>
      ) : filtered.length === 0 ? (
        <section className="cc-empty-state" role="status">
          <h2>No matching complaints found.</h2>
          <p>Try adjusting your search, category or status filter.</p>
          <button type="button" className="cc-btn-outline" onClick={handleClearFilters}>
            Clear filters
          </button>
        </section>
      ) : (
        <ComplaintTable
          complaints={filtered}
          hasTimestamps={hasTimestamps}
          onSelectComplaint={handleSelectComplaint}
        />
      )}

      {/* 5. Complaint Details Drawer */}
      <ComplaintDetailsDrawer
        complaint={selectedComplaint}
        onClose={handleCloseDetails}
        onViewRequest={(job) => {
          setSelectedComplaintId('')
          setTicketJob(job)
        }}
      />

      {/* 6. Raise Complaint Drawer */}
      <RaiseComplaintDrawer
        open={raiseOpen}
        jobs={jobs}
        selectedSiteId={selectedSiteId}
        createdComplaintOverride={newlyCreatedComplaint}
        onClose={() => {
          setRaiseOpen(false)
          setLastSubmissionKey('')
        }}
        onSubmitComplaint={handleRaiseSubmit}
        onViewCreatedComplaint={(id) => {
          setRaiseOpen(false)
          setLastSubmissionKey('')
          setPendingViewId(id)
        }}
      />

      {/* Reuses existing Corporate Request Details Drawer */}
      <TicketDrawer
        job={ticketJob}
        complaints={rawComplaints}
        onClose={() => setTicketJob(null)}
      />
    </div>
  )
}
