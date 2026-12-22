import { useEffect, useId, useRef } from 'react'
import { Check, Clock, Cpu, MapPin, ShieldCheck, Wrench, X } from 'lucide-react'
import { computeTicketTat } from '../../utils/oemAnalytics'
import { usePlatform } from '../../context/AppContext'
import { StatusBadge } from '../common/DashboardUI'

const FLOW = ['requested', 'assigned', 'accepted', 'in_progress', 'completed']

export default function OemTicketDrawer({ job, products = [], partsUsage = [], invoices = [], onClose }) {
  const { selectors, actions } = usePlatform()
  const titleId = useId()
  const headRef = useRef(null)

  useEffect(() => {
    if (!job) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    window.setTimeout(() => headRef.current?.focus(), 20)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [job, onClose])

  if (!job) return null

  const product = products.find((p) => p.id === job.productId) || null
  const tat = computeTicketTat(job)
  const usedParts = partsUsage.filter((u) => u.jobId === job.id)
  const invoice = invoices.find((inv) => inv.jobId === job.id) || null
  const eligible = selectors.eligibleProvidersForJob(job)
  const canMutate = !['completed', 'cancelled'].includes(job.status)
  const reachedIdx = job.status === 'under_review' ? 0 : FLOW.indexOf(job.status)

  return (
    <div className="pro-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="pro-drawer-backdrop" aria-label="Close OEM ticket drawer" onClick={onClose} />
      <aside className="pro-drawer-panel b2b-drawer">
        <div className="pro-drawer-head">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} ref={headRef} tabIndex={-1} className="outline-none text-lg tabular-nums">
                Ticket #{job.ref}
              </h2>
              <StatusBadge status={job.status} />
            </div>
            <small>
              {product?.name || job.serviceId} · {job.serviceType || 'Repair'}
            </small>
          </div>
          <button type="button" className="close" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="pro-drawer-body">
          <div className="box saved text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-muted">Model / SKU</span>
              <strong>{product?.sku || '—'}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted">Serial number</span>
              <strong className="tabular-nums">{job.serialNumber || 'Not recorded'}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted">Priority</span>
              <span className={'prio-badge prio-' + (job.priority || 'Medium').toLowerCase()}>
                {job.priority || 'Medium'}
              </span>
            </div>
          </div>

          <div className="box text-sm">
            <strong className="inline-flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-brand" aria-hidden="true" />
              Warranty assessment
            </strong>
            <span className={'badge w-fit ' + (job.warrantyStatus === 'in_warranty' ? 'badge-completed' : job.warrantyStatus === 'out_of_warranty' ? 'badge-cancelled' : 'badge-pending')}>
              {(job.warrantyStatus || 'pending_verification').replaceAll('_', ' ')}
            </span>
            <small>{job.warrantyReason || 'Verify invoice and purchase date manually.'}</small>
          </div>

          <div className="box text-sm">
            <strong className="inline-flex items-center gap-1.5">
              <Clock size={15} className="text-brand" aria-hidden="true" />
              Demo TAT status
            </strong>
            <span
              className={
                'badge w-fit ' +
                (tat.state === 'overdue' || tat.state === 'resolved_late'
                  ? 'badge-cancelled'
                  : tat.state === 'at_risk'
                    ? 'badge-pending'
                    : 'badge-completed')
              }
            >
              {tat.label}
            </span>
            {tat.targetHours && (
              <small className="tabular-nums">
                Target: {tat.targetHours}h · Elapsed: {tat.elapsedHours ?? '—'}h
                {tat.overdueHours > 0 ? ` · Overdue by ${tat.overdueHours}h` : ''}
                {tat.remainingHours > 0 ? ` · Remaining: ${tat.remainingHours}h` : ''}
              </small>
            )}
          </div>

          <div className="box text-sm">
            <p className="flex items-center gap-2 text-ink-secondary">
              <MapPin size={15} className="text-brand shrink-0" aria-hidden="true" />
              <span>{job.customerName ? `${job.customerName} · ` : ''}{job.siteLabel} ({job.pincode})</span>
            </p>
            <p className="flex items-center gap-2 text-ink-secondary">
              <Wrench size={15} className="text-brand shrink-0" aria-hidden="true" />
              <span>{selectors.providerName(job.assignedProviderId)}</span>
            </p>
            <p className="text-muted mt-1">{job.description}</p>
          </div>

          <div className="box">
            <strong className="text-sm">Workflow timeline</strong>
            {job.status === 'cancelled' ? (
              <div className="info info-error text-xs">Cancelled</div>
            ) : (
              <ol className="track-timeline">
                {FLOW.map((k, idx) => {
                  const done = idx < reachedIdx || (job.status === 'completed' && idx === reachedIdx)
                  const curr = idx === reachedIdx && job.status !== 'completed'
                  return (
                    <li key={k} className={'track-step' + (done ? ' is-done' : '') + (curr ? ' is-current' : '')}>
                      <span className="track-dot">{done ? <Check size={11} /> : idx + 1}</span>
                      <span className="track-step-label">{k.replace('_', ' ')}</span>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>

          {usedParts.length > 0 && (
            <div className="box text-sm">
              <strong className="inline-flex items-center gap-1.5">
                <Cpu size={15} className="text-brand" aria-hidden="true" />
                Parts used ({usedParts.length})
              </strong>
              {usedParts.map((u) => (
                <div key={u.id} className="flex justify-between gap-2 text-xs pt-1 border-t border-line first:border-0">
                  <span>{u.partName} × {u.quantity}</span>
                  <strong className="tabular-nums">₹{u.totalCost}</strong>
                </div>
              ))}
            </div>
          )}

          {invoice && (
            <div className="box saved text-sm">
              <div className="flex justify-between">
                <strong>Sample Invoice · {invoice.id}</strong>
                <StatusBadge status={invoice.status} />
              </div>
              <small className="tabular-nums">
                Service: ₹{invoice.serviceCharge ?? job.amount} · Parts: ₹{invoice.partsCost ?? 0} · Total: ₹{invoice.total}
              </small>
            </div>
          )}

          {canMutate && (
            <div className="flex flex-wrap gap-2">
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
                  actions.cancelBooking(job.id, 'Cancelled from OEM Portal')
                  onClose()
                }}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
