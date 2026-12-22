import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CircleCheck,
  Info,
  ShieldQuestion,
  Timer,
  TriangleAlert,
  UserRoundSearch,
} from 'lucide-react'

const ROW_ICONS = {
  overdue: TriangleAlert,
  at_risk: Timer,
  unassigned: UserRoundSearch,
  pending_warranty: ShieldQuestion,
}

export default function OEMAttentionPanel({ rows = [] }) {
  const [infoOpen, setInfoOpen] = useState(false)
  const popRef = useRef(null)

  useEffect(() => {
    if (!infoOpen) return undefined
    const onDown = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) setInfoOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setInfoOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [infoOpen])

  return (
    <section className="oo-card oo-attention-panel" aria-labelledby="oo-att-heading">
      <div className="oo-att-head">
        <h2 id="oo-att-heading">Needs your attention</h2>
        <div className="oo-info-wrap" ref={popRef}>
          <button
            type="button"
            className="oo-info-btn"
            aria-label="About demonstration SLA targets"
            aria-expanded={infoOpen}
            onClick={() => setInfoOpen((v) => !v)}
          >
            <Info size={15} aria-hidden="true" />
          </button>
          {infoOpen && (
            <div className="oo-info-pop" role="note">
              Turnaround targets are demonstration SLA targets (Urgent 12h, High 24h, Medium 48h,
              Low 72h) and not official commitments. Individual tickets may appear in more than one
              attention category.
            </div>
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="oo-att-empty" role="status">
          <span className="oo-att-empty-icon" aria-hidden="true">
            <CircleCheck size={20} />
          </span>
          <div>
            <strong>Everything is on track</strong>
            <p>No overdue, unassigned, or pending warranty actions right now.</p>
          </div>
        </div>
      ) : (
        <ul className="oo-att-list">
          {rows.map((row) => {
            const Icon = ROW_ICONS[row.key] || TriangleAlert
            return (
              <li key={row.key}>
                <Link to={row.to} className="oo-att-row">
                  <span className={`oo-att-icon is-${row.tone}`} aria-hidden="true">
                    <Icon size={17} strokeWidth={2} />
                  </span>
                  <div className="oo-att-text">
                    <strong>{row.label}</strong>
                    <span className="oo-att-cta">
                      <span>{row.cta}</span>
                      <ArrowRight size={13} className="oo-cta-arrow" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
