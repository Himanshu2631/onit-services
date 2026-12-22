import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  CalendarCheck,
  ChevronDown,
  Download,
  Headset,
  Home as HomeIcon,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Route as RouteIcon,
  Star,
  UserRound,
  X,
} from 'lucide-react'
import { usePlatform } from '../../context/AppContext'
import { usePwa } from '../../context/PwaContext'
import OniTLogo from '../common/OniTLogo'

const SIDEBAR_ITEMS = [
  { to: '/customer', label: 'Overview', Icon: HomeIcon, end: true },
  { to: '/customer/bookings', label: 'My Bookings', Icon: CalendarCheck },
  { to: '/customer/track', label: 'Track Service', Icon: RouteIcon },
  { to: '/customer/reviews', label: 'My Reviews', Icon: Star },
  { to: '/customer/addresses', label: 'Saved Addresses', Icon: MapPin },
  { to: '/customer/support', label: 'Support', Icon: Headset },
  { to: '/customer/notifications', label: 'Notifications', Icon: Bell },
  { to: '/customer/profile', label: 'My Profile', Icon: UserRound },
]

export default function CustomerLayout({ children }) {
  const { session, actions, selectors } = usePlatform()
  const { canShowInstallEntry, installLabel, promptInstall } = usePwa()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef(null)

  const unread = selectors.notificationsForSession(session).filter((n) => !n.read).length

  useEffect(() => {
    const onDown = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setProfileOpen(false)
        setDrawerOpen(false)
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  function handleLogout() {
    setProfileOpen(false)
    setDrawerOpen(false)
    actions.demoLogout()
  }

  return (
    <div className="cust-shell">
      <div className="cust-frame">
        {/* Sticky 240px Desktop Sidebar / Mobile Drawer */}
        <aside className={'cust-sidebar' + (drawerOpen ? ' is-open' : '')} aria-label="Customer navigation">
          <div className="dash-brand-row">
            <Link to="/" className="logo" aria-label="OniT home">
              <OniTLogo variant="light" size="dashboard" alt="" />
            </Link>
            <button
              type="button"
              className="dash-mobile-close"
              aria-label="Close navigation menu"
              onClick={() => setDrawerOpen(false)}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <nav className="dash-nav">
            {SIDEBAR_ITEMS.map(({ to, label, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => 'dash-nav-link' + (isActive ? ' is-active' : '')}
                onClick={() => setDrawerOpen(false)}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Icon size={17} aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </span>
                {label === 'Notifications' && unread > 0 && (
                  <b className="counter" aria-label={unread + ' unread'}>
                    {unread}
                  </b>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="dash-sidebar-footer">
            <button type="button" className="dash-nav-link dash-logout" onClick={handleLogout}>
              <LogOut size={16} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {drawerOpen && (
          <button
            type="button"
            className="dash-backdrop"
            aria-label="Close menu overlay"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        <div className="cust-main">
          <header className="cust-topbar">
            <button
              type="button"
              className="dash-menu-btn"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            <Link
              to="/"
              className="text-sm font-bold text-muted hover:text-brand inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to home</span>
            </Link>

            <div className="flex items-center gap-2.5 ml-auto">
              <Link
                to="/services"
                className="btn dash-primary-cta hidden sm:inline-flex"
              >
                <Plus size={15} aria-hidden="true" />
                Book a Service
              </Link>

              <Link
                to="/customer/notifications"
                className="help topbar-notif-btn"
                aria-label={'Notifications (' + unread + ' unread)'}
              >
                <Bell size={18} aria-hidden="true" />
                {unread > 0 && (
                  <b className="counter topbar-notif-badge" aria-hidden="true">
                    {unread > 99 ? '99+' : unread}
                  </b>
                )}
              </Link>

              <div className="profile-menu-wrap" ref={profileRef}>
                <button
                  type="button"
                  className="profile-trigger"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  aria-label="Customer profile menu"
                  onClick={() => setProfileOpen((v) => !v)}
                >
                  <UserRound size={17} aria-hidden="true" />
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                {profileOpen && (
                  <div className="profile-dropdown" role="menu">
                    <div className="profile-dropdown-head">
                      <span className="dash-role-pill">Customer (Demo)</span>
                      <strong className="block text-sm text-ink truncate mt-1">
                        {session?.name}
                      </strong>
                    </div>
                    <Link
                      to="/customer/profile"
                      role="menuitem"
                      className="profile-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                    >
                      My Profile
                    </Link>
                    {canShowInstallEntry && (
                      <button
                        type="button"
                        role="menuitem"
                        className="profile-dropdown-item"
                        onClick={() => {
                          setProfileOpen(false)
                          promptInstall()
                        }}
                      >
                        <Download size={15} aria-hidden="true" />
                        {installLabel}
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      className="profile-dropdown-item is-danger"
                      onClick={handleLogout}
                    >
                      <LogOut size={15} aria-hidden="true" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="cust-content">{children}</main>
        </div>
      </div>

      {/* Dedicated 5-tab Sticky Mobile Bottom Navigation */}
      <nav className="cust-bottom-nav" aria-label="Customer mobile navigation">
        <NavLink to="/customer" end className={({ isActive }) => (isActive ? 'active' : '')}>
          <HomeIcon size={20} aria-hidden="true" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/customer/bookings" className={({ isActive }) => (isActive ? 'active' : '')}>
          <CalendarCheck size={20} aria-hidden="true" />
          <span>Bookings</span>
        </NavLink>
        <NavLink
          to="/services"
          className="cust-bottom-book"
          aria-label="Book Service"
        >
          <span className="cust-bottom-plus">
            <Plus size={20} aria-hidden="true" />
          </span>
          <span>Book Service</span>
        </NavLink>
        <NavLink to="/customer/support" className={({ isActive }) => (isActive ? 'active' : '')}>
          <Headset size={20} aria-hidden="true" />
          <span>Support</span>
        </NavLink>
        <NavLink to="/customer/profile" className={({ isActive }) => (isActive ? 'active' : '')}>
          <UserRound size={20} aria-hidden="true" />
          <span>Profile</span>
        </NavLink>
      </nav>
    </div>
  )
}
