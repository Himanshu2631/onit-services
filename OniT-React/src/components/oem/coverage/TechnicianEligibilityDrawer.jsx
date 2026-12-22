import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Star, X } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'

export default function TechnicianEligibilityDrawer({
  open,
  areaName,
  pincode,
  technicians = [],
  onClose,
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
    <div className="ocv-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="ocv-drawer-backdrop"
        aria-label="Close eligible technicians"
        onClick={onClose}
      />
      <aside className="ocv-drawer-panel">
        <header className="ocv-drawer-head">
          <div>
            <h2 id={titleId} className="ocv-drawer-title">
              Eligible technicians
            </h2>
            <p className="ocv-drawer-sub tabular-nums">
              {areaName} · PIN {pincode} · {technicians.length} unique{' '}
              {technicians.length === 1 ? 'professional' : 'professionals'}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="ocv-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="ocv-drawer-body">
          <p className="ocv-privacy-note">
            Public-safe eligibility directory. Personal phone numbers, emails and private
            addresses are hidden. Eligibility reflects category-level skills — not live
            appointment slots or model-specific certification.
          </p>

          {technicians.length === 0 ? (
            <div className="ocv-empty-state">
              <p>No eligible technicians found for this location.</p>
            </div>
          ) : (
            <ul className="ocv-tech-list">
              {technicians.map((pro) => (
                <li key={pro.id} className="ocv-tech-card">
                  <span className="ocv-tech-avatar" aria-hidden="true">
                    {pro.initials}
                  </span>
                  <div className="ocv-tech-info">
                    <div className="ocv-tech-top">
                      <strong>{pro.name}</strong>
                      {pro.sampleRating !== null && (
                        <span className="ocv-rating tabular-nums">
                          <Star size={12} aria-hidden="true" />
                          {pro.sampleRating} sample
                        </span>
                      )}
                    </div>
                    <div className="ocv-skill-chips">
                      {(pro.matchedSkills || pro.skills || []).map((sid) => (
                        <span key={sid} className="ocv-skill-chip">
                          {getServiceById(sid)?.name || sid}
                        </span>
                      ))}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <Link to="/oem/allocation" className="ocv-btn-outline is-full">
            <span>Open Technician Allocation</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </aside>
    </div>
  )
}
