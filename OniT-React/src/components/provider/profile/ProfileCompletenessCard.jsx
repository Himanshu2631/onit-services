import { useState } from 'react'
import { ArrowRight, CheckCircle2, ChevronDown, Circle } from 'lucide-react'

const RING_RADIUS = 28
const RING_CIRC = 2 * Math.PI * RING_RADIUS

export default function ProfileCompletenessCard({
  completeness,
  onEditAction,
  onNavigate,
}) {
  const [showCompleted, setShowCompleted] = useState(false)
  const pct = completeness?.pct ?? 0
  const dashOffset = RING_CIRC * (1 - pct / 100)
  const items = completeness?.items || []
  const incompleteItems = items.filter((item) => !item.done)
  const completedItems = items.filter((item) => item.done)
  const isComplete = pct >= 100 && incompleteItems.length === 0

  return (
    <section
      className={'ppr-complete-card' + (isComplete ? ' is-full' : '')}
      aria-labelledby="ppr-complete-heading"
    >
      <div className="ppr-complete-top">
        <div
          className="ppr-ring-wrap"
          role="progressbar"
          aria-label="Profile completeness"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <svg width="68" height="68" viewBox="0 0 68 68" aria-hidden="true">
            <circle
              cx="34"
              cy="34"
              r={RING_RADIUS}
              fill="none"
              stroke="#D2EAE3"
              strokeWidth="6"
            />
            <circle
              className="ppr-ring-fill"
              cx="34"
              cy="34"
              r={RING_RADIUS}
              fill="none"
              stroke="#00766C"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={RING_CIRC}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 34 34)"
            />
          </svg>
          <span className="ppr-ring-num tabular-nums">{pct}%</span>
        </div>

        <div className="min-w-0">
          <h2 id="ppr-complete-heading">Profile completeness</h2>
          <p className="tabular-nums">
            {completeness.completedCount} of {completeness.total} profile items completed
          </p>
        </div>
      </div>

      {isComplete ? (
        <div className="ppr-complete-success" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>Your profile is complete and ready for customers.</span>
        </div>
      ) : (
        <ul className="ppr-check-list">
          {incompleteItems.map((item) => (
            <li key={item.key} className="ppr-check-item is-todo">
              <div className="ppr-check-main">
                <Circle size={15} className="ppr-check-todo" aria-hidden="true" />
                <span>{item.label}</span>
              </div>

              {item.to ? (
                <button
                  type="button"
                  className="ppr-inline-link"
                  onClick={() => onNavigate(item.to)}
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              ) : (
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
      )}

      {completedItems.length > 0 && (
        <div className="ppr-done-accordion">
          <button
            type="button"
            className="ppr-done-toggle"
            aria-expanded={showCompleted}
            onClick={() => setShowCompleted((v) => !v)}
          >
            <span>View completed items ({completedItems.length})</span>
            <ChevronDown
              size={15}
              className={'ppr-chev' + (showCompleted ? ' is-rot' : '')}
              aria-hidden="true"
            />
          </button>

          {showCompleted && (
            <ul className="ppr-check-list is-collapsed-list">
              {completedItems.map((item) => (
                <li key={item.key} className="ppr-check-item is-done">
                  <div className="ppr-check-main">
                    <CheckCircle2 size={15} className="ppr-check-ok" aria-hidden="true" />
                    <span>{item.label}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
