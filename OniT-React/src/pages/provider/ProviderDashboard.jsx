import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Inbox,
  MapPin,
  Play,
  Star,
  Wallet,
} from 'lucide-react'
import { areas, getServiceById, serviceCatalog } from '../../data/catalog'
import { computeProviderSummary, DECLINE_REASONS } from '../../utils/providerAnalytics'
import { usePlatform } from '../../context/AppContext'
import { EmptyState, SearchInput, ServiceGlyph, StatusBadge } from '../../components/common/DashboardUI'

function originTag(source) {
  if (source === 'client') return 'Corporate'
  if (source === 'oem') return 'OEM'
  return 'Customer'
}

export function ProviderOverview({ provider, jobs, earnings, reviews, onOpenDetail, onExecute }) {
  const { actions, selectors, session } = usePlatform()
  const isOnline = provider?.availability === 'available'
  const summary = useMemo(
    () => computeProviderSummary(provider?.id, jobs, earnings, reviews),
    [provider?.id, jobs, earnings, reviews],
  )
  const pendingJobs = jobs.filter((j) => j.assignedProviderId === provider?.id && j.status === 'assigned')
  const liveJob = jobs.find((j) => j.assignedProviderId === provider?.id && j.status === 'in_progress')
  const acceptedJobs = jobs.filter((j) => j.assignedProviderId === provider?.id && j.status === 'accepted')
  const nextActionJob = liveJob || acceptedJobs[0] || pendingJobs[0] || null
  const upcomingOther = acceptedJobs.filter((j) => j.id !== nextActionJob?.id)
  const recentEarnings = earnings.filter((e) => e.providerId === provider?.id).slice(0, 3)
  const recentNotis = selectors.notificationsForSession(session).slice(0, 3)
  const firstName = (provider?.name || 'Partner').split(/\s+/)[0]

  return (
    <div className="prov-stack">
      {/* Greeting + Availability Hero */}
      <div className="prov-hero-card">
        <div className="min-w-0">
          <span className="eyebrow font-bold">PARTNER WORKSPACE</span>
          <h1 className="b2b-h1 mt-0.5">Hi, {firstName}</h1>
          <p className="text-sm text-muted mt-1">
            {isOnline
              ? 'You are online and eligible for new job assignments in your PIN areas.'
              : 'You are offline — new automatic assignments are paused. Active jobs stay accessible.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isOnline}
          className={'prov-hero-toggle' + (isOnline ? ' is-online' : '')}
          onClick={() =>
            actions.setProviderAvailability(provider.id, isOnline ? 'offline' : 'available')
          }
        >
          <span className="prov-avail-knob" aria-hidden="true" />
          <strong>{isOnline ? 'Online' : 'Offline'}</strong>
        </button>
      </div>

      {/* Compact Mobile-Friendly Metrics */}
      <div className="prov-metric-grid">
        <Link to="/provider/earnings" className="cust-summary-card">
          <span className="text-xs font-bold text-muted flex items-center justify-between gap-1">
            Today
            <Wallet size={14} className="text-brand" aria-hidden="true" />
          </span>
          <strong className="cust-summary-val tabular-nums">₹{summary.todayEarnings}</strong>
        </Link>
        <Link to="/provider/requests" className="cust-summary-card">
          <span className="text-xs font-bold text-muted flex items-center justify-between gap-1">
            Requests
            <Inbox size={14} className="text-brand" aria-hidden="true" />
          </span>
          <strong className="cust-summary-val tabular-nums">{summary.pendingRequests}</strong>
        </Link>
        <Link to="/provider/jobs?tab=in_progress" className="cust-summary-card">
          <span className="text-xs font-bold text-muted flex items-center justify-between gap-1">
            Active
            <Briefcase size={14} className="text-brand" aria-hidden="true" />
          </span>
          <strong className="cust-summary-val tabular-nums">{summary.activeJobs}</strong>
        </Link>
        <Link to="/provider/jobs?tab=completed" className="cust-summary-card">
          <span className="text-xs font-bold text-muted flex items-center justify-between gap-1">
            Done today
            <CheckCircle2 size={14} className="text-brand" aria-hidden="true" />
          </span>
          <strong className="cust-summary-val tabular-nums">{summary.completedToday}</strong>
        </Link>
        <Link to="/provider/reviews" className="cust-summary-card">
          <span className="text-xs font-bold text-muted flex items-center justify-between gap-1">
            Rating
            <Star size={14} className="text-amber-500" aria-hidden="true" />
          </span>
          <strong className="cust-summary-val tabular-nums">
            {summary.avgRating !== null ? `${summary.avgRating}★` : '—'}
          </strong>
        </Link>
      </div>

      {/* Priority Next Actionable Job */}
      {nextActionJob && (
        <section className="prov-focus-card" aria-labelledby="next-job-title">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 id="next-job-title" className="text-base font-bold text-ink">
              {nextActionJob.status === 'in_progress'
                ? 'Continue active service'
                : nextActionJob.status === 'accepted'
                  ? 'Next accepted job'
                  : 'New job request'}
            </h2>
            <div className="flex items-center gap-2">
              <span className="badge badge-review">{originTag(nextActionJob.source)}</span>
              <StatusBadge status={nextActionJob.status} />
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <span className="track-glyph">
                <ServiceGlyph service={getServiceById(nextActionJob.serviceId)} size={24} />
              </span>
              <div className="min-w-0">
                <strong className="text-base text-ink tabular-nums">
                  #{nextActionJob.ref} · {nextActionJob.taskLabel}
                </strong>
                <p className="text-xs text-muted mt-1 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={13} aria-hidden="true" />
                    {nextActionJob.scheduledDate} · {nextActionJob.scheduledSlot}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={13} aria-hidden="true" />
                    {nextActionJob.status === 'assigned'
                      ? `${areas[nextActionJob.areaIndex] || 'NCR'} · ${nextActionJob.pincode}`
                      : nextActionJob.siteLabel}
                  </span>
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <small className="text-xs text-muted block">Est. sample payout</small>
              <strong className="text-xl text-brand tabular-nums">
                ₹{nextActionJob.payoutAmount || 0}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-line">
            <button type="button" className="outline-btn track-btn" onClick={() => onOpenDetail(nextActionJob)}>
              View details
            </button>
            <button type="button" className="btn track-btn flex-1 sm:flex-none" onClick={() => onExecute(nextActionJob)}>
              <Play size={14} aria-hidden="true" />
              {nextActionJob.status === 'assigned'
                ? 'Accept & start'
                : nextActionJob.status === 'accepted'
                  ? 'Start job'
                  : 'Continue execution'}
            </button>
          </div>
        </section>
      )}

      {/* Contextual Lists — hidden when empty */}
      <div className="grid gap-4 lg:grid-cols-2">
        {pendingJobs.length > 0 && (
          <section className="box" aria-labelledby="ov-requests-title">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 id="ov-requests-title" className="text-base">
                New job requests ({pendingJobs.length})
              </h2>
              <Link to="/provider/requests" className="action text-xs inline-flex items-center gap-1">
                See all <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-2">
              {pendingJobs.slice(0, 3).map((j) => (
                <div key={j.id} className="cust-mini-item flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <strong className="text-sm text-ink tabular-nums">
                      #{j.ref} · {j.taskLabel}
                    </strong>
                    <small className="text-xs text-muted block tabular-nums">
                      {originTag(j.source)} · {j.pincode} · ₹{j.payoutAmount} est.
                    </small>
                  </div>
                  <button
                    type="button"
                    className="btn py-1.5 px-3 min-h-[36px] text-xs shrink-0"
                    onClick={() => actions.acceptJob(j.id, provider.id)}
                  >
                    Accept
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {upcomingOther.length > 0 && (
          <section className="box" aria-labelledby="ov-upcoming-title">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 id="ov-upcoming-title" className="text-base">
                Upcoming jobs ({upcomingOther.length})
              </h2>
              <Link to="/provider/jobs?tab=accepted" className="action text-xs inline-flex items-center gap-1">
                My jobs <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-2">
              {upcomingOther.slice(0, 3).map((j) => (
                <button
                  key={j.id}
                  type="button"
                  className="cust-mini-item text-left flex items-center justify-between gap-3"
                  onClick={() => onOpenDetail(j)}
                >
                  <div className="min-w-0">
                    <strong className="text-sm text-ink tabular-nums">
                      #{j.ref} · {j.taskLabel}
                    </strong>
                    <small className="text-xs text-muted block tabular-nums">
                      {j.scheduledDate} · {j.scheduledSlot} · {j.pincode}
                    </small>
                  </div>
                  <StatusBadge status={j.status} />
                </button>
              ))}
            </div>
          </section>
        )}

        {recentEarnings.length > 0 && (
          <section className="box" aria-labelledby="ov-earn-title">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 id="ov-earn-title" className="text-base">
                Recent sample earnings
              </h2>
              <Link to="/provider/earnings" className="action text-xs inline-flex items-center gap-1">
                Ledger <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-2">
              {recentEarnings.map((e) => (
                <div key={e.id} className="cust-mini-item flex items-center justify-between gap-2">
                  <div>
                    <strong className="text-sm text-ink tabular-nums">₹{e.payoutAmount}</strong>
                    <small className="text-xs text-muted block">
                      Job {jobs.find((j) => j.id === e.jobId)?.ref || e.jobId}
                    </small>
                  </div>
                  <StatusBadge status={e.status} />
                </div>
              ))}
            </div>
          </section>
        )}

        {recentNotis.length > 0 && (
          <section className="box" aria-labelledby="ov-noti-title">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 id="ov-noti-title" className="text-base inline-flex items-center gap-1.5">
                <Bell size={15} className="text-brand" aria-hidden="true" />
                Recent alerts
              </h2>
              <Link to="/provider/notifications" className="action text-xs">
                View all
              </Link>
            </div>
            <div className="grid gap-2">
              {recentNotis.map((n) => (
                <div key={n.id} className="cust-mini-item">
                  <strong className="text-xs text-ink">{n.title}</strong>
                  <p className="text-xs text-muted mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

export function ProviderRequestsView({ provider, jobs, onOpenDetail }) {
  const { actions } = usePlatform()
  const [decliningJobId, setDecliningJobId] = useState('')
  const [declineReason, setDeclineReason] = useState(DECLINE_REASONS[0])
  const requests = jobs.filter((j) => j.assignedProviderId === provider?.id && j.status === 'assigned')

  return (
    <div className="prov-stack">
      <div>
        <h1 className="b2b-h1">Job Requests</h1>
        <p className="text-sm text-muted mt-1">
          Customer identity and exact street address remain hidden until you accept a job.
        </p>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          title="No pending job requests"
          body={
            provider?.availability === 'available'
              ? 'New eligible assignments from customers, corporate clients and OEMs appear here.'
              : 'You are currently Offline. Switch Online to receive new eligible assignments.'
          }
        />
      ) : (
        <div className="grid gap-3">
          {requests.map((j) => {
            const svc = getServiceById(j.serviceId)
            return (
              <article key={j.id} className="box prov-job-card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="track-glyph">
                      <ServiceGlyph service={svc} size={22} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="tabular-nums">#{j.ref}</strong>
                        <span className="badge badge-review">{originTag(j.source)}</span>
                        <span className={'prio-badge prio-' + (j.priority || 'Medium').toLowerCase()}>
                          {j.priority || 'Medium'}
                        </span>
                      </div>
                      <strong className="block text-sm text-ink mt-0.5">
                        {svc?.name || j.serviceId} · {j.taskLabel}
                      </strong>
                      <small className="text-xs text-muted block tabular-nums">
                        {areas[j.areaIndex] || 'Service area'} · PIN {j.pincode} · {j.scheduledDate} · {j.scheduledSlot}
                      </small>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <small className="text-xs text-muted block">Est. payout (sample)</small>
                    <strong className="text-lg text-brand tabular-nums">₹{j.payoutAmount || 0}</strong>
                  </div>
                </div>

                {decliningJobId === j.id ? (
                  <div className="info info-error grid gap-2 mt-2">
                    <strong className="text-xs">Decline #{j.ref}? The request returns to queue.</strong>
                    <select
                      className="ds-select min-h-[40px]"
                      aria-label="Decline reason"
                      value={declineReason}
                      onChange={(e) => setDeclineReason(e.target.value)}
                    >
                      {DECLINE_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="danger-btn track-btn flex-1"
                        onClick={() => {
                          actions.rejectJob(j.id, provider.id, declineReason)
                          setDecliningJobId('')
                        }}
                      >
                        Confirm decline
                      </button>
                      <button
                        type="button"
                        className="outline-btn track-btn"
                        onClick={() => setDecliningJobId('')}
                      >
                        Keep
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-3 border-t border-line">
                    <button
                      type="button"
                      className="btn flex-1 min-h-[44px]"
                      onClick={() => actions.acceptJob(j.id, provider.id)}
                    >
                      Accept Job
                    </button>
                    <button
                      type="button"
                      className="danger-btn min-h-[44px]"
                      onClick={() => setDecliningJobId(j.id)}
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      className="outline-btn min-h-[44px]"
                      onClick={() => onOpenDetail(j)}
                    >
                      Details
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function ProviderJobsView({ provider, jobs, onOpenDetail, onExecute }) {
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [originFilter, setOriginFilter] = useState('all')

  const ownJobs = useMemo(
    () => jobs.filter((j) => j.assignedProviderId === provider?.id),
    [jobs, provider?.id],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return ownJobs
      .filter((j) => {
        if (tab !== 'all' && j.status !== tab) return false
        if (serviceFilter !== 'all' && j.serviceId !== serviceFilter) return false
        if (originFilter !== 'all' && j.source !== originFilter) return false
        if (!q) return true
        return (
          j.ref.toLowerCase().includes(q) ||
          j.taskLabel.toLowerCase().includes(q) ||
          j.pincode.includes(q)
        )
      })
      .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0))
  }, [ownJobs, tab, search, serviceFilter, originFilter])

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'assigned', label: 'Assigned' },
    { id: 'accepted', label: 'Accepted' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'completed', label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled' },
  ]

  return (
    <div className="prov-stack">
      <div>
        <h1 className="b2b-h1">My Jobs</h1>
        <small className="tabular-nums">
          {filtered.length} of {ownJobs.length} job{ownJobs.length === 1 ? '' : 's'}
        </small>
      </div>

      <div className="ds-filters" role="tablist" aria-label="Filter jobs by status">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={'ds-filter-btn' + (tab === t.id ? ' is-active' : '')}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="b2b-toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder="Search job ID or PIN" />
        <select
          className={'ds-select min-h-[42px]' + (serviceFilter !== 'all' ? ' is-active-filter' : '')}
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
          className={'ds-select min-h-[42px]' + (originFilter !== 'all' ? ' is-active-filter' : '')}
          aria-label="Filter by origin"
          value={originFilter}
          onChange={(e) => setOriginFilter(e.target.value)}
        >
          <option value="all">All origins</option>
          <option value="customer">Customer</option>
          <option value="client">Corporate</option>
          <option value="oem">OEM</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No jobs match this filter"
          body="Try another status tab or clear your search criteria."
        />
      ) : (
        <div className="grid gap-3">
          {filtered.map((j) => {
            const svc = getServiceById(j.serviceId)
            return (
              <article key={j.id} className="box prov-job-card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="track-glyph">
                      <ServiceGlyph service={svc} size={22} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="tabular-nums">#{j.ref}</strong>
                        <span className="badge badge-review">{originTag(j.source)}</span>
                        <StatusBadge status={j.status} />
                      </div>
                      <strong className="block text-sm text-ink mt-0.5">
                        {svc?.name || j.serviceId} · {j.taskLabel}
                      </strong>
                      <small className="text-xs text-muted block tabular-nums">
                        {j.scheduledDate} · {j.scheduledSlot} ·{' '}
                        {j.status === 'assigned' ? `PIN ${j.pincode}` : j.siteLabel}
                      </small>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <strong className="text-base text-brand tabular-nums">
                      ₹{j.payoutAmount || 0}
                    </strong>
                    <small className="block text-[11px] text-muted">sample payout</small>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-line">
                  <button type="button" className="outline-btn track-btn" onClick={() => onOpenDetail(j)}>
                    View details
                  </button>
                  {['assigned', 'accepted', 'in_progress'].includes(j.status) && (
                    <button type="button" className="btn track-btn" onClick={() => onExecute(j)}>
                      {j.status === 'assigned'
                        ? 'Accept & execute'
                        : j.status === 'accepted'
                          ? 'Start service'
                          : 'Continue job'}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
