import { useEffect, useId, useRef } from 'react'
import { Briefcase, MapPin, ShieldCheck, Star, X } from 'lucide-react'
import { getSampleAvatarPreset } from '../../../utils/providerProfile'
import ServiceThumbnail from '../../common/ServiceThumbnail'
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

  const avatar = getSampleAvatarPreset(preview.avatarId)
  const areas = Array.isArray(preview.serviceAreas) ? preview.serviceAreas : []

  return (
    <div
      className="ppr-drawer-layer is-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        className="ppr-drawer-backdrop"
        aria-label="Close customer profile preview"
        onClick={onClose}
      />
      <div className="ppr-modal-panel">
        <header className="ppr-drawer-head">
          <div>
            <h2 id={titleId}>Customer profile preview</h2>
            <p>How your public profile appears to customers.</p>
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

        <div className="ppr-modal-body">
          <article className="ppr-preview-card">
            <div className="ppr-prev-top">
              <span
                className="ppr-prev-avatar"
                style={{
                  background: avatar.id === 'initials' ? '#e1f4ef' : avatar.bg,
                  borderColor: avatar.id === 'initials' ? '#b7ded4' : avatar.border,
                  color: avatar.id === 'initials' ? '#0b302e' : avatar.fg,
                }}
                aria-hidden="true"
              >
                {preview.initials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="ppr-prev-name-row">
                  <strong>{preview.name}</strong>
                  <StatusBadge status={preview.availability} />
                </div>
                <p className="ppr-prev-spec">{preview.specialisation}</p>

                <div className="ppr-prev-metrics">
                  {preview.ratingValue !== null && (
                    <span className="ppr-prev-stat tabular-nums">
                      <Star size={13} fill="#F5A623" stroke="#D99316" aria-hidden="true" />
                      <strong>{preview.ratingValue}</strong>
                      <small>
                        {preview.ratingIsSample ? 'sample' : `(${preview.approvedReviewCount})`}
                      </small>
                    </span>
                  )}
                  <span className="ppr-prev-stat tabular-nums">
                    <Briefcase size={13} aria-hidden="true" />
                    <span>
                      {preview.totalCompleted} completed{' '}
                      {preview.totalCompleted === 1 ? 'job' : 'jobs'}
                    </span>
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
              <span className="ppr-prev-label">Registered skills</span>
              {preview.skills.length === 0 ? (
                <p className="is-muted">No skills configured yet.</p>
              ) : (
                <ul className="ppr-skill-chips">
                  {preview.skills.map((skill) => (
                    <li key={skill.id} className="ppr-skill-chip">
                      <span className="ppr-skill-thumb" aria-hidden="true">
                        <ServiceThumbnail
                          serviceId={skill.id}
                          size={22}
                          className="ppr-skill-img"
                          fallbackClassName="ppr-skill-fallback"
                        />
                      </span>
                      <span>{skill.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {areas.length > 0 && (
              <div className="ppr-prev-section">
                <span className="ppr-prev-label">Service areas</span>
                <ul className="ppr-area-chips">
                  {areas.map((area) => (
                    <li key={area.pincode} className="ppr-area-chip">
                      <MapPin size={12} aria-hidden="true" />
                      <span>{area.areaName}</span>
                      <small className="tabular-nums">· {area.pincode}</small>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>

          <div className="ppr-prev-notice" role="note">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>
              <strong>Preview only.</strong> Private phone numbers, email addresses, identity
              documents, and internal payment information are never shown to customers.
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
