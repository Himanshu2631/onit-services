import { useEffect, useRef, useState } from 'react'
import {
  COUNTER_DURATION_MS,
  computeCounterValue,
  formatCounterValue,
  prefersReducedMotion,
} from '../../utils/animatedCounter'

export default function AnimatedCounter({
  value,
  suffix = '',
  duration = COUNTER_DURATION_MS,
  active,
  className = '',
}) {
  const safeTarget = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0
  const finalLabel = formatCounterValue(safeTarget, suffix)

  const canObserve =
    typeof window !== 'undefined' &&
    typeof window.IntersectionObserver === 'function' &&
    typeof window.requestAnimationFrame === 'function'

  const reduced = prefersReducedMotion()
  const controlled = typeof active === 'boolean'

  const [displayValue, setDisplayValue] = useState(() =>
    reduced || !canObserve ? safeTarget : 0,
  )
  const [localActive, setLocalActive] = useState(() => reduced || !canObserve)
  const nodeRef = useRef(null)
  const completedRef = useRef(reduced || !canObserve)

  // Standalone viewport trigger when no parent orchestrator passes `active`
  useEffect(() => {
    if (controlled || reduced || !canObserve || completedRef.current) return
    const el = nodeRef.current
    if (!el) return

    const observer = new window.IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLocalActive(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [controlled, reduced, canObserve])

  const shouldRun = controlled ? active : localActive

  useEffect(() => {
    if (reduced || !canObserve) {
      completedRef.current = true
      setDisplayValue(safeTarget)
      return
    }
    if (!shouldRun || completedRef.current) return

    let rafId = 0
    const startTime = performance.now()

    const tick = (now) => {
      const elapsed = now - startTime
      const next = computeCounterValue(safeTarget, elapsed, duration)
      setDisplayValue(next)
      if (elapsed >= duration) {
        completedRef.current = true
        setDisplayValue(safeTarget)
        return
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [shouldRun, safeTarget, duration, reduced, canObserve])

  const currentLabel = formatCounterValue(displayValue, suffix)

  return (
    <span ref={nodeRef} className={'hm-counter-slot ' + className}>
      {/* Screen readers announce only the exact final figure, never intermediate ticks */}
      <span className="sr-only">{finalLabel}</span>
      {/* Reserve final formatted width invisibly to guarantee zero layout shift */}
      <span className="hm-counter-sizer tabular-nums" aria-hidden="true">
        {finalLabel}
      </span>
      <span className="hm-counter-live tabular-nums" aria-hidden="true">
        {currentLabel}
      </span>
    </span>
  )
}
