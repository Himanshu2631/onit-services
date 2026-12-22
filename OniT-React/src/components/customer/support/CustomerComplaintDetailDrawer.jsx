import { useEffect, useId, useRef } from 'react'
import { Check, Info, X } from 'lucide-react'
import { StatusBadge } from '../../common/DashboardUI'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function CustomerComplaintDetailDrawer({ complaint, onClose }) {
  const titleId = useId()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!complaint) return undefined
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
  }, [complaint, onClose])

  if (!complaint) return null

  // Timeline reflects only genuinely recorded state & timestamps
  const stages = [
    {
      key: 'created',
      label: 'Complaint logged',
      sub: complaint.dateTimeText || complaint.dateText || null,
    },
    ...(complaint.status === 'investigating'
      ? [
          {
            key: 'investigating',
            label: 'Investigating',
            sub: complaint.updatedDateTimeText || null,
          },
        ]
      : []),
    ...(complaint.status === 'resolved' || complaint.status === 'closed'
      ? [
          {
            key: complaint.status,
            label: complaint.status === 'resolved' ? 'Resolved' : 'Closed',
            sub: complaint.updatedDateTimeText || null,
          },
        ]
      : []),
  ]

  return (
    <div className="psp-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="psp-drawer-backdrop"
        aria-label="Close complaint details"
        onClick={onClose}
      />
      <aside className="psp-drawer-panel">
        <header className="psp-drawer-head">
          <div>
            <div className="psp-detail-title-row">
              <h2 id={titleId} className="tabular-nums">
                #{complaint.id}
              </h2>
              <span className={`psp-status-pill is-${complaint.statusMeta.tone}`}>
                {complaint.statusMeta.label}
              </span>
            </div>
            <p>{complaint.category}</p>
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
            <span className="psp-detail-label">Complaint information</span>
            <dl className="psp-detail-dl">
              <div>
                <dt>Complaint ID</dt>
                <dd className="tabular-nums">#{complaint.id}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{complaint.category}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{complaint.statusMeta.label}</dd>
              </div>
              {complaint.dateText && (
                <div>
                  <dt>Submitted</dt>
                  <dd className="tabular-nums">{complaint.dateText}</dd>
                </div>
              )}
            </dl>
          </section>

          {complaint.relatedJob && (
            <section className="psp-detail-card">
              <span className="psp-detail-label">Related booking</span>
              <div className="psp-job-summary is-flat">
                <div className="csup-booking-thumb-row">
                  <span className="csup-thumb-box" aria-hidden="true">
                    <ServiceThumbnail
                      serviceId={complaint.relatedJob.serviceId}
                      size={44}
                      className="csup-thumb-img"
                      fallbackClassName="csup-thumb-fallback"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="psp-js-top">
                      <strong className="truncate">{complaint.relatedJob.serviceName}</strong>
                      <StatusBadge status={complaint.relatedJob.status} />
                    </div>
                    <small className="text-xs text-muted tabular-nums block mt-0.5">
                      #{complaint.relatedJob.ref} · {complaint.relatedJob.taskLabel} ·{' '}
                      {complaint.relatedJob.scheduledDate}
                    </small>
                  </div>
                </div>
              </div>
            </section>
          )}

          <section className="psp-detail-card">
            <span className="psp-detail-label">Issue description</span>
            <p className="psp-detail-desc">{complaint.description}</p>
          </section>

          {complaint.resolution && (
            <section className="psp-detail-card">
              <span className="psp-detail-label">Resolution</span>
              <p className="psp-detail-desc">{complaint.resolution}</p>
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
              Stored locally in this browser prototype. No live support messages or automated
              responses are connected.
            </span>
          </div>
        </div>
      </aside>
    </div>
  )
}
