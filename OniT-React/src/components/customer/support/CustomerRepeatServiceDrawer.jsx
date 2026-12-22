import { useEffect, useId, useRef } from 'react'
import { Clock, Info, RefreshCcw, ShieldCheck, X } from 'lucide-react'
import { warrantyDays } from '../../../data/catalog'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function CustomerRepeatServiceDrawer({
  open,
  eligible = [],
  expired = [],
  onClose,
  onRequestFollowUp,
  onRaiseGeneralComplaint,
}) {
  const titleId = useId()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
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
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="psp-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="psp-drawer-backdrop"
        aria-label="Close repeat service drawer"
        onClick={onClose}
      />
      <aside className="psp-drawer-panel">
        <header className="psp-drawer-head">
          <div>
            <h2 id={titleId}>Repeat service assistance</h2>
            <p>Check completed visits within the {warrantyDays}-day review window.</p>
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
          <div className="psp-local-note" role="note">
            <Info size={14} aria-hidden="true" />
            <span>
              Repeat-service review is separate from manufacturer product warranty. Support confirms
              eligibility before approving follow-up work; free repairs or parts are not guaranteed.
            </span>
          </div>

          {/* Eligible completed bookings */}
          <section className="csup-repeat-group" aria-label="Eligible completed bookings">
            <span className="psp-detail-label">
              Inside {warrantyDays}-day review window ({eligible.length})
            </span>

            {eligible.length === 0 ? (
              <div className="psp-detail-card">
                <p className="psp-detail-desc text-muted">
                  You have no completed bookings currently inside the {warrantyDays}-day review
                  window.
                </p>
              </div>
            ) : (
              eligible.map((item) => (
                <article key={item.job.id} className="csup-repeat-card">
                  <div className="csup-repeat-head">
                    <div className="csup-booking-thumb-row">
                      <span className="csup-thumb-box" aria-hidden="true">
                        <ServiceThumbnail
                          serviceId={item.job}
                          size={44}
                          className="csup-thumb-img"
                          fallbackClassName="csup-thumb-fallback"
                        />
                      </span>
                      <div className="min-w-0">
                        <strong className="block truncate">{item.serviceName}</strong>
                        <small className="text-xs text-muted tabular-nums">
                          #{item.job.ref} · {item.taskLabel}
                        </small>
                      </div>
                    </div>
                    <span className="csup-window-pill is-active tabular-nums">
                      <ShieldCheck size={12} aria-hidden="true" />
                      {item.remainingDays}d left
                    </span>
                  </div>

                  <div className="csup-repeat-meta tabular-nums">
                    <span>Completed {item.completedDate}</span>
                  </div>

                  {item.relatedComplaints.length > 0 && (
                    <div className="csup-linked-note">
                      Existing complaint:{' '}
                      <strong>
                        {item.relatedComplaints.map((c) => `#${c.id} (${c.status})`).join(', ')}
                      </strong>
                    </div>
                  )}

                  <div className="csup-repeat-actions">
                    <button
                      type="button"
                      className="psp-btn-primary"
                      onClick={() => onRequestFollowUp(item.job)}
                    >
                      <RefreshCcw size={14} aria-hidden="true" />
                      <span>Request follow-up</span>
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>

          {/* Expired bookings */}
          {expired.length > 0 && (
            <section className="csup-repeat-group" aria-label="Outside review window">
              <span className="psp-detail-label">
                Outside {warrantyDays}-day review window ({expired.length})
              </span>

              {expired.map((item) => (
                <article key={item.job.id} className="csup-repeat-card is-expired">
                  <div className="csup-repeat-head">
                    <div className="csup-booking-thumb-row">
                      <span className="csup-thumb-box" aria-hidden="true">
                        <ServiceThumbnail
                          serviceId={item.job}
                          size={44}
                          className="csup-thumb-img"
                          fallbackClassName="csup-thumb-fallback"
                        />
                      </span>
                      <div className="min-w-0">
                        <strong className="block truncate">{item.serviceName}</strong>
                        <small className="text-xs text-muted tabular-nums">
                          #{item.job.ref} · {item.taskLabel}
                        </small>
                      </div>
                    </div>
                    <span className="csup-window-pill is-expired">
                      <Clock size={12} aria-hidden="true" />
                      Ended
                    </span>
                  </div>

                  <p className="text-xs text-muted m-0">
                    Completed {item.completedDate}. This visit is outside the standard{' '}
                    {warrantyDays}-day review window, so you can raise a general complaint for
                    manual review instead.
                  </p>

                  {item.relatedComplaints.length > 0 && (
                    <div className="csup-linked-note">
                      Existing complaint:{' '}
                      <strong>
                        {item.relatedComplaints.map((c) => `#${c.id} (${c.status})`).join(', ')}
                      </strong>
                    </div>
                  )}

                  <div className="csup-repeat-actions">
                    <button
                      type="button"
                      className="psp-btn-outline"
                      onClick={() => onRaiseGeneralComplaint(item.job)}
                    >
                      Raise a complaint
                    </button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </div>

        <footer className="psp-drawer-foot">
          <button type="button" className="psp-btn-outline" onClick={onClose}>
            Close
          </button>
        </footer>
      </aside>
    </div>
  )
}
