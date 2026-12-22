import { useEffect, useRef, useState } from 'react'
import { Eye, Mail, MailOpen, MoreVertical } from 'lucide-react'

export default function NotificationRowMenu({
  notification,
  onToggleRead,
  onViewDetails,
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="pnf-menu-wrap" ref={wrapRef} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="pnf-menu-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${notification.title}`}
        onClick={() => setOpen((v) => !v)}
      >
        <MoreVertical size={17} aria-hidden="true" />
      </button>

      {open && (
        <div className="pnf-menu-pop" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onToggleRead(notification)
            }}
          >
            {notification.read ? (
              <>
                <Mail size={14} aria-hidden="true" />
                <span>Mark as unread</span>
              </>
            ) : (
              <>
                <MailOpen size={14} aria-hidden="true" />
                <span>Mark as read</span>
              </>
            )}
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onViewDetails(notification)
            }}
          >
            <Eye size={14} aria-hidden="true" />
            <span>View details</span>
          </button>
        </div>
      )}
    </div>
  )
}
