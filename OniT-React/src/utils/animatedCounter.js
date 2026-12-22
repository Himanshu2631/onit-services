export const COUNTER_DURATION_MS = 1800

const indianNumberFormatter = new Intl.NumberFormat('en-IN')

export function easeOutCubic(t) {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0))
  return 1 - Math.pow(1 - clamped, 3)
}

export function formatCounterValue(value, suffix = '') {
  const safe = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0
  return indianNumberFormatter.format(safe) + (suffix || '')
}

export function computeCounterValue(target, elapsedMs, durationMs = COUNTER_DURATION_MS) {
  const safeTarget = Number.isFinite(target) ? Math.max(0, Math.round(target)) : 0
  if (!Number.isFinite(durationMs) || durationMs <= 0) return safeTarget
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0
  if (elapsedMs >= durationMs) return safeTarget
  return Math.round(safeTarget * easeOutCubic(elapsedMs / durationMs))
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
