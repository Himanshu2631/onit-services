import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  filterNotifications,
  formatRelativeTimestamp,
  getNotificationMeta,
  groupNotifications,
} from '../src/utils/notifications.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectNotificationsForSession,
  selectRoleMetrics,
} from '../src/utils/workflow.js'

test('Notification metadata classifies categories and contextual routes strictly from real jobIds', () => {
  const accepted = getNotificationMeta({ title: 'Booking accepted', message: '#CU-205 accepted', jobId: 'job-205' })
  assert.equal(accepted.kind, 'accepted')
  assert.equal(accepted.category, 'bookings')
  assert.equal(accepted.actionLabel, 'View booking')
  assert.equal(accepted.actionTo, '/customer/track/job-205')

  const progress = getNotificationMeta({ title: 'Service in progress', message: 'Work started', jobId: 'job-206' })
  assert.equal(progress.kind, 'in_progress')
  assert.equal(progress.actionLabel, 'Track service')
  assert.equal(progress.actionTo, '/customer/track/job-206')

  const completed = getNotificationMeta({ title: 'Visit completed', message: 'Sample 30-day review window is active.', jobId: 'job-204' })
  assert.equal(completed.kind, 'completed')
  assert.equal(completed.category, 'bookings')
  assert.equal(completed.actionLabel, 'View details')

  const review = getNotificationMeta({ title: 'Review submitted', message: 'Your 5-star review is pending moderation.', jobId: 'job-204' })
  assert.equal(review.kind, 'review')
  assert.equal(review.category, 'reviews')
  assert.equal(review.actionTo, '/customer/reviews')

  const complaint = getNotificationMeta({ title: 'Support ticket open', message: 'Complaint #cmp-902 open', jobId: 'job-207' })
  assert.equal(complaint.kind, 'complaint')
  assert.equal(complaint.category, 'support')
  assert.equal(complaint.actionTo, '/customer/support')

  const cancelled = getNotificationMeta({ title: 'Booking cancelled', message: '#CU-212 cancelled', jobId: 'job-212' })
  assert.equal(cancelled.kind, 'cancelled')
  assert.equal(cancelled.actionLabel, 'View booking details')
})

test('Notification filters, relative timestamps and grouping derive strictly from actual metadata', () => {
  const now = new Date('2026-12-21T15:00:00+05:30').getTime()
  assert.equal(formatRelativeTimestamp(null, now), '')
  assert.equal(formatRelativeTimestamp(now - 20000, now), 'Just now')
  assert.equal(formatRelativeTimestamp(now - 5 * 60000, now), '5 min ago')
  assert.equal(formatRelativeTimestamp(now - 2 * 3600000, now), '2 hours ago')
  assert.equal(formatRelativeTimestamp(now - 24 * 3600000, now), 'Yesterday')

  const sample = [
    { id: 'n1', title: 'Booking accepted', message: '', read: false, createdAt: now - 3600000 },
    { id: 'n2', title: 'Support ticket open', message: '', read: true, createdAt: now - 26 * 3600000 },
    { id: 'n3', title: 'Review submitted', message: '', read: false, createdAt: now - 5 * 86400000 },
  ]
  assert.equal(filterNotifications(sample, { tab: 'unread', category: 'all' }).length, 2)
  assert.equal(filterNotifications(sample, { tab: 'all', category: 'support' }).length, 1)
  assert.equal(filterNotifications(sample, { tab: 'unread', category: 'reviews' }).length, 1)

  const grouped = groupNotifications(sample, now)
  assert.deepEqual(
    grouped.map((g) => g.label),
    ['Today', 'Yesterday', 'Earlier'],
  )
})

test('Read/unread toggle, mark all read, undo restore and ownership isolation stay synchronized', () => {
  let state = buildInitialPlatformState()
  const cust1 = { role: 'customer', userId: 'cust-101' }
  const client1 = { role: 'client', userId: 'client-201' }

  const beforeCust = selectNotificationsForSession(state, cust1)
  const beforeUnread = selectRoleMetrics(state, cust1).unreadNotifications
  const clientUnreadBefore = selectRoleMetrics(state, client1).unreadNotifications
  assert.ok(beforeUnread >= 2)

  // Attempting to mark another user's notification with cust1 role/id must be ignored
  const clientNotiId = selectNotificationsForSession(state, client1).find((n) => !n.read).id
  state = platformReducer(state, {
    type: 'UPDATE_NOTIFICATIONS',
    payload: { notificationId: clientNotiId, read: true, targetRole: 'customer', targetUserId: 'cust-101' },
  })
  assert.equal(selectRoleMetrics(state, client1).unreadNotifications, clientUnreadBefore)

  // Capture prior states & mark all read for cust-101
  const restoreMap = {}
  for (const n of beforeCust) if (!n.read) restoreMap[n.id] = false
  state = platformReducer(state, {
    type: 'UPDATE_NOTIFICATIONS',
    payload: { markAll: true, targetRole: 'customer', targetUserId: 'cust-101' },
  })
  assert.equal(selectRoleMetrics(state, cust1).unreadNotifications, 0)
  // Other role unaffected
  assert.equal(selectRoleMetrics(state, client1).unreadNotifications, clientUnreadBefore)

  // Undo restores exact prior unread count
  state = platformReducer(state, {
    type: 'UPDATE_NOTIFICATIONS',
    payload: { restoreMap, targetRole: 'customer', targetUserId: 'cust-101' },
  })
  assert.equal(selectRoleMetrics(state, cust1).unreadNotifications, beforeUnread)
})
