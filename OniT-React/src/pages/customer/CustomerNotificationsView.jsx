import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown,
  BellOff,
  CalendarCheck,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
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
  buildNotificationMonthOptions,
  filterNotifications,
  filterNotificationsByMonth,
  formatRelativeTimestamp,
  getNotificationMeta,
  groupNotificationsByMonth,
  groupNotificationsWithinMonth,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_PAGE_SIZE,
} from '../../utils/notifications'
import MonthFilterSelect from '../../components/common/MonthFilterSelect'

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
  const [selectedMonth, setSelectedMonth] = useState(null)
  const [expandedMonths, setExpandedMonths] = useState({})
  const [visibleCounts, setVisibleCounts] = useState({})
  const [undoState, setUndoState] = useState(null) // { label, restoreMap }
  const undoTimerRef = useRef(null)

  const allItems = selectors.notificationsForSession(session)
  const unreadCount = allItems.filter((n) => !n.read).length

  const tabScope = useMemo(
    () => (tab === 'unread' ? allItems.filter((n) => !n.read) : allItems),
    [allItems, tab],
  )

  const monthOptions = useMemo(() => buildNotificationMonthOptions(tabScope), [tabScope])
  const defaultMonthKey = monthOptions[0]?.key || 'all'
  const effectiveMonth =
    selectedMonth === 'all'
      ? 'all'
      : selectedMonth && monthOptions.some((o) => o.key === selectedMonth)
        ? selectedMonth
        : defaultMonthKey

  const categoryFiltered = useMemo(
    () => filterNotifications(tabScope, { tab: 'all', category }),
    [tabScope, category],
  )

  const filtered = useMemo(() => {
    const byMonth = filterNotificationsByMonth(categoryFiltered, effectiveMonth)
    return [...byMonth].sort(
      (a, b) =>
        (typeof b.createdAt === 'number' && Number.isFinite(b.createdAt) ? b.createdAt : -Infinity) -
        (typeof a.createdAt === 'number' && Number.isFinite(a.createdAt) ? a.createdAt : -Infinity),
    )
  }, [categoryFiltered, effectiveMonth])

  const monthlyGroups = useMemo(() => groupNotificationsByMonth(filtered), [filtered])
  const isAllMonths = effectiveMonth === 'all'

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

  function handleTabChange(nextTab) {
    setTab(nextTab)
    setVisibleCounts({})
    setExpandedMonths({})
    setSelectedMonth(nextTab === 'unread' ? 'all' : null)
  }

  function handleCategoryChange(nextCategory) {
    setCategory(nextCategory)
    setVisibleCounts({})
  }

  function handleMonthChange(nextMonth) {
    setSelectedMonth(nextMonth)
    setVisibleCounts({})
  }

  function handleClearFilters() {
    setTab('all')
    setCategory('all')
    setSelectedMonth(null)
    setExpandedMonths({})
    setVisibleCounts({})
  }

  function toggleMonthGroup(monthKey, currentExpanded) {
    setExpandedMonths((prev) => ({ ...prev, [monthKey]: !currentExpanded }))
  }

  function handleShowMore(scopeKey) {
    setVisibleCounts((prev) => ({
      ...prev,
      [scopeKey]: (prev[scopeKey] || NOTIFICATION_PAGE_SIZE) + NOTIFICATION_PAGE_SIZE,
    }))
  }

  function handleShowLess(scopeKey) {
    setVisibleCounts((prev) => ({
      ...prev,
      [scopeKey]: NOTIFICATION_PAGE_SIZE,
    }))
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

  function renderNotificationRow(n) {
    const meta = getNotificationMeta(n)
    const Icon = KIND_ICON[meta.kind] || CalendarCheck
    const hasValidTs = typeof n.createdAt === 'number' && Number.isFinite(n.createdAt)
    const relTime = hasValidTs ? formatRelativeTimestamp(n.createdAt) : ''

    return (
      <li key={n.id} className={'notif-row' + (!n.read ? ' is-unread' : '')}>
        <span className={'notif-icon-box is-' + meta.tone} aria-hidden="true">
          <Icon size={20} />
        </span>

        <div className="notif-body">
          <div className="notif-row-top">
            <div className="notif-row-title-wrap">
              {!n.read && <span className="notif-unread-dot" aria-label="Unread" />}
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
            n.read ? `Mark "${n.title}" as unread` : `Mark "${n.title}" as read`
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
  }

  function renderPaginationFooter(scopeKey, totalCount, shownCount, currentLimit) {
    if (totalCount <= NOTIFICATION_PAGE_SIZE) return null
    const hasMore = totalCount > shownCount
    const canCollapse = currentLimit > NOTIFICATION_PAGE_SIZE

    return (
      <div className="notif-pagination">
        {hasMore && (
          <button
            type="button"
            className="outline-btn bk-show-more-btn notif-page-btn"
            onClick={() => handleShowMore(scopeKey)}
          >
            <span>Show more notifications</span>
            <ArrowDown size={14} aria-hidden="true" />
          </button>
        )}
        {canCollapse && (
          <button
            type="button"
            className="action notif-show-less-btn"
            onClick={() => handleShowLess(scopeKey)}
          >
            Show less
          </button>
        )}
      </div>
    )
  }

  const singleLimit = visibleCounts[effectiveMonth] || NOTIFICATION_PAGE_SIZE
  const singleVisible = filtered.slice(0, singleLimit)
  const singleDateGroups = useMemo(
    () => (isAllMonths ? [] : groupNotificationsWithinMonth(singleVisible)),
    [isAllMonths, singleVisible],
  )

  const hasFiltersActive = tab !== 'all' || category !== 'all'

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
        <div className="ds-filters notif-tabs" role="tablist" aria-label="Filter notifications by status">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'all'}
            className={'ds-filter-btn notif-tab' + (tab === 'all' ? ' is-active' : '')}
            onClick={() => handleTabChange('all')}
          >
            All ({allItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'unread'}
            className={'ds-filter-btn notif-tab' + (tab === 'unread' ? ' is-active' : '')}
            onClick={() => handleTabChange('unread')}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <div className="notif-controls">
          {tabScope.length > 0 && monthOptions.length > 0 && (
            <MonthFilterSelect
              value={effectiveMonth}
              onChange={handleMonthChange}
              options={monthOptions}
              totalCount={tabScope.length}
              ariaLabel="Filter notifications by month"
              className="notif-month-wrap"
            />
          )}

          <label className="notif-cat-wrap">
            <span className="sr-only">Filter by category</span>
            <select
              className={'ds-select notif-cat-select' + (category !== 'all' ? ' is-active-filter' : '')}
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
            >
              {NOTIFICATION_CATEGORIES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>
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
        {tab === 'unread' && unreadCount === 0 ? (
          <div className="notif-empty">
            <span className="notif-empty-icon" aria-hidden="true">
              <BellOff size={24} />
            </span>
            <h2>You&apos;re all caught up!</h2>
            <p>You have no unread notifications.</p>
            <button type="button" className="outline-btn mt-3" onClick={handleClearFilters}>
              View all notifications
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="notif-empty">
            <span className="notif-empty-icon" aria-hidden="true">
              <BellOff size={24} />
            </span>
            <h2>No notifications found for this period.</h2>
            <p>
              Try choosing another month or clearing your active filters to see earlier updates.
            </p>
            {(hasFiltersActive || selectedMonth !== null) && (
              <button type="button" className="outline-btn mt-3" onClick={handleClearFilters}>
                Clear filters
              </button>
            )}
          </div>
        ) : isAllMonths ? (
          monthlyGroups.map(({ key, label, items }, idx) => {
            const isExpanded = expandedMonths[key] ?? idx === 0
            const limit = visibleCounts[key] || NOTIFICATION_PAGE_SIZE
            const visibleItems = items.slice(0, limit)
            const panelId = `notif-month-panel-${key}`

            return (
              <div key={key} className="notif-group">
                <button
                  type="button"
                  className="notif-group-head notif-month-toggle"
                  aria-expanded={isExpanded}
                  aria-controls={panelId}
                  onClick={() => toggleMonthGroup(key, isExpanded)}
                >
                  <span className="bk-month-head-label">
                    <span>{label}</span>
                    <span className="bk-month-count tabular-nums">({items.length})</span>
                  </span>
                  <ChevronDown
                    size={15}
                    className={'bk-month-chevron' + (isExpanded ? ' is-open' : '')}
                    aria-hidden="true"
                  />
                </button>
                {isExpanded && (
                  <div id={panelId}>
                    <ul className="notif-list">{visibleItems.map(renderNotificationRow)}</ul>
                    {renderPaginationFooter(key, items.length, visibleItems.length, limit)}
                  </div>
                )}
              </div>
            )
          })
        ) : (
          <>
            {singleDateGroups.map(({ key, label, items }) => (
              <div key={key} className="notif-group">
                <div className="notif-group-head">{label}</div>
                <ul className="notif-list">{items.map(renderNotificationRow)}</ul>
              </div>
            ))}
            {renderPaginationFooter(effectiveMonth, filtered.length, singleVisible.length, singleLimit)}
          </>
        )}
      </section>
    </div>
  )
}
