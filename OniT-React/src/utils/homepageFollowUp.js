/**
 * Returns privacy-safe follow-up banner state for the homepage.
 * Unauthenticated visitors and non-customer roles never see personal booking
 * references, past service records, addresses, or customer-specific windows.
 */
export function getHomepageFollowUpSummary({
  session,
  customerJobs = [],
  warrantyDays = 30,
  now = Date.now(),
}) {
  const isCustomer = session?.role === 'customer' && Boolean(session?.userId)
  if (!isCustomer) {
    return {
      mode: 'guest',
      latestCompleted: null,
      remainingDays: null,
      expired: false,
    }
  }

  const completedJobs = (Array.isArray(customerJobs) ? customerJobs : [])
    .filter(
      (job) =>
        job &&
        job.ownerId === session.userId &&
        job.status === 'completed' &&
        job.status !== 'cancelled' &&
        !job.cancel,
    )
    .sort((a, b) => {
      const at = a.completedAt ?? a.updatedAt ?? a.createdAt ?? 0
      const bt = b.completedAt ?? b.updatedAt ?? b.createdAt ?? 0
      return bt - at
    })

  const latestCompleted = completedJobs[0] || null
  if (!latestCompleted) {
    return {
      mode: 'customer-empty',
      latestCompleted: null,
      remainingDays: null,
      expired: false,
    }
  }

  const finishedAt =
    latestCompleted.completedAt ?? latestCompleted.updatedAt ?? latestCompleted.createdAt ?? now
  const elapsedDays = Math.max(0, Math.floor((now - finishedAt) / 86400000))
  const remainingDays = Math.max(0, warrantyDays - elapsedDays)

  return {
    mode: 'customer',
    latestCompleted,
    remainingDays,
    expired: remainingDays <= 0,
  }
}

export function getInitials(name = '') {
  const parts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return 'ON'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
