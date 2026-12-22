import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, BellOff, CheckCheck, CheckCircle2 } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  computeProviderNotifCounts,
  enrichProviderNotifications,
  filterAndGroupProviderNotifications,
} from '../../../utils/providerNotifications'
import NotificationFeedRow from './NotificationFeedRow'
import './providerNotifications.css'

export default function ProviderNotificationsPage({
  provider,
  jobs = [],
  onOpenJobDetail = null,
}) {
  const { state, session, actions } = usePlatform()
  const navigate = useNavigate()
  const toastTimerRef = useRef(null)

  const [tab, setTab] = useState('all')
  const [sortOrder, setSortOrder] = useState('newest')
  const [toast, setToast] = useState('')

  const providerId = provider?.id || session?.userId

  useEffect(() => {
    setTab('all')
    setSortOrder('newest')
  }, [providerId])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const enrichedAll = useMemo(
    () =>
      enrichProviderNotifications({
        notifications: state.notifications,
        jobs,
        providerId,
      }),
    [state.notifications, jobs, providerId],
  )

  const counts = useMemo(() => computeProviderNotifCounts(enrichedAll), [enrichedAll])

  // If the selected category tab disappears after switching technicians, reset cleanly
  useEffect(() => {
    if (
      tab !== 'all' &&
      tab !== 'unread' &&
      !counts.categoryTabs.some((t) => t.key === tab)
    ) {
      setTab('all')
    }
  }, [tab, counts.categoryTabs])

  const grouped = useMemo(
    () => filterAndGroupProviderNotifications(enrichedAll, { tab, sortOrder }),
    [enrichedAll, tab, sortOrder],
  )

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleMarkAllRead() {
    if (counts.unread === 0) return
    actions.markAllNotificationsRead('provider', providerId)
    showToast('All notifications marked as read.')
  }

  function handleToggleRead(notification) {
    const nextRead = !notification.read
    actions.markNotificationRead(notification.id, nextRead, 'provider', providerId)
  }

  function handleOpenNotification(notification) {
    if (!notification.read) {
      actions.markNotificationRead(notification.id, true, 'provider', providerId)
    }
    if (notification.meta?.actionType === 'job_drawer' && notification.relatedJob && onOpenJobDetail) {
      onOpenJobDetail(notification.relatedJob.id)
      return
    }
    navigate(notification.meta?.actionTo || '/provider')
  }

  return (
    <div className="prov-notif-page">
      {/* 1. Clean Page Header */}
      <header className="pnf-header">
        <div>
          <div className="pnf-title-group">
            <h1>Notifications</h1>
            <span
              className={'pnf-count-badge tabular-nums' + (counts.unread === 0 ? ' is-zero' : '')}
              aria-live="polite"
            >
              {counts.unread} unread
            </span>
          </div>
          <p className="pnf-subtitle">
            Stay updated on your jobs, earnings and account activity.
          </p>
        </div>

        <button
          type="button"
          className="pnf-mark-all"
          disabled={counts.unread === 0}
          title={
            provider?.name
              ? `Mark all notifications for ${provider.name} as read`
              : 'Mark all notifications as read'
          }
          onClick={handleMarkAllRead}
        >
          <CheckCheck size={16} aria-hidden="true" />
          <span>Mark all as read</span>
        </button>
      </header>

      {toast && (
        <div className="pnf-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Horizontal Filter Bar */}
      {counts.all > 0 && (
        <div className="pnf-toolbar">
          <div className="pnf-tabs" role="tablist" aria-label="Filter notifications">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'all'}
              className={'pnf-tab' + (tab === 'all' ? ' is-active' : '')}
              onClick={() => setTab('all')}
            >
              All <span className="tabular-nums">({counts.all})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'unread'}
              className={'pnf-tab' + (tab === 'unread' ? ' is-active' : '')}
              onClick={() => setTab('unread')}
            >
              Unread <span className="tabular-nums">({counts.unread})</span>
            </button>

            {counts.categoryTabs.map((ct) => (
              <button
                key={ct.key}
                type="button"
                role="tab"
                aria-selected={tab === ct.key}
                className={'pnf-tab' + (tab === ct.key ? ' is-active' : '')}
                onClick={() => setTab(ct.key)}
              >
                {ct.label} <span className="tabular-nums">({ct.count})</span>
              </button>
            ))}
          </div>

          {counts.canSortChronologically && (
            <label className="pnf-sort-wrap">
              <span className="sr-only">Sort notifications</span>
              <select
                className="pnf-sort-select"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
          )}
        </div>
      )}

      {/* 3. Unified White Notification Container */}
      <section className="pnf-feed" aria-label="Notification feed">
        {counts.all === 0 ? (
          <div className="pnf-empty">
            <span className="pnf-empty-icon" aria-hidden="true">
              <Bell size={24} strokeWidth={1.8} />
            </span>
            <h2>No notifications yet</h2>
            <p>New job, payment and account updates will appear here.</p>
          </div>
        ) : grouped.length === 0 ? (
          <div className="pnf-empty">
            <span className="pnf-empty-icon" aria-hidden="true">
              <BellOff size={24} strokeWidth={1.8} />
            </span>
            <h2>{tab === 'unread' ? "You're all caught up!" : 'No matching notifications'}</h2>
            <p>
              {tab === 'unread'
                ? 'You have no unread notifications.'
                : 'No notifications match the selected category filter.'}
            </p>
            <button
              type="button"
              className="pnf-btn-secondary"
              onClick={() => setTab('all')}
            >
              View all notifications
            </button>
          </div>
        ) : (
          grouped.map(({ label, items }) => (
            <div key={label} className="pnf-group">
              <div className="pnf-group-head">{label}</div>
              <ul className="pnf-list">
                {items.map((n) => (
                  <NotificationFeedRow
                    key={n.id}
                    notification={n}
                    onOpen={handleOpenNotification}
                    onToggleRead={handleToggleRead}
                  />
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  )
}
