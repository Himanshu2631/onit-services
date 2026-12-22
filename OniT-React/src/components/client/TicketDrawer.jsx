import { useEffect, useId, useRef } from 'react'
import { X, CalendarDays, MapPin, Wrench, AlertTriangle, Check } from 'lucide-react'
import { getServiceById } from '../../data/catalog'
import { usePlatform } from '../../context/AppContext'
import { StatusBadge } from '../common/DashboardUI'

const FLOW = ['requested', 'assigned', 'accepted', 'in_progress', 'completed']
const FLOW_LABELS = {
  requested: 'Requested',
  assigned: 'Assigned',
  accepted: 'Accepted',
  in_progress: 'In progress',
  completed: 'Completed',
}

export default function TicketDrawer({ job, complaints = [], onClose }) {
  const { selectors, actions } = usePlatform()
  const titleId = useId()
  const headRef = useRef(null)

  useEffect(() => {
    if (!job) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    window.setTimeout(() => headRef.current?.focus(), 20)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [job, onClose])

  if (!job) return null

  const svc = getServiceById(job.serviceId)
  const linkedComplaints = complaints.filter((c) => c.jobId === job.id)
  const eligible = selectors.eligibleProvidersForJob(job)
  const canMutate = !['completed', 'cancelled'].includes(job.status)
  const reachedIdx = job.status === 'under_review' ? 0 : FLOW.indexOf(job.status)

  return (
    <div className="pro-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="pro-drawer-backdrop" aria-label="Close ticket details" onClick={onClose} />
      <aside className="pro-drawer-panel b2b-drawer">
        <div className="pro-drawer-head">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} ref={headRef} tabIndex={-1} className="outline-none text-lg tabular-nums">
                Ticket #{job.ref}
              </h2>
              <StatusBadge status={job.status} />
            </div>
            <small className="mt-0.5">{svc?.name || job.serviceId} · {job.taskLabel}</small>
          </div>
          <button type="button" className="close" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="pro-drawer-body">
          <div className="box saved">
            <div className="flex justify-between gap-2 text-sm">
              <span className="text-muted">Priority</span>
              <span className={'prio-badge prio-' + (job.priority || 'Medium').toLowerCase()}>
                {job.priority || 'Medium'}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-sm">
              <span className="text-muted">Created</span>
              <strong className="tabular-nums">
                {job.createdAt
                  ? new Date(job.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : '—'}
              </strong>
            </div>
            <div className="flex justify-between gap-2 text-sm">
              <span className="text-muted">Estimate (sample)</span>
              <strong className="tabular-nums">₹{job.amount}</strong>
            </div>
          </div>

          <div className="box">
            <h3 className="text-sm">Site &amp; schedule</h3>
            <p className="text-sm text-ink-secondary flex items-center gap-2">
              <MapPin size={15} className="text-brand shrink-0" aria-hidden="true" />
              <span>
                {job.siteLabel} ({job.pincode})
              </span>
            </p>
            <p className="text-sm text-ink-secondary flex items-center gap-2 tabular-nums">
              <CalendarDays size={15} className="text-brand shrink-0" aria-hidden="true" />
              <span>
                {job.scheduledDate} · {job.scheduledSlot}
              </span>
            </p>
            <p className="text-sm text-ink-secondary flex items-center gap-2">
              <Wrench size={15} className="text-brand shrink-0" aria-hidden="true" />
              <span>{selectors.providerName(job.assignedProviderId)}</span>
            </p>
          </div>

          <div className="box">
            <h3 className="text-sm">Issue description</h3>
            <p className="text-sm text-ink-secondary">{job.description || 'No description provided.'}</p>
          </div>

          <div className="box">
            <h3 className="text-sm">Workflow timeline</h3>
            {job.status === 'cancelled' ? (
              <div className="info info-error text-xs">Cancelled</div>
            ) : (
              <ol className="track-timeline">
                {FLOW.map((stepKey, idx) => {
                  const done = idx < reachedIdx || (job.status === 'completed' && idx === reachedIdx)
                  const current = idx === reachedIdx && job.status !== 'completed'
                  return (
                    <li
                      key={stepKey}
                      className={'track-step' + (done ? ' is-done' : '') + (current ? ' is-current' : '')}
                    >
                      <span className="track-dot" aria-hidden="true">
                        {done ? <Check size={11} /> : idx + 1}
                      </span>
                      <span className="track-step-label">{FLOW_LABELS[stepKey]}</span>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>

          {linkedComplaints.length > 0 && (
            <div className="box">
              <h3 className="text-sm inline-flex items-center gap-1.5">
                <AlertTriangle size={15} className="text-warning-fg" aria-hidden="true" />
                Linked complaints ({linkedComplaints.length})
              </h3>
              {linkedComplaints.map((c) => (
                <div key={c.id} className="text-sm pt-2 border-t border-line first:border-0 first:pt-0">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="tabular-nums">{c.id}</strong>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-xs text-muted mt-1">{c.description}</p>
                </div>
              ))}
            </div>
          )}

          {canMutate && (
            <div className="flex flex-wrap gap-2 pt-2">
              {!job.assignedProviderId && eligible[0] && (
                <button
                  type="button"
                  className="btn flex-1"
                  onClick={() => actions.assignTechnician(job.id, eligible[0].provider.id)}
                >
                  Assign {eligible[0].provider.name}
                </button>
              )}
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  actions.cancelBooking(job.id, 'Cancelled from Corporate Portal')
                  onClose()
                }}
              >
                Cancel ticket
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
