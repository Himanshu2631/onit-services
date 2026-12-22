import {
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CalendarClock,
  CalendarX,
  Headset,
  IndianRupee,
  ShieldCheck,
  Star,
  Wallet,
} from 'lucide-react'
import NotificationRowMenu from './NotificationRowMenu'

const KIND_ICONS = {
  new_job: BriefcaseBusiness,
  upcoming: CalendarClock,
  payment_received: Wallet,
  payment_pending: IndianRupee,
  cancelled: CalendarX,
  review: Star,
  kyc: ShieldCheck,
  support: Headset,
  default: Bell,
}

export default function NotificationFeedRow({
  notification,
  onOpen,
  onToggleRead,
}) {
  const { meta, chips, relativeTime, hasTimestamp, read } = notification
  const Icon = KIND_ICONS[meta?.kind] || Bell

  return (
    <li className={'pnf-row' + (!read ? ' is-unread' : '')}>
      <button
        type="button"
        className="pnf-row-main"
        onClick={() => onOpen(notification)}
      >
        <span className={`pnf-icon-box is-${meta?.tone || 'neutral'}`} aria-hidden="true">
          <Icon size={20} strokeWidth={2} />
        </span>

        <div className="pnf-body">
          <div className="pnf-title-line">
            {!read && <span className="pnf-unread-dot" aria-label="Unread notification" />}
            <strong className="pnf-title">{notification.title}</strong>
          </div>

          <p className="pnf-msg">{notification.message}</p>

          {chips.length > 0 && (
            <div className="pnf-chips tabular-nums">
              {chips.map((chip, idx) => (
                <span key={`${notification.id}-c-${idx}`}>
                  {idx > 0 && <i aria-hidden="true">·</i>}
                  {chip}
                </span>
              ))}
            </div>
          )}

          <span className="pnf-action">
            <span>{meta?.actionLabel || 'View details'}</span>
            <ArrowRight size={13} aria-hidden="true" />
          </span>
        </div>
      </button>

      <div className="pnf-right">
        {hasTimestamp && relativeTime && (
          <time
            className="pnf-time tabular-nums"
            dateTime={new Date(notification.createdAt).toISOString()}
          >
            {relativeTime}
          </time>
        )}

        <NotificationRowMenu
          notification={notification}
          onToggleRead={onToggleRead}
          onViewDetails={onOpen}
        />
      </div>
    </li>
  )
}
