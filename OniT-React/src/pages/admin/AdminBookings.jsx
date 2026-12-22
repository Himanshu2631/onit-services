import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Download,
  Star,
  UserCheck,
  X,
} from 'lucide-react'
import { usePlatform } from '../../context/AppContext'
import { getServiceById } from '../../data/catalog'
import { StatusBadge } from '../../components/common/DashboardUI'
import { toCsv, triggerCsvDownload } from '../../utils/csv'
import {
  formatInr,
  getEffectiveServiceCatalog,
  hasAdminPermission,
  rankAdminAllocationCandidates,
} from '../../utils/adminConfig'
import { classifyOemWarranty, WARRANTY_LABELS } from '../../utils/oemAnalytics'

const PAGE_SIZE = 12

function sourceLabel(role) {
  if (role === 'client') return 'Corporate'
  if (role === 'oem') return 'OEM'
  return 'Customer'
}

function ownerName(state, job) {
  if (job.ownerRole === 'client') {
    return state.corporateClients.find((c) => c.id === job.ownerId)?.companyName || job.ownerId
  }
  if (job.ownerRole === 'oem') {
    return state.oemCompanies.find((o) => o.id === job.ownerId)?.companyName || job.ownerId
  }
  return state.customers.find((c) => c.id === job.ownerId)?.name || job.ownerId
}

