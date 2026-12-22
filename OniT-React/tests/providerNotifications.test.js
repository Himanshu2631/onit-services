import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeProviderNotifCounts,
  enrichProviderNotifications,
  filterAndGroupProviderNotifications,
  formatNotifRelativeTime,
  getNotifDateGroup,
  getProviderNotificationMeta,
} from '../src/utils/providerNotifications.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Notification classification covers all partner categories and neutral fallback', () => {
  assert.equal(getProviderNotificationMeta({ title: 'New job request', message: 'AC cleaning' }).kind, 'new_job')
  assert.equal(getProviderNotificationMeta({ title: 'Upcoming accepted job', message: 'Scheduled' }).kind, 'upcoming')
  assert.equal(getProviderNotificationMeta({ title: 'Payout pending (sample)', message: '₹431 awaiting' }).kind, 'payment_pending')
  assert.equal(getProviderNotificationMeta({ title: 'Payout settled', message: '₹500 paid' }).kind, 'payment_received')
  assert.equal(getProviderNotificationMeta({ title: 'Job cancelled', message: 'Customer cancelled' }).kind, 'cancelled')
  assert.equal(getProviderNotificationMeta({ title: 'New review received', message: '5 stars' }).kind, 'review')
  assert.equal(getProviderNotificationMeta({ title: 'KYC document updated', message: 'Sample ID' }).kind, 'kyc')
  assert.equal(getProviderNotificationMeta({ title: 'Support request logged', message: '#sup-1402' }).kind, 'support')
  assert.equal(getProviderNotificationMeta({ title: 'Notice', message: 'General update' }).kind, 'default')
})

test('Date grouping handles Today, Yesterday, Earlier this week, Older and Undated honestly', () => {
  const now = new Date('2026-12-22T15:00:00').getTime()
  assert.equal(getNotifDateGroup(now - 10 * 60000, now), 'Today')
  assert.equal(formatNotifRelativeTime(now - 5 * 60000, now), '5 minutes ago')
  assert.equal(getNotifDateGroup(now - 24 * 3600000, now), 'Yesterday')
  assert.equal(formatNotifRelativeTime(now - 24 * 3600000, now), 'Yesterday')
  assert.equal(getNotifDateGroup(now - 4 * 86400000, now), 'Earlier this week')
  assert.equal(getNotifDateGroup(now - 12 * 86400000, now), 'Older')
  assert.equal(getNotifDateGroup(null, now), 'Undated')
  assert.equal(formatNotifRelativeTime(null, now), '')
})

test('Seeded provider notifications reconcile counts, omit empty tabs and isolate accounts', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id
  const p2 = state.serviceProviders[1].id

  const enriched1 = enrichProviderNotifications({
    notifications: state.notifications,
    jobs: state.jobs,
    providerId: p1,
  })
  const counts1 = computeProviderNotifCounts(enriched1)
  assert.equal(counts1.all, 3)
  assert.equal(counts1.unread, 3)
  assert.equal(counts1.byCategory.jobs, 2)
  assert.equal(counts1.byCategory.payments, 1)
  // Empty categories omitted
  assert.deepEqual(
    counts1.categoryTabs.map((t) => t.key),
    ['jobs', 'payments'],
  )

  const enriched2 = enrichProviderNotifications({
    notifications: state.notifications,
    jobs: state.jobs,
    providerId: p2,
  })
  assert.equal(enriched2.length, 0)

  // Reversible read/unread via existing reducer
  const firstId = enriched1[0].id
  let next = platformReducer(state, {
    type: 'UPDATE_NOTIFICATIONS',
    payload: { notificationId: firstId, read: true, targetRole: 'provider', targetUserId: p1 },
  })
  assert.equal(next.notifications.find((n) => n.id === firstId).read, true)
  next = platformReducer(next, {
    type: 'UPDATE_NOTIFICATIONS',
    payload: { notificationId: firstId, read: false, targetRole: 'provider', targetUserId: p1 },
  })
  assert.equal(next.notifications.find((n) => n.id === firstId).read, false)

  // Sorting newest vs oldest
  const asc = filterAndGroupProviderNotifications(enriched1, { tab: 'all', sortOrder: 'oldest' })
  assert.ok(asc.length >= 1)
})
