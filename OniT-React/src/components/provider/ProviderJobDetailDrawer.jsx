import { useEffect, useId, useRef, useState } from 'react'
import { CalendarDays, MapPin, Package, ShieldCheck, Wallet, X } from 'lucide-react'
import { areas, getServiceById } from '../../data/catalog'
import { DECLINE_REASONS } from '../../utils/providerAnalytics'
import { formatInr, resolveProviderJobEarnings } from '../../utils/providerEarnings'
import { usePlatform } from '../../context/AppContext'
import { ServiceGlyph, StatusBadge } from '../common/DashboardUI'

function getOriginLabel(source) {
  if (source === 'client') return 'Corporate'
  if (source === 'oem') return 'OEM'
  return 'Customer'
}

export default function ProviderJobDetailDrawer({
  job,
  providerId,
  provider = null,
  earnings = [],
  onClose,
  onStartExecution,
}) {
  const { state, actions } = usePlatform()
  const titleId = useId()
  const headRef = useRef(null)
  const [declineOpen, setDeclineOpen] = useState(false)
  const [declineReason, setDeclineReason] = useState(DECLINE_REASONS[0])

  useEffect(() => {
    if (!job) return
    setDeclineOpen(false)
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
  const isAssignedToMe = job.assignedProviderId === providerId
  const acceptedOrLater = ['accepted', 'in_progress', 'completed'].includes(job.status)
  const product = job.productId ? state.products.find((p) => p.id === job.productId) : null
  const resolvedProvider =
    provider || state.serviceProviders.find((p) => p.id === (job.assignedProviderId || providerId)) || null
  const matchedEarning =
    (Array.isArray(earnings) && earnings.length > 0 ? earnings : state.earnings).find(
      (e) => e?.jobId === job.id && e.providerId === (job.assignedProviderId || providerId),
    ) || null
  const earningsInfo = resolveProviderJobEarnings(job, {
    earning: matchedEarning,
    provider: resolvedProvider,
  })

  const ownerLabel = (() => {
    if (!acceptedOrLater) return `${getOriginLabel(job.source)} request (details shown after acceptance)`
    if (job.source === 'client') {
      return state.corporateClients.find((c) => c.id === job.ownerId)?.companyName || 'Corporate client'
    }
    if (job.source === 'oem') {
      return state.oemCompanies.find((o) => o.id === job.ownerId)?.companyName || 'Manufacturer'
    }
    return state.customers.find((c) => c.id === job.ownerId)?.name || job.customerName || 'Customer'
  })()

  function handleDeclineConfirm() {
    actions.rejectJob(job.id, providerId, declineReason)
    setDeclineOpen(false)
    onClose()
  }

  return (
    <div className="pro-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="pro-drawer-backdrop" aria-label="Close job details" onClick={onClose} />
      <aside className="pro-drawer-panel b2b-drawer">
        <div className="pro-drawer-head">
          <div className="flex items-center gap-3 min-w-0">
            <span className="track-glyph">
              <ServiceGlyph service={svc} size={22} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id={titleId} ref={headRef} tabIndex={-1} className="outline-none text-lg tabular-nums">
                  #{job.ref}
                </h2>
                <StatusBadge status={job.status} />
                <span className="badge badge-review">{getOriginLabel(job.source)}</span>
              </div>
              <small className="block truncate">
                {svc?.name || job.serviceId} · {job.taskLabel}
              </small>
            </div>
          </div>
          <button type="button" className="close" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="pro-drawer-body">
          <div className="box saved">
            <div className="flex justify-between gap-2 text-sm">
              <span className="text-muted">Origin</span>
              <strong>{ownerLabel}</strong>
            </div>
            <div className="flex justify-between gap-2 text-sm">
              <span className="text-muted">Priority</span>
              <span className={'prio-badge prio-' + (job.priority || 'Medium').toLowerCase()}>
                {job.priority || 'Medium'}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-sm">
              <span className="text-muted">
                {earningsInfo.isUnavailable
                  ? 'Provider earnings'
                  : earningsInfo.state === 'not_applicable'
                    ? 'Provider earnings'
                    : earningsInfo.label}
              </span>
              <strong className="tabular-nums text-brand inline-flex items-center gap-1">
                <Wallet size={14} aria-hidden="true" />
                {earningsInfo.state === 'not_applicable'
                  ? '—'
                  : earningsInfo.isUnavailable
                    ? 'Pending calculation'
                    : formatInr(earningsInfo.amount)}
              </strong>
            </div>
          </div>

          <div className="box">
            <h3 className="text-sm">Schedule &amp; location</h3>
            <p className="text-sm text-ink-secondary flex items-center gap-2 tabular-nums">
              <CalendarDays size={15} className="text-brand shrink-0" aria-hidden="true" />
              <span>
                {job.scheduledDate} · {job.scheduledSlot}
              </span>
            </p>
            <p className="text-sm text-ink-secondary flex items-start gap-2">
              <MapPin size={15} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {acceptedOrLater
                  ? `${job.siteLabel} (${job.pincode})`
                  : `${areas[job.areaIndex] || 'Service area'} · PIN ${job.pincode} (full address revealed after acceptance)`}
              </span>
            </p>
          </div>

          <div className="box">
            <h3 className="text-sm">Problem description</h3>
            <p className="text-sm text-ink-secondary">
              {job.description || 'No additional description provided.'}
            </p>
          </div>

          {(product || job.warrantyStatus) && job.source === 'oem' && (
            <div className="box">
              <h3 className="text-sm inline-flex items-center gap-1.5">
                <Package size={15} className="text-brand" aria-hidden="true" />
                Product &amp; warranty
              </h3>
              {product && (
                <p className="text-sm text-ink-secondary">
                  <strong>{product.name}</strong> ({product.sku})
                  {job.serialNumber ? ` · SN: ${job.serialNumber}` : ''}
                </p>
              )}
              {job.warrantyStatus && (
                <p className="text-xs text-muted inline-flex items-start gap-1.5 mt-1">
                  <ShieldCheck size={14} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="capitalize">{job.warrantyStatus.replace(/_/g, ' ')}</strong>
                    {job.warrantyReason ? ` — ${job.warrantyReason}` : ''}
                  </span>
                </p>
              )}
            </div>
          )}

          {job.completionMeta && (
            <div className="box saved">
              <h3 className="text-sm">Completion summary</h3>
              <p className="text-xs text-ink-secondary">{job.completionMeta.workPerformed}</p>
              {job.completionMeta.notes && (
                <small className="text-xs text-muted block mt-1">Notes: {job.completionMeta.notes}</small>
              )}
            </div>
          )}

          {isAssignedToMe && job.status === 'assigned' && !declineOpen && (
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                className="btn flex-1"
                onClick={() => {
                  actions.acceptJob(job.id, providerId)
                }}
              >
                Accept Job
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => setDeclineOpen(true)}
              >
                Decline
              </button>
            </div>
          )}

          {declineOpen && (
            <div className="box info-error grid gap-2.5">
              <strong className="text-sm">Decline #{job.ref}?</strong>
              <p className="text-xs">
                The customer request stays active and returns to the queue for reassignment.
              </p>
              <label className="grid gap-1 text-xs font-bold">
                Reason
                <select
                  className="ds-select min-h-[40px]"
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                >
                  {DECLINE_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex gap-2">
                <button type="button" className="danger-btn flex-1" onClick={handleDeclineConfirm}>
                  Confirm decline
                </button>
                <button type="button" className="outline-btn" onClick={() => setDeclineOpen(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {isAssignedToMe && ['accepted', 'in_progress'].includes(job.status) && (
            <button
              type="button"
              className="btn w-full"
              onClick={() => {
                onClose()
                onStartExecution(job)
              }}
            >
              {job.status === 'accepted' ? 'Start service execution' : 'Continue active job'}
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}
