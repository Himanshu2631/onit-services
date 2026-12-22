import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { getServiceById, warrantyDays } from '../../data/catalog'
import { usePlatform } from '../../context/AppContext'
import {
  filterAndSortBookings,
  getBookingActions,
  getFriendlyStatusMessage,
  getRelativeDateMeta,
  groupPastBookingsByMonth,
  partitionCustomerBookings,
} from '../../utils/customerBookings'
import { SearchInput, ServiceGlyph, StatusBadge } from '../../components/common/DashboardUI'
import BookingDetailsDrawer from '../../components/customer/BookingDetailsDrawer'

const TRACK_STEPS = [
  { key: 'requested', label: 'Requested' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
]

function shortLocation(siteLabel) {
  if (!siteLabel) return ''
  const parts = siteLabel.split(',').map((s) => s.trim()).filter(Boolean)
  return parts.length > 2 ? parts.slice(-2).join(', ') : siteLabel
}

export default function CustomerBookingsView() {
  const { state, session, selectors, open } = usePlatform()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [tab, setTab] = useState(searchParams.get('tab') || 'all')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('priority')
  const [drawerJobId, setDrawerJobId] = useState('')
  const [drawerPanel, setDrawerPanel] = useState('')
  const [toast, setToast] = useState('')

  const allJobs = selectors.jobsForSession(session)
  const pendingReviewIds = useMemo(
    () => new Set(selectors.pendingReviewsForCustomer(session.userId).map((j) => j.id)),
    [selectors, session.userId],
  )

  const partitioned = useMemo(() => partitionCustomerBookings(allJobs), [allJobs])
  const { happeningNow, upcomingVisits, underReview, pastBookings, counts } = partitioned

  const getServiceName = (id) => getServiceById(id)?.name || id || ''
  const getProviderName = (id) => selectors.providerName(id)

  const hasSearchOrFilter = Boolean(search.trim()) || tab !== 'all'

  const filteredList = useMemo(
    () =>
      filterAndSortBookings(allJobs, {
        tab,
        search,
        sortBy,
        getServiceName,
        getProviderName,
      }),
    [allJobs, tab, search, sortBy, state.serviceProviders],
  )

  const pastGrouped = useMemo(
    () => groupPastBookingsByMonth(tab === 'all' && !search.trim() ? pastBookings : filteredList),
    [pastBookings, filteredList, tab, search],
  )

  const drawerJob = allJobs.find((j) => j.id === drawerJobId) || null
  const primaryActive = happeningNow[0] || null
  const nextUpcoming = upcomingVisits[0] || null
  const extraUpcoming = upcomingVisits.slice(1)
  const extraHappening = happeningNow.slice(1)

  function switchTab(next) {
    setTab(next)
    setSearchParams(next === 'all' ? {} : { tab: next }, { replace: true })
  }

  function clearFilters() {
    setSearch('')
    setSortBy('priority')
    switchTab('all')
  }

  function openDrawer(job, initialPanel = '') {
    setDrawerPanel(initialPanel)
    setDrawerJobId(job.id)
  }

  function showToast(msg) {
    setToast(msg)
    window.setTimeout(() => setToast(''), 4000)
  }

  function renderHappeningNowCard(job) {
    const svc = getServiceById(job.serviceId)
    const provider = job.assignedProviderId
      ? state.serviceProviders.find((p) => p.id === job.assignedProviderId)
      : null
    const proName = provider?.name || ''
    const reachedIdx = TRACK_STEPS.findIndex((s) => s.key === job.status)
    const rel = getRelativeDateMeta(job.scheduledDate)

    return (
      <article className="bk-live-card" aria-label="Current active service">
        <div className="bk-live-head">
          <div className="flex items-center gap-3 min-w-0">
            <span className="bk-glyph-lg">
              <ServiceGlyph service={svc} size={26} />
            </span>
            <div className="min-w-0">
              <span className="bk-live-pill">
                <span className="bk-live-dot" aria-hidden="true" />
                Happening now
              </span>
              <h2 className="text-xl font-bold text-ink mt-1 truncate">
                {svc?.name || job.serviceId}
              </h2>
              <small className="text-xs font-bold text-muted tabular-nums">
                {job.taskLabel} · #{job.ref}
              </small>
            </div>
          </div>
          <div className="bk-live-price">
            <small className="text-xs text-muted block">Est. visit charge</small>
            <strong className="text-xl font-bold text-ink tabular-nums">₹{job.amount}</strong>
          </div>
        </div>

        <p className="bk-live-msg">
          {getFriendlyStatusMessage(job, proName, svc?.name)}
        </p>

        <div className="bk-meta-strip tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={14} className="text-brand" aria-hidden="true" />
            {rel.label} · {job.scheduledSlot}
          </span>
          {provider && (
            <span className="inline-flex items-center gap-1.5">
              <strong>{provider.name}</strong>
              {provider.sampleRating && (
                <span className="inline-flex items-center gap-0.5 text-xs font-bold">
                  <Star size={11} fill="#f5b233" stroke="#d99316" aria-hidden="true" />
                  {provider.sampleRating}
                </span>
              )}
            </span>
          )}
        </div>

        {/* Visual Connecting Progress Tracker */}
        <ol className="bk-progress-bar" aria-label="Booking progress">
          {TRACK_STEPS.map((step, idx) => {
            const done = idx < reachedIdx
            const current = idx === reachedIdx
            return (
              <li
                key={step.key}
                className={'bk-p-step' + (done ? ' is-done' : '') + (current ? ' is-current' : '')}
                aria-current={current ? 'step' : undefined}
              >
                <span className="bk-p-dot" aria-hidden="true">
                  {done ? <Check size={11} /> : idx + 1}
                </span>
                <span className="bk-p-label">{step.label}</span>
              </li>
            )
          })}
        </ol>

        <div className="bk-live-actions">
          <Link to={'/customer/track/' + job.id} className="btn bk-act-btn">
            Track Service
          </Link>
          <button
            type="button"
            className="outline-btn bk-act-btn"
            onClick={() => openDrawer(job)}
          >
            View Details
          </button>
          <Link to="/customer/support" className="action text-sm ml-auto">
            Get Help
          </Link>
        </div>
      </article>
    )
  }

  function renderUpcomingCard(job, compact = false) {
    const svc = getServiceById(job.serviceId)
    const provider = job.assignedProviderId
      ? state.serviceProviders.find((p) => p.id === job.assignedProviderId)
      : null
    const rel = getRelativeDateMeta(job.scheduledDate)
    const perms = getBookingActions(job, { pendingReviewIds, warrantyDays })

    return (
      <article
        key={job.id}
        className={'bk-upcoming-card' + (compact ? ' is-compact' : '')}
      >
        <div className="bk-upcoming-top">
          <div className="bk-date-tile" aria-label={job.scheduledDate}>
            <span className="bk-date-month">{rel.month}</span>
            <strong className="bk-date-day tabular-nums">{rel.day}</strong>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-brand uppercase tracking-wide">
                {rel.label}
              </span>
              <StatusBadge status={job.status} />
            </div>
            <h3 className="text-base font-bold text-ink mt-0.5 truncate">
              {svc?.name || job.serviceId}
            </h3>
            <small className="text-xs text-muted block truncate tabular-nums">
              {job.taskLabel} · #{job.ref}
            </small>
          </div>
        </div>

        <div className="bk-upcoming-meta">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock size={14} className="text-brand shrink-0" aria-hidden="true" />
            {job.scheduledSlot}
          </span>
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <MapPin size={14} className="text-brand shrink-0" aria-hidden="true" />
            <span className="truncate">{shortLocation(job.siteLabel)}</span>
          </span>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-line text-xs">
            <span className="text-muted">
              {provider ? provider.name : 'Awaiting technician'}
            </span>
            <strong className="text-ink tabular-nums">₹{job.amount} est.</strong>
          </div>
        </div>

        <div className="bk-upcoming-actions">
          <button
            type="button"
            className="btn bk-act-btn flex-1"
            onClick={() => openDrawer(job)}
          >
            View Booking
          </button>
          {perms.canReschedule && (
            <button
              type="button"
              className="outline-btn bk-act-btn"
              onClick={() => openDrawer(job, 'reschedule')}
            >
              Reschedule
            </button>
          )}
        </div>
      </article>
    )
  }

  function renderHistoryRow(job) {
    const svc = getServiceById(job.serviceId)
    const proName = selectors.providerName(job.assignedProviderId)
    const perms = getBookingActions(job, { pendingReviewIds, warrantyDays })
    const dateTs = job.completedAt || job.updatedAt || job.createdAt
    const dateLabel =
      typeof dateTs === 'number' && Number.isFinite(dateTs)
        ? new Date(dateTs).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })
        : job.scheduledDate

    return (
      <li key={job.id} className="bk-hist-row">
        <button
          type="button"
          className="bk-hist-main"
          onClick={() => openDrawer(job)}
          aria-label={`View details for ${svc?.name || job.serviceId} #${job.ref}`}
        >
          <span className="bk-hist-glyph">
            <ServiceGlyph service={svc} size={20} />
          </span>
          <div className="min-w-0 flex-1 text-left">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <strong className="text-sm font-bold text-ink">
                {svc?.name || job.serviceId}
              </strong>
              <span className="text-xs font-bold text-muted tabular-nums">#{job.ref}</span>
              {perms.canRepeat && (
                <span className="bk-followup-pill">
                  <ShieldCheck size={11} aria-hidden="true" />
                  Follow-up · {perms.repeatDaysLeft}d
                </span>
              )}
            </div>
            <p className="text-xs text-muted truncate mt-0.5 tabular-nums">
              {job.taskLabel} · {dateLabel}
              {proName && proName !== 'Unassigned' ? ` · ${proName}` : ''}
            </p>
          </div>
        </button>

        <div className="bk-hist-right">
          <strong className="bk-hist-price text-sm text-ink tabular-nums">
            {job.status === 'cancelled' ? '—' : `₹${job.amount}`}
          </strong>
          <div className="bk-hist-badge">
            <StatusBadge status={job.status} />
          </div>
          <div className="bk-hist-actions">
            <button
              type="button"
              className="outline-btn bk-hist-btn"
              onClick={() => openDrawer(job)}
            >
              View Details
            </button>
            {perms.canRebook && (
              <button
                type="button"
                className="bk-rebook-btn"
                onClick={() => open('booking', { rebookJob: job })}
              >
                <RotateCcw size={13} aria-hidden="true" />
                Rebook
              </button>
            )}
            {perms.canReview && (
              <button
                type="button"
                className="action text-xs whitespace-nowrap"
                onClick={() => navigate('/customer/reviews?jobId=' + encodeURIComponent(job.id))}
              >
                Write Review
              </button>
            )}
          </div>
        </div>
      </li>
    )
  }

  const tabs = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'active', label: 'Active', count: counts.active },
    { id: 'completed', label: 'Completed', count: counts.completed },
    { id: 'cancelled', label: 'Cancelled', count: counts.cancelled },
    { id: 'under_review', label: 'Under Review', count: counts.under_review },
  ]

  return (
    <div className="bk-page">
      {/* 1. Header — NO duplicate Book a Service CTA */}
      <header className="bk-header">
        <h1>My Bookings</h1>
        <p className="bk-summary tabular-nums">
          {counts.active} active · {counts.completed} completed · {counts.cancelled} cancelled
          {counts.under_review > 0 ? ` · ${counts.under_review} under review` : ''}
        </p>
      </header>

      {/* 2. Compact Filter & Search Toolbar */}
      <div className="bk-toolbar">
        <div className="bk-tabs" role="tablist" aria-label="Filter bookings by status">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={'bk-tab' + (tab === t.id ? ' is-active' : '')}
              onClick={() => switchTab(t.id)}
            >
              <span>{t.label}</span>
              <b className="tabular-nums">{t.count}</b>
            </button>
          ))}
        </div>

        <div className="bk-controls">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search ID, service or pro"
            label="Search bookings"
          />
          <select
            className="ds-select bk-sort"
            aria-label="Sort bookings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="priority">Sort: Smart order</option>
            <option value="schedule">Sort: Appointment date</option>
            <option value="newest">Sort: Newest first</option>
            <option value="oldest">Sort: Oldest first</option>
          </select>
          {hasSearchOrFilter && (
            <button type="button" className="action text-xs whitespace-nowrap" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="prof-saved-banner" role="status">
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Empty history overall */}
      {allJobs.length === 0 ? (
        <div className="bk-empty">
          <h2>Your first service is just a few steps away.</h2>
          <p>Explore available home services and book a visit in minutes.</p>
          <Link to="/services" className="btn mt-2">
            Explore services
          </Link>
        </div>
      ) : tab === 'all' && !search.trim() ? (
        /* Default Smart Prioritized View */
        <>
          {primaryActive || nextUpcoming ? (
            <div className={primaryActive && nextUpcoming ? 'bk-spotlight-grid' : 'bk-spotlight-single'}>
              {primaryActive && (
                <div className="grid gap-3 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="bk-section-title">Active service</h2>
                  </div>
                  {renderHappeningNowCard(primaryActive)}
                  {extraHappening.length > 0 && (
                    <div className="bk-extra-strip">
                      <span className="text-xs font-bold text-muted">
                        Also in progress ({extraHappening.length})
                      </span>
                      <div className="grid gap-2 mt-1.5">
                        {extraHappening.map((j) => (
                          <button
                            key={j.id}
                            type="button"
                            className="bk-extra-item"
                            onClick={() => openDrawer(j)}
                          >
                            <strong className="text-xs text-ink">
                              {getServiceName(j.serviceId)} #{j.ref}
                            </strong>
                            <span className="text-xs text-muted">{j.scheduledSlot}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {nextUpcoming && (
                <div className="grid gap-3 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="bk-section-title">Upcoming visits</h2>
                    {extraUpcoming.length > 0 && (
                      <button
                        type="button"
                        className="action text-xs"
                        onClick={() => switchTab('active')}
                      >
                        View all ({upcomingVisits.length})
                      </button>
                    )}
                  </div>
                  {renderUpcomingCard(nextUpcoming)}
                  {extraUpcoming.length > 0 && (
                    <div className="grid gap-2">
                      {extraUpcoming.map((j) => (
                        <button
                          key={j.id}
                          type="button"
                          className="bk-extra-item"
                          onClick={() => openDrawer(j)}
                        >
                          <div className="min-w-0 text-left">
                            <strong className="text-xs text-ink block truncate">
                              {getServiceName(j.serviceId)} · {j.taskLabel}
                            </strong>
                            <small className="text-[11px] text-muted tabular-nums">
                              #{j.ref} · {getRelativeDateMeta(j.scheduledDate).label} · {j.scheduledSlot}
                            </small>
                          </div>
                          <StatusBadge status={j.status} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bk-caught-up">
              <strong>You&apos;re all caught up.</strong>
              <span className="text-xs text-muted">
                No active or upcoming appointments right now. Your past service history is below.
              </span>
            </div>
          )}

          {underReview.length > 0 && (
            <section className="grid gap-3" aria-labelledby="under-review-heading">
              <h2 id="under-review-heading" className="bk-section-title">
                Under review ({underReview.length})
              </h2>
              <div className="bk-history-card">
                <ul className="bk-hist-list">{underReview.map(renderHistoryRow)}</ul>
              </div>
            </section>
          )}

          {pastBookings.length > 0 && (
            <section className="grid gap-3" aria-labelledby="past-bookings-heading">
              <div className="flex items-center justify-between gap-2">
                <h2 id="past-bookings-heading" className="bk-section-title">
                  Past bookings ({pastBookings.length})
                </h2>
              </div>
              <div className="bk-history-card">
                {pastGrouped.map(({ label, items }) => (
                  <div key={label} className="bk-month-group">
                    <div className="bk-month-head">{label}</div>
                    <ul className="bk-hist-list">{items.map(renderHistoryRow)}</ul>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      ) : filteredList.length === 0 ? (
        <div className="bk-empty">
          <h2>{tab === 'active' ? "You're all caught up." : 'No bookings found.'}</h2>
          <p>
            {tab === 'active'
              ? 'You have no active appointments right now.'
              : 'Try adjusting your search query or clearing your active filters.'}
          </p>
          <button type="button" className="outline-btn mt-2" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        /* Filtered / Searched View */
        <div className="bk-history-card">
          <ul className="bk-hist-list">
            {filteredList.map((j) =>
              j.status === 'in_progress'
                ? (
                  <li key={j.id} className="p-4">
                    {renderHappeningNowCard(j)}
                  </li>
                )
                : ['accepted', 'assigned', 'requested'].includes(j.status)
                  ? (
                    <li key={j.id} className="p-4">
                      {renderUpcomingCard(j, true)}
                    </li>
                  )
                  : renderHistoryRow(j),
            )}
          </ul>
        </div>
      )}

      {/* Right-Side Desktop Drawer / Mobile Bottom Sheet */}
      <BookingDetailsDrawer
        job={drawerJob}
        pendingReviewIds={pendingReviewIds}
        initialPanel={drawerPanel}
        onClose={() => {
          setDrawerJobId('')
          setDrawerPanel('')
        }}
        onFeedback={showToast}
      />
    </div>
  )
}
