import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  MapPin,
  ChevronDown,
  Home as HomeIcon,
  LayoutGrid,
  Star,
  UserRound,
  LogOut,
  Ellipsis,
  ArrowRight,
  Download,
} from 'lucide-react'
import { areas } from '../data/catalog'
import { ROLE_DEFINITIONS } from '../data/roles'
import { useApp } from '../context/AppContext'
import { usePwa } from '../context/PwaContext'
import OniTLogo from './common/OniTLogo'
import MobileMoreSheet from './common/MobileMoreSheet'

export default function Header() {
  const { area, open, session, actions } = useApp()
  const { canShowInstallEntry, installLabel, promptInstall } = usePwa()
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const profileRef = useRef(null)
  const moreBtnRef = useRef(null)

  const closeMore = useCallback(() => setMoreOpen(false), [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onDown = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setProfileOpen(false)
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const desktopLinks = [
    { to: '/', label: 'Home', end: true },
    { to: '/services', label: 'Services' },
    { to: '/reviews', label: 'Reviews' },
    { to: '/vlogs', label: 'Vlogs' },
    { to: '/about', label: 'About Us' },
    { to: '/contact', label: 'Contact' },
  ]

  const activeRoleDef =
    session && ROLE_DEFINITIONS[session.role]?.enabled
      ? ROLE_DEFINITIONS[session.role]
      : null

  const isMoreRoute = ['/vlogs', '/about', '/contact'].some((p) => pathname.startsWith(p))

  function handleLogout() {
    setProfileOpen(false)
    setMoreOpen(false)
    actions.demoLogout()
  }

  return (
    <>
      <header className={'site-header' + (scrolled ? ' scrolled' : '')}>
        <div className="frame mast-v2">
          <div className="mast-left">
            <Link to="/" className="logo" aria-label="OniT home">
              <OniTLogo variant="light" size="navbar" alt="" />
            </Link>
            <button
              type="button"
              className="loc-v2"
              onClick={() => open('location')}
              aria-label={
                Number.isInteger(area) && areas[area]
                  ? 'Service area: ' + areas[area] + '. Change area'
                  : 'Select location'
              }
            >
              <MapPin size={16} aria-hidden="true" />
              <span className="truncate max-w-[116px] sm:max-w-[150px]">
                {Number.isInteger(area) && areas[area] ? areas[area] : 'Select location'}
              </span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>
          </div>

          <nav className="desktop-nav-v2" aria-label="Primary">
            {desktopLinks.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            {canShowInstallEntry && (
              <div className="header-install-wrap">
                <button
                  type="button"
                  className="header-install-btn"
                  aria-label={installLabel}
                  title={installLabel}
                  onClick={promptInstall}
                >
                  <Download size={17} aria-hidden="true" />
                </button>
                <span className="header-install-tooltip" role="tooltip">
                  {installLabel}
                </span>
              </div>
            )}

            {activeRoleDef ? (
              <div className="profile-menu-wrap" ref={profileRef}>
                <Link to={activeRoleDef.basePath} className="outline-btn dash-shortcut-btn">
                  <span>{activeRoleDef.shortLabel} portal</span>
                </Link>
                <button
                  type="button"
                  className="profile-trigger"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  aria-label="Open profile menu"
                  onClick={() => setProfileOpen((v) => !v)}
                >
                  <UserRound size={17} aria-hidden="true" />
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                {profileOpen && (
                  <div className="profile-dropdown" role="menu">
                    <div className="profile-dropdown-head">
                      <span className="dash-role-pill">{activeRoleDef.label}</span>
                      <strong className="block text-sm text-ink truncate mt-1">{session.name}</strong>
                    </div>
                    <Link
                      to={activeRoleDef.basePath}
                      role="menuitem"
                      className="profile-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                    >
                      Open dashboard
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      className="profile-dropdown-item is-danger"
                      onClick={handleLogout}
                    >
                      <LogOut size={15} aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn login-cta-btn">
                Login / Register
              </Link>
            )}

            <Link
              to={activeRoleDef ? activeRoleDef.basePath : '/login'}
              className={'mobile-profile-btn' + (activeRoleDef ? ' is-signed-in' : '')}
              aria-label={
                activeRoleDef
                  ? 'Open ' + activeRoleDef.shortLabel + ' dashboard'
                  : 'Login or register'
              }
            >
              <UserRound size={19} aria-hidden="true" />
              {activeRoleDef && <span className="mobile-profile-dot" aria-hidden="true" />}
            </Link>
          </div>
        </div>
      </header>

      <MobileMoreSheet
        open={moreOpen}
        onClose={closeMore}
        triggerRef={moreBtnRef}
        activeRoleDef={activeRoleDef}
        session={session}
        onOpenHelp={() => open('help')}
        onLogout={handleLogout}
      />

      <nav className="bottom-nav" aria-label="Mobile quick navigation">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="bottom-nav-icon">
            <HomeIcon size={22} aria-hidden="true" />
          </span>
          <span>Home</span>
        </NavLink>
        <NavLink to="/services" className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="bottom-nav-icon">
            <LayoutGrid size={22} aria-hidden="true" />
          </span>
          <span>Services</span>
        </NavLink>
        <button
          type="button"
          className="bottom-nav-assist"
          aria-label="Open OniT Assist"
          title="OniT Assist — Your service assistant"
          onClick={() => window.dispatchEvent(new CustomEvent('onit:open-assist'))}
        >
          <span className="bottom-nav-icon bottom-nav-assist-icon">
            <img
              src="/onit-mascot.webp"
              alt=""
              width="420"
              height="253"
              className="bottom-nav-assist-mascot"
              decoding="async"
              aria-hidden="true"
            />
          </span>
          <span>Assist</span>
        </button>
        <NavLink to="/reviews" className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="bottom-nav-icon">
            <Star size={22} aria-hidden="true" />
          </span>
          <span>Reviews</span>
        </NavLink>
        <button
          ref={moreBtnRef}
          type="button"
          className={'bottom-nav-more' + (moreOpen || isMoreRoute ? ' is-active' : '')}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          aria-label="More navigation options"
          onClick={() => setMoreOpen((v) => !v)}
        >
          <span className="bottom-nav-icon">
            <Ellipsis size={22} aria-hidden="true" />
          </span>
          <span>More</span>
        </button>
      </nav>
    </>
  )
}
