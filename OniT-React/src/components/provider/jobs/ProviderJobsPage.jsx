import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CheckCircle2, Info, List, MapPin, RotateCcw, Search, X } from 'lucide-react'
import { serviceCatalog } from '../../../data/catalog'
import { usePlatform } from '../../../context/AppContext'
import {
  buildHeaderScheduleSummary,
  buildWeekDays,
  computeJobStatusCounts,
  enrichProviderJobs,
  filterAndSortProviderJobs,
  findNextAppointmentDate,
  getWeekStartMonday,
  selectFeaturedJob,
  shiftWeek,
  toLocalDateKey,
} from '../../../utils/providerJobs'
import WeeklyCalendarStrip from './WeeklyCalendarStrip'
import FeaturedJobCard from './FeaturedJobCard'
import JobCard from './JobCard'
import ScheduleTimelineView from './ScheduleTimelineView'
import './providerJobs.css'

const STATUS_TABS = [
  { key: 'all', label: 'All jobs' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
]

export default function ProviderJobsPage({
  provider,
  jobs = [],
  earnings = [],
  onOpenDetail,
  onExecute,
}) {
  const { actions } = usePlatform()
  const toastTimerRef = useRef(null)
  const todayKey = useMemo(() => toLocalDateKey(new Date()), [])

  const [viewMode, setViewMode] = useState('list')
  const [weekStart, setWeekStart] = useState(() => getWeekStartMonday(new Date()))
  const [selectedDateKey, setSelectedDateKey] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('scheduled')
  const [acceptingId, setAcceptingId] = useState('')
  const [directionsJob, setDirectionsJob] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(() => {
    setSelectedDateKey('')
    setStatusFilter('all')
    setServiceFilter('all')
    setSourceFilter('all')
    setSearch('')
    setDirectionsJob(null)
  }, [provider?.id])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const ownEnriched = useMemo(
    () =>
      enrichProviderJobs({
        jobs,
        earnings,
        providerId: provider?.id,
        provider,
      }),
    [jobs, earnings, provider],
  )

  const headerSummary = useMemo(
    () => buildHeaderScheduleSummary(ownEnriched, todayKey),
    [ownEnriched, todayKey],
  )
  const weekDays = useMemo(
    () => buildWeekDays(weekStart, ownEnriched, todayKey),
    [weekStart, ownEnriched, todayKey],
  )
  const statusCounts = useMemo(() => computeJobStatusCounts(ownEnriched), [ownEnriched])
  const nextAppointmentDate = useMemo(
    () => findNextAppointmentDate(ownEnriched, todayKey),
    [ownEnriched, todayKey],
  )

  const featuredJob = useMemo(() => {
    if (statusFilter !== 'all' && !['accepted', 'in_progress'].includes(statusFilter)) {
      return null
    }
    const candidate = selectFeaturedJob(ownEnriched, { selectedDateKey })
    if (!candidate) return null
    if (serviceFilter !== 'all' && candidate.serviceId !== serviceFilter) return null
    if (sourceFilter !== 'all' && candidate.source !== sourceFilter) return null
    if (search.trim() && !candidate.searchHaystack.includes(search.trim().toLowerCase())) {
      return null
    }
    return candidate
  }, [ownEnriched, selectedDateKey, statusFilter, serviceFilter, sourceFilter, search])

  const filtered = useMemo(
    () =>
      filterAndSortProviderJobs(ownEnriched, {
        selectedDateKey,
        statusFilter,
        serviceFilter,
        sourceFilter,
        search,
        sortBy,
      }),
    [ownEnriched, selectedDateKey, statusFilter, serviceFilter, sourceFilter, search, sortBy],
  )

  // Avoid duplicating the featured job in List view when it is already showcased above
  const listJobs = useMemo(
    () => (featuredJob ? filtered.filter((j) => j.id !== featuredJob.id) : filtered),
    [filtered, featuredJob],
  )

  const isFiltered =
    Boolean(selectedDateKey) ||
    statusFilter !== 'all' ||
    serviceFilter !== 'all' ||
    sourceFilter !== 'all' ||
    Boolean(search.trim())

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleAcceptJob(job) {
    if (!job || job.status !== 'assigned' || acceptingId === job.id) return
    setAcceptingId(job.id)
    actions.acceptJob(job.id, provider.id)
    window.setTimeout(() => setAcceptingId(''), 350)
    showToast(`Job #${job.ref} accepted. You can start service when ready.`)
  }

  function handleClearFilters() {
    setSelectedDateKey('')
    setStatusFilter('all')
    setServiceFilter('all')
    setSourceFilter('all')
    setSearch('')
    setSortBy('scheduled')
  }

  function handleJumpToDate(dateKey) {
    if (!dateKey) return
    const [y, m, d] = dateKey.split('-').map(Number)
    setWeekStart(getWeekStartMonday(new Date(y, m - 1, d)))
    setSelectedDateKey(dateKey)
  }

  return (
    <div className="prov-jobs-page">
      {/* 1. Page Header with List | Schedule Switcher */}
      <header className="pjb-header">
        <div>
          <h1>My Jobs</h1>
          <p>{headerSummary}</p>
        </div>

        <div className="pjb-view-switch" role="tablist" aria-label="Job view mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            className={viewMode === 'list' ? 'is-active' : ''}
            onClick={() => setViewMode('list')}
          >
            <List size={16} aria-hidden="true" />
            <span>List view</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'schedule'}
            className={viewMode === 'schedule' ? 'is-active' : ''}
            onClick={() => setViewMode('schedule')}
          >
            <CalendarDays size={16} aria-hidden="true" />
            <span>Schedule view</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className="pjb-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Interactive Horizontal Weekly Calendar */}
      <WeeklyCalendarStrip
        weekStartDate={weekStart}
        days={weekDays}
        selectedDateKey={selectedDateKey}
        onPrevWeek={() => setWeekStart((w) => shiftWeek(w, -1))}
        onNextWeek={() => setWeekStart((w) => shiftWeek(w, 1))}
        onToday={() => {
          setWeekStart(getWeekStartMonday(new Date()))
          setSelectedDateKey(todayKey)
        }}
        onSelectDate={setSelectedDateKey}
        onClearDate={() => setSelectedDateKey('')}
      />

      {/* 3. Featured Active or Next Accepted Job */}
      {featuredJob && viewMode === 'list' && (
        <FeaturedJobCard
          job={featuredJob}
          onStartOrContinue={(j) => onExecute(j)}
          onDirections={setDirectionsJob}
          onViewDetails={(j) => onOpenDetail(j)}
        />
      )}

      {/* 4. Compact Search, Status Tabs & Filters */}
      <section className="pjb-toolbar-card" aria-label="Job filters">
        <div className="pjb-tabs" role="tablist" aria-label="Filter jobs by status">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === t.key}
              className={'pjb-tab' + (statusFilter === t.key ? ' is-active' : '')}
              onClick={() => setStatusFilter(t.key)}
            >
              <span>{t.label}</span>
              <b className="tabular-nums">{statusCounts[t.key] ?? 0}</b>
            </button>
          ))}
        </div>

        <div className="pjb-filters-row">
          <div className="pjb-search-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="pjb-search-input"
              placeholder="Search by job ID, service or area"
              aria-label="Search by job ID, service or area"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="pjb-search-clear"
                aria-label="Clear search"
                onClick={() => setSearch('')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <select
            className="pjb-select"
            aria-label="Filter by service"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
          >
            <option value="all">All services</option>
            {serviceCatalog.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            className="pjb-select"
            aria-label="Filter by job source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
          >
            <option value="all">All job sources</option>
            <option value="customer">Customer</option>
            <option value="client">Corporate</option>
            <option value="oem">OEM</option>
          </select>

          <select
            className="pjb-select"
            aria-label="Sort jobs"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="scheduled">Scheduled time</option>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>

          {isFiltered && (
            <button type="button" className="pjb-clear-btn" onClick={handleClearFilters}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </section>

      {/* 5. Content: List Grid or Schedule Timeline */}
      {ownEnriched.length === 0 ? (
        <section className="pjb-empty">
          <h3>Your upcoming jobs will appear here.</h3>
          <Link to="/provider/requests" className="pjb-btn-primary">
            View job requests
          </Link>
        </section>
      ) : viewMode === 'schedule' ? (
        <ScheduleTimelineView
          dateKey={selectedDateKey}
          jobs={filtered}
          nextAppointmentDate={nextAppointmentDate}
          onJumpToDate={handleJumpToDate}
          onViewDetails={(j) => onOpenDetail(j)}
          onAccept={handleAcceptJob}
          onStartOrContinue={(j) => onExecute(j)}
        />
      ) : listJobs.length === 0 && !featuredJob ? (
        <section className="pjb-empty is-compact">
          <h3>
            {selectedDateKey
              ? 'No jobs scheduled for this day.'
              : 'No matching jobs found.'}
          </h3>
          {isFiltered && (
            <button type="button" className="pjb-btn-outline" onClick={handleClearFilters}>
              Clear filters
            </button>
          )}
        </section>
      ) : listJobs.length > 0 ? (
        <div className="pjb-grid">
          {listJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              acceptingId={acceptingId}
              onAccept={handleAcceptJob}
              onStartOrContinue={(j) => onExecute(j)}
              onViewDetails={(j) => onOpenDetail(j)}
              onDirections={setDirectionsJob}
            />
          ))}
        </div>
      ) : null}

      {/* Honest Area-Level Directions Preview Modal (never sends fictional addresses externally) */}
      {directionsJob && (
        <div className="pjb-modal-layer" role="dialog" aria-modal="true" aria-label="Area directions preview">
          <button
            type="button"
            className="pjb-backdrop"
            aria-label="Close directions preview"
            onClick={() => setDirectionsJob(null)}
          />
          <div className="pjb-modal-card">
            <div className="pjb-modal-head">
              <h2>Service area preview</h2>
              <button
                type="button"
                className="pjb-modal-close"
                aria-label="Close"
                onClick={() => setDirectionsJob(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="pjb-dir-box">
              <MapPin size={18} aria-hidden="true" />
              <div>
                <strong>{directionsJob.areaName || 'Service area'}</strong>
                <span className="tabular-nums">PIN {directionsJob.pincode}</span>
                {directionsJob.acceptedOrLater && (
                  <small>{directionsJob.locationText}</small>
                )}
              </div>
            </div>

            <div className="pjb-dir-note" role="note">
              <Info size={15} aria-hidden="true" />
              <span>
                Demo addresses are fictional and are never sent to external mapping services. Exact
                GPS coordinates, travel distance, and live ETA are not connected in this prototype.
              </span>
            </div>

            <div className="pjb-modal-actions">
              <button
                type="button"
                className="pjb-btn-primary"
                onClick={() => setDirectionsJob(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
