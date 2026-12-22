import { ArrowRight, CheckCircle2, Circle } from 'lucide-react'

const RING_RADIUS = 30
const RING_CIRC = 2 * Math.PI * RING_RADIUS

export default function ProfileCompletenessCard({
  completeness,
  onEditAction,
  onNavigate,
}) {
  const pct = completeness?.pct ?? 0
  const dashOffset = RING_CIRC * (1 - pct / 100)

  return (
    <section className="ppr-complete-card" aria-labelledby="ppr-complete-heading">
      <div className="ppr-complete-top">
        <div className="ppr-ring-wrap" aria-hidden="true">
          <svg width="72" height="72" viewBox="0 0 72 72">
            <circle
              cx="36"
              cy="36"
              r={RING_RADIUS}
              fill="none"
              stroke="#D2EAE3"
              strokeWidth="6"
            />
            <circle
              cx="36"
              cy="36"
              r={RING_RADIUS}
              fill="none"
              stroke="#00766C"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={RING_CIRC}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 36 36)"
            />
          </svg>
          <span className="ppr-ring-num tabular-nums">{pct}%</span>
        </div>

        <div className="min-w-0">
          <h2 id="ppr-complete-heading">Profile completeness</h2>
          <p className="tabular-nums">
            {completeness.completedCount} of {completeness.total} profile items added
          </p>
        </div>
      </div>

      <ul className="ppr-check-list">
        {completeness.items.map((item) => (
          <li key={item.key} className={'ppr-check-item' + (item.done ? ' is-done' : '')}>
            <div className="ppr-check-main">
              {item.done ? (
                <CheckCircle2 size={16} className="ppr-check-ok" aria-hidden="true" />
              ) : (
                <Circle size={16} className="ppr-check-todo" aria-hidden="true" />
              )}
              <span>{item.label}</span>
            </div>

            {!item.done && item.to && (
              <button
                type="button"
                className="ppr-inline-link"
                onClick={() => onNavigate(item.to)}
              >
                <span>{item.actionLabel}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            )}

            {!item.done && !item.to && (
              <button
                type="button"
                className="ppr-inline-link"
                onClick={() => onEditAction(item.actionType === 'edit_bio')}
              >
                <span>{item.actionLabel}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>

      <p className="ppr-complete-note">
        Submitting sample documents does not complete verification or guarantee job assignments.
      </p>
    </section>
  )
}
