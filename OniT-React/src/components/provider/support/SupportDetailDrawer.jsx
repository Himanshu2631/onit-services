import { useEffect, useId, useRef } from 'react'
import { Check, Info, X } from 'lucide-react'
import { StatusBadge } from '../../common/DashboardUI'

export default function SupportDetailDrawer({ request, onClose }) {
  const titleId = useId()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!request) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [request, onClose])

  if (!request) return null

  const stages = [
    {
      key: 'created',
      label: 'Request created',
      sub: request.dateText || null,
      done: true,
    },
    ...(request.status === 'in_progress'
      ? [{ key: 'in_progress', label: 'Under review', sub: null, done: true }]
      : []),
    ...(request.status === 'resolved'
      ? [{ key: 'resolved', label: 'Resolved', sub: null, done: true }]
      : []),
    ...(request.status === 'closed'
      ? [{ key: 'closed', label: 'Closed', sub: null, done: true }]
      : []),
  ]

  return (
    <div className="psp-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="psp-drawer-backdrop"
        aria-label="Close support request details"
        onClick={onClose}
      />
      <aside className="psp-drawer-panel">
        <header className="psp-drawer-head">
          <div>
            <div className="psp-detail-title-row">
              <h2 id={titleId} className="tabular-nums">#{request.id}</h2>
              <span className={`psp-status-pill is-${request.statusMeta.tone}`}>
                {request.statusMeta.label}
              </span>
            </div>
            <p>{request.category}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="psp-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="psp-drawer-body">
          <section className="psp-detail-card">
            <span className="psp-detail-label">Request information</span>
            <dl className="psp-detail-dl">
              <div>
                <dt>Request ID</dt>
                <dd className="tabular-nums">#{request.id}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{request.category}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{request.statusMeta.label}</dd>
              </div>
              {request.dateText && (
                <div>
                  <dt>Submitted</dt>
                  <dd className="tabular-nums">{request.dateText}</dd>
                </div>
              )}
            </dl>
          </section>

          {request.relatedJob && (
            <section className="psp-detail-card">
              <span className="psp-detail-label">Related job</span>
              <div className="psp-job-summary is-flat">
                <div className="psp-js-top">
                  <strong className="tabular-nums">#{request.relatedJob.ref}</strong>
                  <StatusBadge status={request.relatedJob.status} />
                </div>
                <dl className="psp-js-dl">
                  <div>
                    <dt>Service</dt>
                    <dd>{request.relatedJob.serviceType}</dd>
                  </div>
                  <div>
                    <dt>Scheduled</dt>
                    <dd className="tabular-nums">{request.relatedJob.scheduledDate}</dd>
                  </div>
                </dl>
              </div>
            </section>
          )}

          <section className="psp-detail-card">
            <span className="psp-detail-label">Issue description</span>
            <p className="psp-detail-desc">{request.description}</p>
          </section>

          {request.resolution && (
            <section className="psp-detail-card">
              <span className="psp-detail-label">Resolution</span>
              <p className="psp-detail-desc">{request.resolution}</p>
            </section>
          )}

          <section className="psp-detail-card">
            <span className="psp-detail-label">Recorded status timeline</span>
            <ol className="psp-timeline">
              {stages.map((st) => (
                <li key={st.key} className="psp-tl-step is-done">
                  <span className="psp-tl-dot" aria-hidden="true">
                    <Check size={11} />
                  </span>
                  <div>
                    <strong>{st.label}</strong>
                    {st.sub && <small className="tabular-nums">{st.sub}</small>}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <div className="psp-local-note" role="note">
            <Info size={14} aria-hidden="true" />
            <span>
              Support requests in this prototype are stored locally and read-only after submission.
              No external agent replies or live chat are connected.
            </span>
          </div>
        </div>
      </aside>
    </div>
  )
}
