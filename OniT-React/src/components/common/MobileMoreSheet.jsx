import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  ChevronRight,
  Download,
  Headset,
  HelpCircle,
  Info,
  LogOut,
  PlayCircle,
  UserRound,
  X,
} from 'lucide-react'
import { usePwa } from '../../context/PwaContext'
import './mobileMoreSheet.css'

export default function MobileMoreSheet({
  open,
  onClose,
  triggerRef,
  activeRoleDef,
  session,
  onOpenHelp,
  onLogout,
}) {
  const { pathname } = useLocation()
  const { canShowInstallEntry, installLabel, promptInstall } = usePwa()
  const closeBtnRef = useRef(null)
  const wasOpenRef = useRef(false)
  const initialPathRef = useRef(pathname)
  const dragStartYRef = useRef(null)
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    if (open) {
      initialPathRef.current = pathname
      wasOpenRef.current = true
      setDragOffset(0)
      setIsDragging(false)

      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'

      const raf = window.requestAnimationFrame(() => {
        closeBtnRef.current?.focus()
      })

      const onKey = (e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          onClose()
        }
      }
      document.addEventListener('keydown', onKey)

      return () => {
        window.cancelAnimationFrame(raf)
        document.body.style.overflow = prevOverflow
        document.removeEventListener('keydown', onKey)
      }
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false
      triggerRef?.current?.focus()
    }
  }, [open, onClose, triggerRef])

  useEffect(() => {
    if (open && pathname !== initialPathRef.current) {
      onClose()
    }
  }, [open, pathname, onClose])

  if (!open) return null

  function handlePointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return
    dragStartYRef.current = e.clientY
    setIsDragging(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  function handlePointerMove(e) {
    if (dragStartYRef.current === null) return
    const delta = e.clientY - dragStartYRef.current
    setDragOffset(delta > 0 ? delta : 0)
  }

  function handlePointerEnd() {
    if (dragStartYRef.current === null) return
    const shouldClose = dragOffset > 75
    dragStartYRef.current = null
    setIsDragging(false)
    setDragOffset(0)
    if (shouldClose) onClose()
  }

  const sheetStyle =
    dragOffset > 0 || isDragging
      ? {
          transform: `translateY(${dragOffset}px)`,
          transition: isDragging ? 'none' : 'transform 0.2s ease',
        }
      : undefined

  return (
    <div
      className="mob-sheet-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mob-more-sheet-title"
    >
      <button
        type="button"
        className="mob-sheet-backdrop"
        aria-label="Close more menu"
        onClick={onClose}
      />

      <div className="mob-sheet-panel" style={sheetStyle}>
        <div
          className="mob-sheet-drag-zone"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <span className="mob-sheet-handle" aria-hidden="true" />
        </div>

        <div className="mob-sheet-head">
          <h2 id="mob-more-sheet-title" className="mob-sheet-title">
            More
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="mob-sheet-close"
            aria-label="Close more menu"
            onClick={onClose}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="mob-sheet-body">
          <section className="mob-sheet-account" aria-label="Account">
            {activeRoleDef && session ? (
              <div className="mob-sheet-user-card">
                <div className="mob-sheet-user-row">
                  <span className="mob-sheet-account-icon is-active" aria-hidden="true">
                    <UserRound size={20} />
                  </span>
                  <div className="mob-sheet-account-copy">
                    <strong className="mob-sheet-user-name">{session.name}</strong>
                    <span className="mob-sheet-user-role">{activeRoleDef.label}</span>
                  </div>
                </div>
                <div className="mob-sheet-account-actions">
                  <Link
                    to={activeRoleDef.basePath}
                    className="mob-sheet-primary-btn"
                    onClick={onClose}
                  >
                    Open dashboard
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    className="mob-sheet-logout-btn"
                    onClick={onLogout}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              </div>
            ) : (
              <div className="mob-sheet-guest-card">
                <div className="mob-sheet-user-row">
                  <span className="mob-sheet-account-icon" aria-hidden="true">
                    <UserRound size={20} />
                  </span>
                  <div className="mob-sheet-account-copy">
                    <strong className="mob-sheet-user-name">Login or register</strong>
                    <p className="mob-sheet-guest-desc">
                      Manage your bookings and service requests.
                    </p>
                  </div>
                </div>
                <Link
                  to="/login"
                  className="mob-sheet-primary-btn"
                  onClick={onClose}
                >
                  Login / Register
                </Link>
              </div>
            )}
          </section>

          <section className="mob-sheet-section" aria-label="Explore">
            <h3 className="mob-sheet-section-label">Explore</h3>
            <div className="mob-sheet-group">
              <NavLink
                to="/vlogs"
                className={({ isActive }) => 'mob-sheet-row' + (isActive ? ' is-active' : '')}
                onClick={onClose}
              >
                <span className="mob-sheet-row-icon" aria-hidden="true">
                  <PlayCircle size={19} />
                </span>
                <span className="mob-sheet-row-label">Vlogs</span>
                <ChevronRight size={17} className="mob-sheet-row-chevron" aria-hidden="true" />
              </NavLink>
              <NavLink
                to="/about"
                className={({ isActive }) => 'mob-sheet-row' + (isActive ? ' is-active' : '')}
                onClick={onClose}
              >
                <span className="mob-sheet-row-icon" aria-hidden="true">
                  <Info size={19} />
                </span>
                <span className="mob-sheet-row-label">About Us</span>
                <ChevronRight size={17} className="mob-sheet-row-chevron" aria-hidden="true" />
              </NavLink>
            </div>
          </section>

          <section className="mob-sheet-section" aria-label="Help and support">
            <h3 className="mob-sheet-section-label">Help &amp; Support</h3>
            <div className="mob-sheet-group">
              <NavLink
                to="/contact"
                className={({ isActive }) => 'mob-sheet-row' + (isActive ? ' is-active' : '')}
                onClick={onClose}
              >
                <span className="mob-sheet-row-icon" aria-hidden="true">
                  <Headset size={19} />
                </span>
                <span className="mob-sheet-row-label">Contact Us</span>
                <ChevronRight size={17} className="mob-sheet-row-chevron" aria-hidden="true" />
              </NavLink>
              <button
                type="button"
                className="mob-sheet-row"
                onClick={() => {
                  onClose()
                  onOpenHelp()
                }}
              >
                <span className="mob-sheet-row-icon" aria-hidden="true">
                  <HelpCircle size={19} />
                </span>
                <span className="mob-sheet-row-label">How this demo works</span>
                <ChevronRight size={17} className="mob-sheet-row-chevron" aria-hidden="true" />
              </button>
              {canShowInstallEntry && (
                <button
                  type="button"
                  className="mob-sheet-row"
                  onClick={() => {
                    onClose()
                    promptInstall()
                  }}
                >
                  <span className="mob-sheet-row-icon" aria-hidden="true">
                    <Download size={19} />
                  </span>
                  <span className="mob-sheet-row-label">{installLabel}</span>
                  <ChevronRight size={17} className="mob-sheet-row-chevron" aria-hidden="true" />
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
