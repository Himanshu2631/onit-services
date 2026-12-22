import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import {
  OVERVIEW_PROGRESS_STEPS,
  getProgressPercent,
  getProgressStepIndex,
} from '../../../utils/customerOverview'

export default function ServiceProgressTracker({ status, theme = 'light' }) {
  const reachedIdx = getProgressStepIndex(status)
  const isCompleted = status === 'completed'
  const targetPct = getProgressPercent(status)

  // Animate the progress rail once on initial mount only (never replays on re-renders)
  const hasMountedRef = useRef(false)
  const [renderedPct, setRenderedPct] = useState(0)

  useEffect(() => {
    if (hasMountedRef.current) {
      setRenderedPct(targetPct)
      return undefined
    }
    hasMountedRef.current = true
    const raf = window.requestAnimationFrame(() => {
      setRenderedPct(targetPct)
    })
    return () => window.cancelAnimationFrame(raf)
  }, [targetPct])

  return (
    <div
      className={'customer-service-progress' + (theme === 'dark' ? ' is-dark' : '')}
      style={{ '--co-prog-pct': renderedPct }}
    >
      <div className="co-prog-inner">
        <div className="co-prog-rail" aria-hidden="true">
          <span className="co-prog-rail-fill" />
        </div>

        <ol className="co-prog-list" aria-label="Service progress">
          {OVERVIEW_PROGRESS_STEPS.map((step, idx) => {
            const done = idx < reachedIdx || (isCompleted && idx === reachedIdx)
            const current = idx === reachedIdx && !isCompleted
            const label = idx === 0 && status === 'under_review' ? 'Under review' : step.label

            return (
              <li
                key={step.key}
                className={
                  'co-prog-step' + (done ? ' is-done' : current ? ' is-current' : '')
                }
                aria-current={current ? 'step' : undefined}
              >
                <span className="co-prog-dot" aria-hidden="true">
                  {done ? (
                    <Check size={13} strokeWidth={3} />
                  ) : current ? (
                    <span className="co-prog-dot-core" />
                  ) : null}
                </span>
                <span className="co-prog-label">{label}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
