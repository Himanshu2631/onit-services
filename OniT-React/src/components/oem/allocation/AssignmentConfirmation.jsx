import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

export default function AssignmentConfirmation({
  pending,
  onCancel,
  onConfirm,
}) {
  const titleId = useId()
  const cancelRef = useRef(null)

  useEffect(() => {
    if (!pending) return undefined
    window.setTimeout(() => cancelRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [pending, onCancel])

  if (!pending) return null

  const { item, candidate } = pending
  const projected = candidate.openJobs + 1

  return (
    <div className="oal-modal-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="oal-drawer-backdrop"
        aria-label="Cancel assignment"
        onClick={onCancel}
      />
      <div className="oal-modal-panel">
        <header className="oal-modal-head">
          <h2 id={titleId}>Confirm technician assignment</h2>
          <button
            type="button"
            className="oal-close-btn"
            aria-label="Close"
            onClick={onCancel}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="oal-modal-body">
          <p className="oal-modal-prompt">
            Assign <strong>{candidate.provider.name}</strong> to ticket{' '}
            <strong className="tabular-nums">#{item.job.ref}</strong>?
          </p>

          <dl className="oal-modal-dl">
            <div>
              <dt>Product &amp; model</dt>
              <dd>{item.productSku || item.categoryName}</dd>
            </div>
            <div>
              <dt>Service type</dt>
              <dd>{item.job.serviceType || 'Repair'}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd className="tabular-nums">
                {item.job.siteLabel} ({item.job.pincode})
              </dd>
            </div>
            <div>
              <dt>Current workload</dt>
              <dd className="tabular-nums">
                {candidate.openJobs} of {candidate.maxOpenJobs} active jobs
              </dd>
            </div>
            <div className="is-emph">
              <dt>After assignment</dt>
              <dd className="tabular-nums">
                {projected} of {candidate.maxOpenJobs} active jobs
              </dd>
            </div>
          </dl>

          <p className="oal-modal-note">
            The ticket status will move to <strong>Assigned</strong>. The technician must accept
            the job before starting service.
          </p>
        </div>

        <footer className="oal-modal-foot">
          <button ref={cancelRef} type="button" className="oal-btn-outline" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="oal-btn-primary" onClick={onConfirm}>
            Confirm assignment
          </button>
        </footer>
      </div>
    </div>
  )
}
