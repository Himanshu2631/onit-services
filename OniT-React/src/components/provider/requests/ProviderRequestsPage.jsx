import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, CheckCircle2, ShieldCheck, WifiOff } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  enrichIncomingRequests,
  filterAndSortIncomingRequests,
  selectTodaysConfirmedSchedule,
} from '../../../utils/providerRequests'
import { toLocalDateKey } from '../../../utils/providerJobs'
import JobRequestCard from './JobRequestCard'
import RequestsSidebar from './RequestsSidebar'
import { AcceptJobModal, DeclineJobModal, RequestDetailsDrawer } from './RequestModalsAndDrawer'
import './providerRequests.css'

export default function ProviderRequestsPage({ provider, jobs = [] }) {
  const { state, actions } = usePlatform()
  const toastTimerRef = useRef(null)
  const todayKey = useMemo(() => toLocalDateKey(new Date()), [])
  const isOnline = provider?.availability === 'available'

  const [serviceFilter, setServiceFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [sortBy, setSortBy] = useState('earliest')

  const [detailRequestId, setDetailRequestId] = useState('')
  const [acceptTarget, setAcceptTarget] = useState(null)
  const [declineTarget, setDeclineTarget] = useState(null)
  const [busyId, setBusyId] = useState('')
  const [toast, setToast] = useState({ msg: '', showJobsLink: false })

  useEffect(() => {
    setDetailRequestId('')
    setAcceptTarget(null)
    setDeclineTarget(null)
    setServiceFilter('all')
    setSourceFilter('all')
    setPriorityFilter('all')
  }, [provider?.id])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const incomingAll = useMemo(
    () =>
      enrichIncomingRequests({
        jobs,
        provider,
        pincodeCoverage: state.pincodeCoverage,
        todayKey,
      }),
    [jobs, provider, state.pincodeCoverage, todayKey],
  )

  const todaysSchedule = useMemo(
    () =>
      selectTodaysConfirmedSchedule({
        jobs,
        providerId: provider?.id,
        pincodeCoverage: state.pincodeCoverage,
        todayKey,
      }),
    [jobs, provider?.id, state.pincodeCoverage, todayKey],
  )

  const serviceOptions = useMemo(
    () => [...new Map(incomingAll.map((r) => [r.serviceId, { id: r.serviceId, name: r.serviceName }])).values()],
    [incomingAll],
  )

  const filtered = useMemo(
    () =>
      filterAndSortIncomingRequests(incomingAll, {
        serviceFilter,
        sourceFilter,
        priorityFilter,
        sortBy,
      }),
    [incomingAll, serviceFilter, sourceFilter, priorityFilter, sortBy],
  )

  const detailRequest = detailRequestId
    ? incomingAll.find((r) => r.id === detailRequestId) || null
    : null

  function showToast(msg, showJobsLink = false) {
    setToast({ msg, showJobsLink })
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast({ msg: '', showJobsLink: false }), 4500)
  }

  function handleConfirmAccept(request) {
    if (!request || busyId === request.id) return
    setBusyId(request.id)
    setAcceptTarget(null)
    actions.acceptJob(request.id, provider.id)
    window.setTimeout(() => setBusyId(''), 300)
    showToast('Job accepted and added to your schedule.', true)
  }

  function handleConfirmDecline(request, reason) {
    if (!request || busyId === request.id) return
    setBusyId(request.id)
    setDeclineTarget(null)
    actions.rejectJob(request.id, provider.id, reason || '')
    window.setTimeout(() => setBusyId(''), 300)
    showToast(`Request #${request.ref} declined and returned to queue.`, false)
  }

  return (
    <div className="prov-req-page">
      {/* 1. Page Header */}
      <header className="prq-header">
        <div>
          <div className="prq-title-row">
            <h1>Job Requests</h1>
            <span className="prq-count-badge tabular-nums">{incomingAll.length}</span>
          </div>
          <p>Review incoming service requests and choose jobs that fit your skills and schedule.</p>
        </div>

        <span className={'prq-avail-pill' + (isOnline ? ' is-online' : ' is-offline')}>
          <i aria-hidden="true" />
          <span>{isOnline ? 'Online · Accepting requests' : 'Offline · Paused'}</span>
        </span>
      </header>

      {/* 2. Compact Privacy Notice Strip */}
      <div className="prq-privacy-strip" role="note">
        <ShieldCheck size={17} aria-hidden="true" />
        <span>
          Customer contact details and exact addresses are shared only after you accept an eligible
          job.
        </span>
      </div>

      {toast.msg && (
        <div className="prq-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast.msg}</span>
          {toast.showJobsLink && (
            <Link to="/provider/jobs" className="prq-toast-link">
              View my jobs →
            </Link>
          )}
        </div>
      )}

      {/* 3. Balanced 65/35 Desktop Layout */}
      <div className="prq-layout">
        <div className="prq-main-col">
          <div className="prq-sec-head">
            <h2>
              Incoming requests <span className="tabular-nums">({filtered.length})</span>
            </h2>

            {/* Show compact filters only when multiple requests exist */}
            {incomingAll.length > 1 && (
              <div className="prq-filters">
                <select
                  aria-label="Filter by service"
                  value={serviceFilter}
                  onChange={(e) => setServiceFilter(e.target.value)}
                >
                  <option value="all">All services</option>
                  {serviceOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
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
                  aria-label="Filter by priority"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                >
                  <option value="all">All priorities</option>
                  <option value="Urgent">Urgent</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
                <select
                  aria-label="Sort requests"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="earliest">Earliest appointment</option>
                  <option value="earnings">Highest estimated earnings</option>
                  <option value="newest">Newest request</option>
                </select>
              </div>
            )}
          </div>

          {incomingAll.length === 0 ? (
            !isOnline ? (
              <div className="prq-empty">
                <span className="prq-empty-icon is-muted" aria-hidden="true">
                  <WifiOff size={24} />
                </span>
                <h3>You&apos;re currently offline</h3>
                <p>Update your availability to receive eligible new job requests.</p>
                <button
                  type="button"
                  className="prq-btn-accept"
                  onClick={() => actions.setProviderAvailability(provider.id, 'available')}
                >
                  Go online
                </button>
              </div>
            ) : (
              <div className="prq-empty">
                <span className="prq-empty-icon" aria-hidden="true">
                  <Briefcase size={24} />
                </span>
                <h3>You&apos;re all caught up!</h3>
                <p>New requests matching your skills and service areas will appear here.</p>
                <div className="prq-empty-actions">
                  <Link to="/provider/jobs" className="prq-btn-outline">
                    View my jobs
                  </Link>
                  <Link to="/provider/areas" className="prq-btn-outline">
                    Manage service areas
                  </Link>
                </div>
              </div>
            )
          ) : (
            <div className="prq-cards">
              {filtered.map((req) => (
                <JobRequestCard
                  key={req.id}
                  request={req}
                  busyId={busyId}
                  onViewDetails={(r) => setDetailRequestId(r.id)}
                  onAcceptPrompt={setAcceptTarget}
                  onDeclinePrompt={setDeclineTarget}
                />
              ))}
            </div>
          )}
        </div>

        <RequestsSidebar
          todaysSchedule={todaysSchedule}
          provider={provider}
          pincodeCoverage={state.pincodeCoverage}
        />
      </div>

      {/* Drawers & Confirmation Modals */}
      <RequestDetailsDrawer
        request={detailRequest}
        onClose={() => setDetailRequestId('')}
        onAcceptPrompt={setAcceptTarget}
        onDeclinePrompt={setDeclineTarget}
      />

      <AcceptJobModal
        request={acceptTarget}
        onBack={() => setAcceptTarget(null)}
        onConfirm={handleConfirmAccept}
      />

      <DeclineJobModal
        request={declineTarget}
        onKeep={() => setDeclineTarget(null)}
        onConfirm={handleConfirmDecline}
      />
    </div>
  )
}
