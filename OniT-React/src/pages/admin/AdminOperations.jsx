import { useMemo, useState } from 'react'
import { CheckCircle2, Star, X } from 'lucide-react'
import { usePlatform } from '../../context/AppContext'
import { getServiceById } from '../../data/catalog'
import { StatusBadge } from '../../components/common/DashboardUI'
import {
  formatInr,
  getEffectiveServiceCatalog,
  hasAdminPermission,
} from '../../utils/adminConfig'

function ownerLabel(state, role, id) {
  if (role === 'client') return state.corporateClients.find((c) => c.id === id)?.companyName || id
  if (role === 'oem') return state.oemCompanies.find((o) => o.id === id)?.companyName || id
  return state.customers.find((c) => c.id === id)?.name || id
}

// ---------- 13. Service Catalogue Management ----------
export function AdminServices() {
  const { state, actions } = usePlatform()
  const catalog = useMemo(
    () => getEffectiveServiceCatalog(state.serviceConfigOverrides),
    [state.serviceConfigOverrides],
  )
  const [selectedId, setSelectedId] = useState(catalog[0]?.id || '')
  const [draftDesc, setDraftDesc] = useState('')
  const [editingTaskId, setEditingTaskId] = useState('')
  const [draftTaskName, setDraftTaskName] = useState('')
  const [draftTaskPrice, setDraftTaskPrice] = useState('')
  const [toast, setToast] = useState('')
  const canEdit = hasAdminPermission(state.adminRoleProfile, 'edit')

  const selected = catalog.find((s) => s.id === selectedId) || catalog[0]

  function notify(msg) {
    setToast(msg)
    window.setTimeout(() => setToast(''), 3000)
  }

  function selectCategory(svc) {
    setSelectedId(svc.id)
    setDraftDesc(svc.summary)
    setEditingTaskId('')
  }

  function startTaskEdit(task) {
    setEditingTaskId(task.id)
    setDraftTaskName(task.name)
    setDraftTaskPrice(String(task.price))
  }

  function saveTask(serviceId, taskId) {
    const numPrice = Number(draftTaskPrice)
    if (!Number.isFinite(numPrice) || numPrice < 0) return
    actions.adminUpdateServiceConfig({
      serviceId,
      taskId,
      taskName: draftTaskName.trim(),
      taskPrice: numPrice,
    })
    setEditingTaskId('')
    notify('Task updated. Historical booking prices stay preserved.')
  }

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Service Catalogue</h1>
          <p>
            Manage descriptions, task pricing and active status across all 9 services. Existing
            bookings keep their original price snapshots.
          </p>
        </div>
      </header>

      {toast && (
        <div className="prof-saved-banner" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      <div className="adm-split-grid">
        {/* Category List */}
        <section className="adm-card adm-svc-list" aria-label="Service categories">
          {catalog.map((svc) => {
            const active = svc.id === selected?.id
            return (
              <button
                key={svc.id}
                type="button"
                className={'adm-svc-row' + (active ? ' is-active' : '')}
                onClick={() => selectCategory(svc)}
              >
                <div className="min-w-0 text-left">
                  <strong className="block text-sm text-ink truncate">{svc.name}</strong>
                  <small className="block text-xs text-muted tabular-nums">
                    {svc.tasks.length} tasks · ID: {svc.id}
                  </small>
                </div>
                <span className={'adm-pill ' + (svc.active ? 'is-ok' : 'is-off')}>
                  {svc.active ? 'Active' : 'Inactive'}
                </span>
              </button>
            )
          })}
        </section>

        {/* Category Details & Task Price Editor */}
        {selected && (
          <section className="adm-card" aria-label={selected.name + ' configuration'}>
            <div className="adm-card-head">
              <div>
                <h2>{selected.name}</h2>
                <small className="text-xs text-muted">Stable ID: {selected.id}</small>
              </div>
              {canEdit && (
                <button
                  type="button"
                  className={selected.active ? 'outline-btn adm-btn-xs' : 'btn adm-btn-xs'}
                  onClick={() => {
                    actions.adminUpdateServiceConfig({
                      serviceId: selected.id,
                      active: !selected.active,
                    })
                    notify(`${selected.name} ${selected.active ? 'deactivated' : 'activated'}.`)
                  }}
                >
                  {selected.active ? 'Deactivate category' : 'Activate category'}
                </button>
              )}
            </div>

            <div className="adm-svc-desc-box">
              <label className="adm-field">
                <span>Service description</span>
                <input
                  type="text"
                  className="adm-input"
                  value={draftDesc || selected.summary}
                  disabled={!canEdit}
                  onChange={(e) => setDraftDesc(e.target.value)}
                />
              </label>
              {canEdit && (
                <button
                  type="button"
                  className="btn adm-btn-xs self-end"
                  onClick={() => {
                    actions.adminUpdateServiceConfig({
                      serviceId: selected.id,
                      description: (draftDesc || selected.summary).trim(),
                    })
                    notify(`Updated description for ${selected.name}.`)
                  }}
                >
                  Save description
                </button>
              )}
            </div>

            <div className="adm-table-wrap mt-4">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Sample Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.tasks.map((task) => {
                    const editing = editingTaskId === task.id
                    return (
                      <tr key={task.id}>
                        <td>
                          {editing ? (
                            <input
                              type="text"
                              className="adm-input"
                              aria-label="Task name"
                              value={draftTaskName}
                              onChange={(e) => setDraftTaskName(e.target.value)}
                            />
                          ) : (
                            <strong>{task.name}</strong>
                          )}
                        </td>
                        <td className="tabular-nums">
                          {editing ? (
                            <input
                              type="number"
                              min="0"
                              className="adm-input adm-num-input"
                              aria-label="Sample price"
                              value={draftTaskPrice}
                              onChange={(e) => setDraftTaskPrice(e.target.value)}
                            />
                          ) : (
                            formatInr(task.price)
                          )}
                        </td>
                        <td>
                          <span className={'adm-pill ' + (task.active ? 'is-ok' : 'is-off')}>
                            {task.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          {canEdit && (
                            <div className="flex flex-wrap items-center gap-2">
                              {editing ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn adm-btn-xs"
                                    onClick={() => saveTask(selected.id, task.id)}
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    className="action text-xs"
                                    onClick={() => setEditingTaskId('')}
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="outline-btn adm-btn-xs"
                                    onClick={() => startTaskEdit(task)}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="action text-xs"
                                    onClick={() => {
                                      actions.adminUpdateServiceConfig({
                                        serviceId: selected.id,
                                        taskId: task.id,
                                        taskActive: !task.active,
                                      })
                                      notify(
                                        `${task.name} ${task.active ? 'deactivated' : 'activated'}.`,
                                      )
                                    }}
                                  >
                                    {task.active ? 'Disable' : 'Enable'}
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

// ---------- 14. Complaint Management ----------
export function AdminComplaints() {
  const { state, actions } = usePlatform()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [selectedId, setSelectedId] = useState('')
  const [nextStatus, setNextStatus] = useState('open')
  const [notes, setNotes] = useState('')
  const [remarks, setRemarks] = useState('')
  const [toast, setToast] = useState('')
  const canEdit = hasAdminPermission(state.adminRoleProfile, 'edit')

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.complaints
      .filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false
        if (sourceFilter !== 'all' && (c.raisedByRole || 'customer') !== sourceFilter) return false
        if (!q) return true
        const owner = ownerLabel(state, c.raisedByRole, c.raisedById).toLowerCase()
        return (
          (c.id || '').toLowerCase().includes(q) ||
          (c.jobId || '').toLowerCase().includes(q) ||
          (c.category || '').toLowerCase().includes(q) ||
          owner.includes(q) ||
          (c.description || '').toLowerCase().includes(q)
        )
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  }, [state, query, statusFilter, sourceFilter])

  const selected = rows.find((c) => c.id === selectedId) || null
  const linkedJob = selected ? state.jobs.find((j) => j.id === selected.jobId) : null

  function openComplaint(cmp) {
    setSelectedId(cmp.id)
    setNextStatus(cmp.status || 'open')
    setNotes(cmp.internalNotes || '')
    setRemarks(cmp.resolutionRemarks || '')
  }

  function notify(msg) {
    setToast(msg)
    window.setTimeout(() => setToast(''), 3000)
  }

  function handleSave(overrideStatus) {
    if (!selected) return
    const statusToSave = overrideStatus || nextStatus
    actions.adminUpdateComplaint({
      complaintId: selected.id,
      status: statusToSave,
      internalNotes: notes,
      resolutionRemarks: remarks,
    })
    setNextStatus(statusToSave)
    notify(`Complaint #${selected.id} updated to ${statusToSave.replace('_', ' ')}.`)
  }

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Complaint Management</h1>
          <p>Centralized resolution centre synced across Customer, Corporate and OEM dashboards.</p>
        </div>
      </header>

      {toast && (
        <div className="prof-saved-banner" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      <div className="adm-card adm-toolbar-card">
        <div className="adm-filters-inline">
          <input
            type="search"
            className="adm-input"
            placeholder="Search complaint ID, ticket or category…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="under_review">Under review</option>
            <option value="escalated">Escalated</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
          <select className="adm-select" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
            <option value="all">All sources</option>
            <option value="customer">Customer</option>
            <option value="client">Corporate</option>
            <option value="oem">OEM</option>
          </select>
        </div>
      </div>

      <div className="adm-card adm-table-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Ticket</th>
                <th>Source</th>
                <th>Account</th>
                <th>Category</th>
                <th>Created</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="adm-empty-cell">No complaints match your filters.</td>
                </tr>
              ) : (
                rows.map((cmp) => {
                  const job = state.jobs.find((j) => j.id === cmp.jobId)
                  return (
                    <tr key={cmp.id}>
                      <td className="tabular-nums font-bold">#{cmp.id}</td>
                      <td className="tabular-nums">#{job?.ref || cmp.jobId}</td>
                      <td><span className="adm-source-pill">{cmp.raisedByRole || 'customer'}</span></td>
                      <td>{ownerLabel(state, cmp.raisedByRole, cmp.raisedById)}</td>
                      <td>{cmp.category}</td>
                      <td className="whitespace-nowrap">
                        {cmp.createdAt
                          ? new Date(cmp.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })
                          : '—'}
                      </td>
                      <td><StatusBadge status={cmp.status} /></td>
                      <td>
                        <button type="button" className="action text-xs" onClick={() => openComplaint(cmp)}>
                          Manage
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="adm-drawer-layer" role="dialog" aria-modal="true" aria-label={`Complaint #${selected.id}`}>
          <button type="button" className="adm-drawer-backdrop" onClick={() => setSelectedId('')} aria-label="Close" />
          <aside className="adm-drawer-panel">
            <header className="adm-drawer-head">
              <div>
                <div className="flex items-center gap-2">
                  <h2>#{selected.id}</h2>
                  <StatusBadge status={selected.status} />
                </div>
                <small className="text-xs text-muted">
                  {selected.category} · {ownerLabel(state, selected.raisedByRole, selected.raisedById)}
                </small>
              </div>
              <button type="button" className="close" onClick={() => setSelectedId('')} aria-label="Close">
                <X size={18} />
              </button>
            </header>

            <div className="adm-drawer-body">
              <section className="adm-drawer-sec">
                <h3>Complaint details</h3>
                <p className="adm-note-box">{selected.description}</p>
                {linkedJob && (
                  <p className="text-xs text-muted mt-2">
                    Linked ticket: <strong>#{linkedJob.ref}</strong> ·{' '}
                    {getServiceById(linkedJob.serviceId)?.name} ({linkedJob.status})
                  </p>
                )}
              </section>

              <section className="adm-drawer-sec">
                <h3>Workflow &amp; remarks</h3>
                <label className="adm-field">
                  <span>Status</span>
                  <select
                    className="adm-select"
                    disabled={!canEdit}
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                  >
                    <option value="open">Open</option>
                    <option value="under_review">Under review</option>
                    <option value="escalated">Escalated</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </label>

                <label className="adm-field">
                  <span>Internal notes (demo only)</span>
                  <textarea
                    rows="2"
                    className="adm-textarea"
                    disabled={!canEdit}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add internal triage context…"
                  />
                </label>

                <label className="adm-field">
                  <span>Resolution remarks</span>
                  <textarea
                    rows="2"
                    className="adm-textarea"
                    disabled={!canEdit}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Summarize the resolution provided…"
                  />
                </label>
              </section>
            </div>

            {canEdit && (
              <footer className="adm-drawer-foot">
                <button type="button" className="btn adm-btn-sm flex-1" onClick={() => handleSave()}>
                  Save update
                </button>
                {selected.status !== 'escalated' && (
                  <button
                    type="button"
                    className="outline-btn adm-btn-sm"
                    onClick={() => handleSave('escalated')}
                  >
                    Escalate
                  </button>
                )}
                {selected.status !== 'resolved' && (
                  <button
                    type="button"
                    className="outline-btn adm-btn-sm"
                    onClick={() => handleSave('resolved')}
                  >
                    Mark resolved
                  </button>
                )}
              </footer>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}

// ---------- 15. Review Moderation ----------
export function AdminReviews() {
  const { state, actions } = usePlatform()
  const [tab, setTab] = useState('pending_review')
  const [rejectingId, setRejectingId] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [toast, setToast] = useState('')
  const canApprove = hasAdminPermission(state.adminRoleProfile, 'approve')

  const counts = useMemo(() => {
    const all = state.reviews
    return {
      pending_review: all.filter((r) => (r.moderationStatus || 'pending_review') === 'pending_review').length,
      approved: all.filter((r) => r.moderationStatus === 'approved').length,
      rejected: all.filter((r) => r.moderationStatus === 'rejected').length,
      all: all.length,
    }
  }, [state.reviews])

  const filtered = useMemo(() => {
    return [...state.reviews]
      .filter((r) => {
        const st = r.moderationStatus || 'pending_review'
        return tab === 'all' ? true : st === tab
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  }, [state.reviews, tab])

  function notify(msg) {
    setToast(msg)
    window.setTimeout(() => setToast(''), 3000)
  }

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Review Moderation</h1>
          <p>
            Moderate positive and negative demo reviews identically. Official published ratings (4.8/5)
            are never modified.
          </p>
        </div>
      </header>

      {toast && (
        <div className="prof-saved-banner" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      <div className="adm-seg-group" role="tablist" aria-label="Filter reviews by moderation status">
        {[
          { id: 'pending_review', label: `Pending (${counts.pending_review})` },
          { id: 'approved', label: `Approved (${counts.approved})` },
          { id: 'rejected', label: `Rejected (${counts.rejected})` },
          { id: 'all', label: `All (${counts.all})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={'adm-seg-btn' + (tab === t.id ? ' is-active' : '')}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="adm-review-list">
        {filtered.length === 0 ? (
          <div className="adm-card adm-empty-cell">No reviews in this moderation queue.</div>
        ) : (
          filtered.map((rev) => {
            const job = state.jobs.find((j) => j.id === rev.jobId)
            const cust = state.customers.find((c) => c.id === rev.customerId)
            const st = rev.moderationStatus || 'pending_review'
            return (
              <article key={rev.id} className="adm-card adm-review-card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong>{cust?.name || rev.customerId}</strong>
                      <span className="adm-source-pill">
                        {getServiceById(rev.serviceId || job?.serviceId)?.name || rev.serviceId}
                      </span>
                      <span className="text-xs text-muted tabular-nums">
                        #{job?.ref || rev.jobId}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1 mt-1 text-xs font-bold tabular-nums">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={13}
                          fill={n <= rev.stars ? '#f5b233' : 'none'}
                          stroke={n <= rev.stars ? '#d99316' : '#cbd5e1'}
                        />
                      ))}
                      <span className="ml-1">{rev.stars} / 5</span>
                    </div>
                  </div>
                  <StatusBadge status={st === 'pending_review' ? 'under_review' : st} />
                </div>

                <p className="text-sm text-ink-secondary leading-relaxed">{rev.comment}</p>

                {Array.isArray(rev.tags) && rev.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rev.tags.map((t) => (
                      <span key={t} className="adm-tag-pill">{t}</span>
                    ))}
                  </div>
                )}

                {rev.rejectionReason && (
                  <p className="text-xs text-error-fg">Rejection reason: {rev.rejectionReason}</p>
                )}

                <div className="adm-review-foot">
                  <small className="text-xs text-muted tabular-nums">
                    {rev.createdAt
                      ? new Date(rev.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'Saved locally'}
                  </small>

                  {canApprove && (
                    <div className="flex flex-wrap items-center gap-2">
                      {st !== 'approved' && (
                        <button
                          type="button"
                          className="btn adm-btn-xs"
                          onClick={() => {
                            actions.adminModerateReview(rev.id, 'approved')
                            notify(`Approved review #${rev.id} (demo moderation).`)
                          }}
                        >
                          Approve
                        </button>
                      )}
                      {st !== 'rejected' && (
                        <button
                          type="button"
                          className="danger-btn adm-btn-xs"
                          onClick={() => {
                            setRejectingId(rev.id)
                            setRejectReason('')
                          }}
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {rejectingId === rev.id && (
                  <div className="adm-danger-box mt-2">
                    <label className="adm-field">
                      <span>Rejection reason</span>
                      <input
                        type="text"
                        className="adm-input"
                        value={rejectReason}
                        placeholder="Reason for rejecting this demo review…"
                        onChange={(e) => setRejectReason(e.target.value)}
                      />
                    </label>
                    <div className="flex gap-2 mt-2">
                      <button
                        type="button"
                        className="danger-btn adm-btn-xs"
                        onClick={() => {
                          actions.adminModerateReview(
                            rev.id,
                            'rejected',
                            rejectReason || 'Policy review',
                          )
                          setRejectingId('')
                          notify(`Rejected review #${rev.id}.`)
                        }}
                      >
                        Confirm reject
                      </button>
                      <button
                        type="button"
                        className="outline-btn adm-btn-xs"
                        onClick={() => setRejectingId('')}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </article>
            )
          })
        )}
      </div>
    </div>
  )
}
