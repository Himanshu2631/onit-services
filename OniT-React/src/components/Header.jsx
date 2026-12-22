import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  MapPin,
  ChevronDown,
  Home as HomeIcon,
  LayoutGrid,
  Star,
  UserRound,
  LogOut,
  Menu,
  X,
  ArrowRight,
  HelpCircle,
  Sparkles,
} from 'lucide-react'
import { areas } from '../data/catalog'
import { ROLE_DEFINITIONS } from '../data/roles'
import { useApp } from '../context/AppContext'
import DemoRoleSwitcher from './auth/DemoRoleSwitcher'

export default function Header() {
  const { area, open, session, actions } = useApp()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const profileRef = useRef(null)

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
        setMobileMenuOpen(false)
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

  const activeRoleDef = session ? ROLE_DEFINITIONS[session.role] : null

  function handleLogout() {
    setProfileOpen(false)
    setMobileMenuOpen(false)
    actions.demoLogout()
    navigate('/login')
  }

  return (
    <>
      <header className={'site-header' + (scrolled ? ' scrolled' : '')}>
        <div className="frame mast-v2">
          <div className="mast-left">
            <Link to="/" className="logo" aria-label="OniT home">
              <img src="/logo.svg" alt="" width="32" height="34" />
              Oni<span>T</span>
            </Link>
            <button
              type="button"
              className="loc-v2"
              onClick={() => open('location')}
              aria-label={'Service area: ' + areas[area] + '. Change area'}
            >
              <MapPin size={16} aria-hidden="true" />
              <span className="truncate max-w-[116px] sm:max-w-[150px]">{areas[area]}</span>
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
                    <div className="py-1.5 px-1 my-1 border-y border-line">
                      <DemoRoleSwitcher onSwitched={() => setProfileOpen(false)} />
                    </div>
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

            <button
              type="button"
              className="mobile-menu-toggle"
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="mobile-drawer-layer" role="dialog" aria-modal="true" aria-label="Site navigation">
          <button
            type="button"
            className="mobile-drawer-backdrop"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="mobile-drawer-panel">
            <div className="flex items-center justify-between pb-4 border-b border-line">
              <span className="logo">
                <img src="/logo.svg" alt="" width="28" height="30" />
                Oni<span>T</span>
              </span>
              <button
                type="button"
                className="close"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            <nav className="grid gap-1 py-4" aria-label="Mobile drawer links">
              {desktopLinks.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) => 'dash-nav-link' + (isActive ? ' is-active' : '')}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {label}
                </NavLink>
              ))}
              <button
                type="button"
                className="dash-nav-link"
                onClick={() => {
                  setMobileMenuOpen(false)
                  open('help')
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <HelpCircle size={16} aria-hidden="true" />
                  How this demo works
                </span>
              </button>
            </nav>

            <div className="pt-4 border-t border-line grid gap-2">
              {activeRoleDef ? (
                <>
                  <Link
                    to={activeRoleDef.basePath}
                    className="btn w-full"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Open {activeRoleDef.shortLabel} portal
                  </Link>
                  <button type="button" className="outline-btn w-full" onClick={handleLogout}>
                    <LogOut size={16} aria-hidden="true" />
                    Sign out
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  className="btn w-full"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Login / Register
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      <nav className="bottom-nav" aria-label="Mobile quick navigation">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="bottom-nav-icon">
            <HomeIcon size={20} aria-hidden="true" />
          </span>
          <span>Home</span>
        </NavLink>
        <NavLink to="/services" className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="bottom-nav-icon">
            <LayoutGrid size={20} aria-hidden="true" />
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
            <Sparkles size={15} aria-hidden="true" />
          </span>
          <span>Assist</span>
        </button>
        <NavLink to="/reviews" className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="bottom-nav-icon">
            <Star size={20} aria-hidden="true" />
          </span>
          <span>Reviews</span>
        </NavLink>
        <NavLink
          to={activeRoleDef ? activeRoleDef.basePath : '/login'}
          className={({ isActive }) => (isActive ? 'active' : '')}
        >
          <span className="bottom-nav-icon">
            <UserRound size={20} aria-hidden="true" />
          </span>
          <span>{activeRoleDef ? activeRoleDef.shortLabel : 'Account'}</span>
        </NavLink>
      </nav>
    </>
  )
}