export default function AdminBookings() {
  const { state, actions, selectors } = usePlatform()
  const [searchParams, setSearchParams] = useSearchParams()

  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [sourceFilter, setSourceFilter] = useState(searchParams.get('source') || 'all')
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [pinFilter, setPinFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get('priority') || 'all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const [detailJobId, setDetailJobId] = useState('')
  const [allocJobId, setAllocJobId] = useState('')
  const [cancelConfirm, setCancelConfirm] = useState(false)
  const [cancelReason, setCancelReason] = useState('Cancelled by operations')
  const [editPriority, setEditPriority] = useState('Medium')
  const [toast, setToast] = useState('')

  const canAssign = hasAdminPermission(state.adminRoleProfile, 'assign')
  const canEdit = hasAdminPermission(state.adminRoleProfile, 'edit')
  const canExport = hasAdminPermission(state.adminRoleProfile, 'export')

  const catalog = useMemo(
    () => getEffectiveServiceCatalog(state.serviceConfigOverrides),
    [state.serviceConfigOverrides],
  )

  useEffect(() => {
    const qParam = searchParams.get('q')
    const stParam = searchParams.get('status')
    const prParam = searchParams.get('priority')
    if (qParam !== null) setQuery(qParam)
    if (stParam) setStatusFilter(stParam)
    if (prParam) setPriorityFilter(prParam)
  }, [searchParams])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = state.jobs.filter((job) => {
      if (sourceFilter !== 'all' && (job.ownerRole || 'customer') !== sourceFilter) return false
      if (statusFilter === 'unassigned') {
        if (job.assignedProviderId || !['requested', 'under_review'].includes(job.status)) return false
      } else if (statusFilter === 'active') {
        if (['completed', 'cancelled'].includes(job.status)) return false
      } else if (statusFilter !== 'all' && job.status !== statusFilter) return false
      if (serviceFilter !== 'all' && job.serviceId !== serviceFilter) return false
      if (pinFilter !== 'all' && job.pincode !== pinFilter) return false
      if (priorityFilter !== 'all' && String(job.priority || 'Medium') !== priorityFilter) return false
      if (!q) return true
      const org = ownerName(state, job).toLowerCase()
      const svc = (getServiceById(job.serviceId)?.name || '').toLowerCase()
      const pro = selectors.providerName(job.assignedProviderId).toLowerCase()
      return (
        (job.ref || '').toLowerCase().includes(q) ||
        (job.id || '').toLowerCase().includes(q) ||
        org.includes(q) ||
        svc.includes(q) ||
        pro.includes(q) ||
        (job.taskLabel || '').toLowerCase().includes(q) ||
        (job.pincode || '').includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return (a.createdAt || 0) - (b.createdAt || 0)
      if (sortBy === 'amount') return (b.amount || 0) - (a.amount || 0)
      return (b.createdAt || 0) - (a.createdAt || 0)
    })
  }, [state, query, sourceFilter, statusFilter, serviceFilter, pinFilter, priorityFilter, sortBy, selectors])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const detailJob = state.jobs.find((j) => j.id === detailJobId) || null
  const allocJob = state.jobs.find((j) => j.id === allocJobId) || null
  const allocCandidates = useMemo(
    () => (allocJob ? rankAdminAllocationCandidates(state.serviceProviders, allocJob, state.jobs) : []),
    [allocJob, state.serviceProviders, state.jobs],
  )

  useEffect(() => {
    if (detailJob) {
      setEditPriority(detailJob.priority || 'Medium')
      setCancelConfirm(false)
    }
  }, [detailJob?.id])

  function notify(msg) {
    setToast(msg)
    window.setTimeout(() => setToast(''), 3500)
  }

  function clearFilters() {
    setQuery('')
    setSourceFilter('all')
    setStatusFilter('all')
    setServiceFilter('all')
    setPinFilter('all')
    setPriorityFilter('all')
    setPage(1)
    setSearchParams({}, { replace: true })
  }

  function handleExportCsv() {
    const headers = ['Ticket ID', 'Source', 'Owner', 'Service', 'Task', 'Location', 'PIN', 'Scheduled', 'Technician', 'Priority', 'Status', 'Amount']
    const rows = filtered.map((j) => [
      j.ref,
      sourceLabel(j.ownerRole),
      ownerName(state, j),
      getServiceById(j.serviceId)?.name || j.serviceId,
      j.taskLabel,
      j.siteLabel,
      j.pincode,
      `${j.scheduledDate} ${j.scheduledSlot}`,
      selectors.providerName(j.assignedProviderId),
      j.priority || 'Medium',
      j.status,
      j.amount || 0,
    ])
    triggerCsvDownload('onit-admin-bookings.csv', toCsv(headers, rows))
  }

  function handleAssign(providerId, providerName) {
    if (!allocJob) return
    actions.adminAssignTechnician(allocJob.id, providerId)
    notify(`Assigned ${providerName} to #${allocJob.ref}.`)
    setAllocJobId('')
  }

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Bookings &amp; Tickets</h1>
          <p className="tabular-nums">
            {filtered.length} matching of {state.jobs.length} total bookings across Customer, Corporate and OEM.
          </p>
        </div>
        <button
          type="button"
          className="outline-btn adm-btn-sm"
          disabled={!canExport || filtered.length === 0}
          onClick={handleExportCsv}
        >
          <Download size={14} aria-hidden="true" />
          Export CSV
        </button>
      </header>

      {toast && (
        <div className="prof-saved-banner" role="status">
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="adm-card adm-toolbar-card">
        <div className="adm-filters-grid">
          <input
            type="search"
            className="adm-input"
            placeholder="Search ID, customer, service, pro or PIN…"
            aria-label="Search bookings"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
          />
          <select
            className="adm-select"
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All sources</option>
            <option value="customer">Customer</option>
            <option value="client">Corporate</option>
            <option value="oem">OEM</option>
          </select>
          <select
            className="adm-select"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All statuses</option>
            <option value="unassigned">Unassigned</option>
            <option value="active">Active (open)</option>
            <option value="requested">Requested</option>
            <option value="under_review">Under review</option>
            <option value="assigned">Assigned</option>
            <option value="accepted">Accepted</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            className="adm-select"
            aria-label="Filter by service"
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All services</option>
            {catalog.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            className="adm-select"
            aria-label="Filter by location"
            value={pinFilter}
            onChange={(e) => {
              setPinFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All locations</option>
            {state.pincodeCoverage.map((p) => (
              <option key={p.pincode} value={p.pincode}>
                {p.areaName} ({p.pincode})
              </option>
            ))}
          </select>
          <select
            className="adm-select"
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select
            className="adm-select"
            aria-label="Sort bookings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="amount">Highest amount</option>
          </select>
          <button type="button" className="action text-xs justify-self-start" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      </div>

      {/* Unified Desktop Table */}
      <div className="adm-card adm-table-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Source</th>
                <th>Customer / Org</th>
                <th>Service</th>
                <th>Location</th>
                <th>Scheduled</th>
                <th>Technician</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="adm-empty-cell">
                    No bookings match the current filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((job) => {
                  const canAssignThis =
                    canAssign && !['completed', 'cancelled', 'in_progress'].includes(job.status)
                  return (
                    <tr
                      key={job.id}
                      className="adm-row-click"
                      onClick={() => setDetailJobId(job.id)}
                    >
                      <td className="tabular-nums font-bold whitespace-nowrap">#{job.ref}</td>
                      <td>
                        <span className="adm-source-pill">{sourceLabel(job.ownerRole)}</span>
                      </td>
                      <td>{ownerName(state, job)}</td>
                      <td>{getServiceById(job.serviceId)?.name || job.serviceId}</td>
                      <td className="tabular-nums">{job.pincode}</td>
                      <td className="whitespace-nowrap">{job.scheduledDate}</td>
                      <td>{selectors.providerName(job.assignedProviderId)}</td>
                      <td>{job.priority || 'Medium'}</td>
                      <td>
                        <StatusBadge status={job.status} />
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="action text-xs"
                            onClick={() => setDetailJobId(job.id)}
                          >
                            View
                          </button>
                          {canAssignThis && (
                            <button
                              type="button"
                              className="outline-btn adm-btn-xs"
                              onClick={() => setAllocJobId(job.id)}
                            >
                              {job.assignedProviderId ? 'Reassign' : 'Assign'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="adm-pagination">
          <span className="text-xs text-muted tabular-nums">
            Page {safePage} of {totalPages} ({filtered.length} records)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="outline-btn adm-btn-xs"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="outline-btn adm-btn-xs"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Booking Details Drawer */}
      {detailJob && (
        <div className="adm-drawer-layer" role="dialog" aria-modal="true" aria-label={`Booking #${detailJob.ref}`}>
          <button
            type="button"
            className="adm-drawer-backdrop"
            aria-label="Close booking drawer"
            onClick={() => setDetailJobId('')}
          />
          <aside className="adm-drawer-panel">
            <header className="adm-drawer-head">
              <div>
                <div className="flex items-center gap-2">
                  <h2>#{detailJob.ref}</h2>
                  <StatusBadge status={detailJob.status} />
                </div>
                <small className="text-xs text-muted">
                  {sourceLabel(detailJob.ownerRole)} · {ownerName(state, detailJob)}
                </small>
              </div>
              <button
                type="button"
                className="close"
                aria-label="Close"
                onClick={() => setDetailJobId('')}
              >
                <X size={18} />
              </button>
            </header>

            <div className="adm-drawer-body">
              <section className="adm-drawer-sec">
                <h3>Service details</h3>
                <dl className="adm-dl">
                  <div><dt>Service</dt><dd>{getServiceById(detailJob.serviceId)?.name || detailJob.serviceId}</dd></div>
                  <div><dt>Task</dt><dd>{detailJob.taskLabel}</dd></div>
                  <div><dt>Schedule</dt><dd>{detailJob.scheduledDate} · {detailJob.scheduledSlot}</dd></div>
                  <div><dt>Location</dt><dd>{detailJob.siteLabel} ({detailJob.pincode})</dd></div>
                  <div><dt>Technician</dt><dd>{selectors.providerName(detailJob.assignedProviderId)}</dd></div>
                  <div><dt>Amount snapshot</dt><dd className="tabular-nums">{formatInr(detailJob.amount)}</dd></div>
                  {detailJob.ownerRole === 'oem' && (
                    <div><dt>Warranty</dt><dd>{WARRANTY_LABELS[classifyOemWarranty(detailJob)] || 'Pending'}</dd></div>
                  )}
                </dl>
                {detailJob.description && (
                  <p className="adm-note-box mt-2">{detailJob.description}</p>
                )}
              </section>

              {/* Priority edit (permitted fields only — never bypasses provider OTP completion!) */}
              {canEdit && !['completed', 'cancelled'].includes(detailJob.status) && (
                <section className="adm-drawer-sec">
                  <h3>Update priority</h3>
                  <div className="flex gap-2">
                    <select
                      className="adm-select flex-1"
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value)}
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                    <button
                      type="button"
                      className="btn adm-btn-sm"
                      onClick={() => {
                        actions.adminUpdateJob({ jobId: detailJob.id, priority: editPriority })
                        notify(`Updated priority for #${detailJob.ref} to ${editPriority}.`)
                      }}
                    >
                      Save
                    </button>
                  </div>
                </section>
              )}

              {/* Related Invoices & Complaints */}
              <section className="adm-drawer-sec">
                <h3>Linked records</h3>
                <p className="text-xs text-muted">
                  Invoices: {state.invoices.filter((i) => i.jobId === detailJob.id).length} · Complaints:{' '}
                  {state.complaints.filter((c) => c.jobId === detailJob.id).length} · Reviews:{' '}
                  {state.reviews.filter((r) => r.jobId === detailJob.id).length}
                </p>
                {detailJob.status !== 'completed' && detailJob.status !== 'cancelled' && (
                  <p className="text-[11px] text-muted mt-1">
                    Job completion must be executed by the assigned provider using OTP verification.
                  </p>
                )}
              </section>

              {cancelConfirm && (
                <section className="adm-danger-box">
                  <strong className="text-sm text-error-fg">Confirm cancellation of #{detailJob.ref}</strong>
                  <input
                    type="text"
                    className="adm-input mt-2"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for cancellation"
                  />
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      className="danger-btn adm-btn-xs"
                      onClick={() => {
                        actions.adminCancelBooking(detailJob.id, cancelReason)
                        notify(`Cancelled booking #${detailJob.ref}.`)
                        setCancelConfirm(false)
                      }}
                    >
                      Confirm cancel
                    </button>
                    <button
                      type="button"
                      className="outline-btn adm-btn-xs"
                      onClick={() => setCancelConfirm(false)}
                    >
                      Keep booking
                    </button>
                  </div>
                </section>
              )}
            </div>

            <footer className="adm-drawer-foot">
              {canAssign && !['completed', 'cancelled', 'in_progress'].includes(detailJob.status) && (
                <button
                  type="button"
                  className="btn adm-btn-sm flex-1"
                  onClick={() => {
                    const id = detailJob.id
                    setDetailJobId('')
                    setAllocJobId(id)
                  }}
                >
                  <UserCheck size={15} aria-hidden="true" />
                  {detailJob.assignedProviderId ? 'Reassign technician' : 'Assign technician'}
                </button>
              )}
              {canEdit && ['requested', 'under_review', 'assigned', 'accepted', 'in_progress'].includes(detailJob.status) && !cancelConfirm && (
                <button
                  type="button"
                  className="danger-btn adm-btn-sm"
                  onClick={() => setCancelConfirm(true)}
                >
                  Cancel booking
                </button>
              )}
            </footer>
          </aside>
        </div>
      )}

      {/* Intelligent Technician Allocation Drawer ("Suggested assignment") */}
      {allocJob && (
        <div className="adm-drawer-layer" role="dialog" aria-modal="true" aria-label="Suggested technician assignment">
          <button
            type="button"
            className="adm-drawer-backdrop"
            aria-label="Close technician allocation"
            onClick={() => setAllocJobId('')}
          />
          <aside className="adm-drawer-panel adm-alloc-panel">
            <header className="adm-drawer-head">
              <div>
                <span className="adm-kicker">Suggested assignment</span>
                <h2>#{allocJob.ref} · {getServiceById(allocJob.serviceId)?.name || allocJob.serviceId}</h2>
                <small className="text-xs text-muted tabular-nums">
                  {allocJob.taskLabel} · PIN {allocJob.pincode}
                </small>
              </div>
              <button
                type="button"
                className="close"
                aria-label="Close"
                onClick={() => setAllocJobId('')}
              >
                <X size={18} />
              </button>
            </header>

            <div className="adm-drawer-body">
              {allocCandidates.map((cand, idx) => {
                const isTop = cand.eligible && idx === 0
                return (
                  <article
                    key={cand.provider.id}
                    className={'adm-alloc-card' + (isTop ? ' is-recommended' : '') + (!cand.eligible ? ' is-ineligible' : '')}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {isTop && (
                          <span className="adm-rec-pill">Recommended technician</span>
                        )}
                        <strong className="block text-sm text-ink mt-1">{cand.provider.name}</strong>
                        <small className="block text-xs text-muted tabular-nums">
                          {cand.openJobs} of {cand.maxJobs} active jobs ·{' '}
                          {cand.provider.availability === 'available' ? 'Online' : 'Offline'}
                          {cand.provider.sampleRating ? (
                            <>
                              {' '}
                              · <Star size={11} fill="#f5b233" stroke="#d99316" className="inline -mt-0.5" />{' '}
                              {cand.provider.sampleRating}
                            </>
                          ) : null}
                        </small>
                      </div>
                      <button
                        type="button"
                        className={isTop ? 'btn adm-btn-xs' : 'outline-btn adm-btn-xs'}
                        disabled={!cand.eligible}
                        onClick={() => handleAssign(cand.provider.id, cand.provider.name)}
                      >
                        {cand.isCurrent ? 'Assigned' : cand.eligible ? 'Assign' : 'Ineligible'}
                      </button>
                    </div>

                    {cand.reasons.length > 0 && (
                      <ul className="adm-reason-list">
                        {cand.reasons.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    )}

                    {!cand.eligible && cand.blockers.length > 0 && (
                      <p className="text-[11px] text-error-fg mt-2">
                        {cand.blockers.join(' · ')}
                      </p>
                    )}
                  </article>
                )
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
