export function wrap(index, count) {
  return count > 0 ? ((index % count) + count) % count : 0
}

export function position(index, active, count) {
  const delta = wrap(index - active, count)
  if (!delta) return 0
  if (count < 3) return 2
  if (delta === count - 1) return -1
  return delta === 1 ? 1 : 2
}

export function canRotate({ count, enabled, visible, hovered, touching, paused }) {
  return count > 1 && enabled && visible && !hovered && !touching && !paused
}

export function swipe(dx, dy) {
  return Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.25 ? -Math.sign(dx) : 0
}
