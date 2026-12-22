import { useEffect, useRef, useState } from 'react'
import { Check, Info, MoreVertical, Star, Trash2, Eye } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function SelectedSkillCard({
  skill,
  onMakePrimary,
  onViewDetails,
  onPromptRemove,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [tipOpen, setTipOpen] = useState(false)
  const menuRef = useRef(null)
  const tipRef = useRef(null)

  useEffect(() => {
    if (!menuOpen && !tipOpen) return undefined
    const onDown = (e) => {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
      if (tipOpen && tipRef.current && !tipRef.current.contains(e.target)) setTipOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        setTipOpen(false)
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen, tipOpen])

  return (
    <article className={'psk-sel-card' + (skill.isPrimary ? ' is-primary' : '')}>
      <div className="psk-sel-top">
        <span className="psk-thumb-box is-lg" aria-hidden="true">
          <ServiceThumbnail
            serviceId={skill.id}
            size={64}
            className="psk-thumb-img"
            fallbackClassName="psk-thumb-fallback"
          />
        </span>

        <div className="psk-sel-top-right">
          {skill.isPrimary ? (
            <div className="psk-primary-row" ref={tipRef}>
              <span className="psk-primary-badge">
                <Star size={12} fill="currentColor" aria-hidden="true" />
                <span>Primary skill</span>
              </span>
              <button
                type="button"
                className="psk-info-btn"
                aria-label="What is a primary skill?"
                aria-expanded={tipOpen}
                onClick={() => setTipOpen((v) => !v)}
              >
                <Info size={14} aria-hidden="true" />
              </button>
              {tipOpen && (
                <div className="psk-info-pop" role="note">
                  <strong>What is a primary skill?</strong>
                  Your primary skill is the main service you specialise in.
                </div>
              )}
            </div>
          ) : (
            <span className="psk-selected-pill">
              <Check size={12} strokeWidth={2.6} aria-hidden="true" />
              <span>Selected</span>
            </span>
          )}

          <div className="psk-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="psk-menu-btn"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={`Manage ${skill.name}`}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <MoreVertical size={17} aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="psk-menu-pop" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onViewDetails(skill)
                  }}
                >
                  <Eye size={14} aria-hidden="true" />
                  <span>View skill details</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="is-danger"
                  onClick={() => {
                    setMenuOpen(false)
                    onPromptRemove(skill)
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Remove skill</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="psk-sel-body">
        <h3>{skill.name}</h3>
        <p>{skill.description}</p>
      </div>

      <div className="psk-sel-foot">
        {!skill.isPrimary && (
          <button
            type="button"
            className="psk-btn-outline"
            onClick={() => onMakePrimary(skill)}
          >
            <Star size={14} aria-hidden="true" />
            <span>Make primary</span>
          </button>
        )}

        <button
          type="button"
          className="psk-link-btn"
          onClick={() => onViewDetails(skill)}
        >
          View services
        </button>
      </div>
    </article>
  )
}
