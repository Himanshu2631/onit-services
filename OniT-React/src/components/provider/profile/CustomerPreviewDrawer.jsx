import { useEffect, useId, useRef } from 'react'
import { Briefcase, ShieldCheck, Star, X } from 'lucide-react'
import { StatusBadge } from '../../common/DashboardUI'

export default function CustomerPreviewDrawer({ open, preview, onClose }) {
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

  if (!open || !preview) return null

  return (
    <div className="ppr-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="ppr-drawer-backdrop"
        aria-label="Close customer profile preview"
        onClick={onClose}
      />
      <aside className="ppr-drawer-panel">
        <header className="ppr-drawer-head">
          <div>
            <h2 id={titleId}>Your customer-facing profile</h2>
            <p>Preview how your professional details appear to customers.</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="ppr-drawer-close"
            aria-label="Close preview"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="ppr-drawer-body">
          {/* Reuse OniT's customer-facing professional card visual pattern */}
          <article className="pro-profile-card ppr-preview-card">
            <div className="flex items-start gap-3 min-w-0">
              <span className="pro-avatar ppr-prev-avatar" aria-hidden="true">
                {preview.initials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-ink text-base">{preview.name}</strong>
                  <StatusBadge status={preview.availability} />
                </div>
                <p className="ppr-prev-spec">{preview.specialisation}</p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-muted">
                  {preview.ratingValue !== null && (
                    <span className="inline-flex items-center gap-1 font-bold text-ink tabular-nums">
                      <Star size={12} fill="#f5b233" stroke="#d99316" aria-hidden="true" />
                      {preview.ratingValue}
                      {preview.ratingIsSample ? ' sample' : ` (${preview.approvedReviewCount})`}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Briefcase size={12} aria-hidden="true" />
                    {preview.totalCompleted} completed {preview.totalCompleted === 1 ? 'visit' : 'visits'}
                  </span>
                </div>

                {preview.verifiedBadge && (
                  <span className="ppr-prev-verified">
                    <ShieldCheck size={13} aria-hidden="true" />
                    <span>{preview.verifiedBadge}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="ppr-prev-section">
              <span className="ppr-prev-label">About</span>
              <p className={preview.bio ? '' : 'is-muted'}>
                {preview.bio || 'No professional bio added yet.'}
              </p>
            </div>

            <div className="ppr-prev-section">
              <span className="ppr-prev-label">Skills</span>
              {preview.skills.length === 0 ? (
                <p className="is-muted">No skills configured yet.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {preview.skills.map((skill) => (
                    <span key={skill.id} className="pro-skill-pill">
                      {skill.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </article>

          <div className="ppr-prev-notice" role="note">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>
              <strong>Preview only.</strong> Personal phone numbers, email addresses, exact
              locations, documents, and payout details are never displayed to customers. Changes
              stay local to this prototype and are not published externally.
            </span>
          </div>
        </div>
      </aside>
    </div>
  )
}
