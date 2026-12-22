import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BellOff,
  CalendarCheck,
  CheckCheck,
  CheckCircle2,
  Headset,
  Mail,
  MailOpen,
  RotateCcw,
  Star,
  Wrench,
  XCircle,
} from 'lucide-react'
import { usePlatform } from '../../context/AppContext'
import {
  filterNotifications,
  formatRelativeTimestamp,
  getNotificationMeta,
  groupNotifications,
  NOTIFICATION_CATEGORIES,
} from '../../utils/notifications'

const KIND_ICON = {
  accepted: CalendarCheck,
  in_progress: Wrench,
  completed: CheckCircle2,
  review: Star,
  complaint: Headset,
  cancelled: XCircle,
  booking_default: CalendarCheck,
}

export default function CustomerNotificationsView() {
  const { session, selectors, actions } = usePlatform()
  const [tab, setTab] = useState('all')
  const [category, setCategory] = useState('all')
  const [undoState, setUndoState] = useState(null) // { label, restoreMap }
  const undoTimerRef = useRef(null)

  const allItems = selectors.notificationsForSession(session)
  const unreadCount = allItems.filter((n) => !n.read).length

  const filtered = useMemo(
    () => filterNotifications(allItems, { tab, category }),
    [allItems, tab, category],
  )
  const grouped = useMemo(() => groupNotifications(filtered), [filtered])

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
    }
  }, [])

  function showUndo(label, restoreMap) {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
    setUndoState({ label, restoreMap })
    undoTimerRef.current = window.setTimeout(() => setUndoState(null), 6000)
  }

  function handleToggleRead(notification) {
    const nextRead = !notification.read
    showUndo(
      nextRead ? 'Marked notification as read' : 'Marked notification as unread',
      { [notification.id]: Boolean(notification.read) },
    )
    actions.markNotificationRead(notification.id, nextRead, session.role, session.userId)
  }

  function handleMarkAllRead() {
    if (unreadCount === 0) return
    const restoreMap = {}
    for (const n of allItems) {
      if (!n.read) restoreMap[n.id] = false
    }
    showUndo(
      `Marked ${unreadCount} notification${unreadCount === 1 ? '' : 's'} as read`,
      restoreMap,
    )
    actions.markAllNotificationsRead(session.role, session.userId)
  }

  function handleUndo() {
    if (!undoState?.restoreMap) return
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
    actions.restoreNotificationReadStates(
      undoState.restoreMap,
      session.role,
      session.userId,
    )
    setUndoState(null)
  }

  function handleActionClick(notification) {
    if (!notification.read) {
      actions.markNotificationRead(notification.id, true, session.role, session.userId)
    }
  }

  return (
    <div className="notif-page">
      {/* Header */}
      <div className="notif-header">
        <div className="notif-title-group">
          <h1>Notifications</h1>
          <span
            className={'notif-unread-pill tabular-nums' + (unreadCount === 0 ? ' is-zero' : '')}
            aria-live="polite"
          >
            {unreadCount} unread
          </span>
        </div>

        <button
          type="button"
          className="outline-btn notif-mark-all"
          disabled={unreadCount === 0}
          onClick={handleMarkAllRead}
        >
          <CheckCheck size={16} aria-hidden="true" />
          <span>Mark all as read</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="notif-toolbar">
        <div className="ds-filters" role="tablist" aria-label="Filter notifications by status">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'all'}
            className={'ds-filter-btn notif-tab' + (tab === 'all' ? ' is-active' : '')}
            onClick={() => setTab('all')}
          >
            All ({allItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'unread'}
            className={'ds-filter-btn notif-tab' + (tab === 'unread' ? ' is-active' : '')}
            onClick={() => setTab('unread')}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <label className="notif-cat-wrap">
          <span className="sr-only">Filter by category</span>
          <select
            className={'ds-select notif-cat-select' + (category !== 'all' ? ' is-active-filter' : '')}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {NOTIFICATION_CATEGORIES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Undo Notice */}
      {undoState && (
        <div className="notif-undo-bar" role="status">
          <span>{undoState.label}</span>
          <button type="button" className="notif-undo-btn" onClick={handleUndo}>
            <RotateCcw size={14} aria-hidden="true" />
            Undo
          </button>
        </div>
      )}

      {/* Single White Inbox Container */}
      <section className="notif-inbox" aria-label="Notification inbox">
        {grouped.length === 0 ? (
          <div className="notif-empty">
            <span className="notif-empty-icon" aria-hidden="true">
              <BellOff size={24} />
            </span>
            <h2>
              {tab === 'unread' ? "You're all caught up!" : 'No matching notifications'}
            </h2>
            <p>
              {tab === 'unread'
                ? 'You have no unread notifications.'
                : 'Try changing the selected category filter to see earlier updates.'}
            </p>
            {(tab !== 'all' || category !== 'all') && (
              <button
                type="button"
                className="outline-btn mt-3"
                onClick={() => {
                  setTab('all')
                  setCategory('all')
                }}
              >
                View all notifications
              </button>
            )}
          </div>
        ) : (
          grouped.map(({ label, items }) => (
            <div key={label} className="notif-group">
              {grouped.length > 1 && (
                <div className="notif-group-head">{label}</div>
              )}
              <ul className="notif-list">
                {items.map((n) => {
                  const meta = getNotificationMeta(n)
                  const Icon = KIND_ICON[meta.kind] || CalendarCheck
                  const relTime = formatRelativeTimestamp(n.createdAt)
                  return (
                    <li
                      key={n.id}
                      className={'notif-row' + (!n.read ? ' is-unread' : '')}
                    >
                      <span
                        className={'notif-icon-box is-' + meta.tone}
                        aria-hidden="true"
                      >
                        <Icon size={20} />
                      </span>

                      <div className="notif-body">
                        <div className="notif-row-top">
                          <div className="notif-row-title-wrap">
                            {!n.read && (
                              <span
                                className="notif-unread-dot"
                                aria-label="Unread"
                              />
                            )}
                            <strong className="notif-row-title">{n.title}</strong>
                          </div>
                          {relTime && (
                            <time
                              className="notif-time tabular-nums"
                              dateTime={new Date(n.createdAt).toISOString()}
                            >
                              {relTime}
                            </time>
                          )}
                        </div>

                        <p className="notif-row-msg">{n.message}</p>

                        <div className="notif-row-actions">
                          <Link
                            to={meta.actionTo}
                            className="notif-action-link"
                            onClick={() => handleActionClick(n)}
                          >
                            {meta.actionLabel}
                          </Link>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="notif-toggle-btn"
                        aria-label={
                          n.read
                            ? `Mark "${n.title}" as unread`
                            : `Mark "${n.title}" as read`
                        }
                        title={n.read ? 'Mark as unread' : 'Mark as read'}
                        onClick={() => handleToggleRead(n)}
                      >
                        {n.read ? (
                          <Mail size={17} aria-hidden="true" />
                        ) : (
                          <MailOpen size={17} aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  )
}
