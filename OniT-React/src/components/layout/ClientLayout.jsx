import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  Building2,
  ChevronDown,
  ClipboardList,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquareWarning,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  Settings,
  ShieldAlert,
  Upload,
  UserRound,
  X,
} from 'lucide-react'
import { DEMO_AUTH_NOTICE } from '../../data/roles'
import { usePlatform } from '../../context/AppContext'
import { usePwa } from '../../context/PwaContext'
import OniTLogo from '../common/OniTLogo'

const NAV_ITEMS = [
  { to: '/client', label: 'Overview', Icon: LayoutDashboard, end: true },
  { to: '/client/tickets', label: 'Service Requests', Icon: ClipboardList },
  { to: '/client/bulk-booking', label: 'Bulk Booking', Icon: FileSpreadsheet },
  { to: '/client/sites', label: 'Sites & Customers', Icon: Building2 },
  { to: '/client/coverage', label: 'Service Coverage', Icon: MapPin },
  { to: '/client/invoices', label: 'Invoices & Payments', Icon: Receipt },
  { to: '/client/complaints', label: 'Complaints', Icon: MessageSquareWarning },
  { to: '/client/reports', label: 'Reports', Icon: BarChart3 },
  { to: '/client/profile', label: 'Company Profile', Icon: Settings },
]

const CRUMB_MAP = {
  '/client': 'Overview',
  '/client/tickets': 'Service Requests',
  '/client/bulk-booking': 'Bulk Booking',
  '/client/sites': 'Sites & Customers',
  '/client/coverage': 'Service Coverage',
  '/client/invoices': 'Invoices & Payments',
  '/client/complaints': 'Complaints',
  '/client/reports': 'Reports',
  '/client/profile': 'Company Profile',
  '/client/notifications': 'Notifications',
}

export default function ClientLayout({
  sites = [],
  selectedSiteId,
  onSelectSite,
  onNewRequest,
  children,
}) {
  const { session, actions, selectors } = usePlatform()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const { canShowInstallEntry, installLabel, promptInstall } = usePwa()
  const profileRef = useRef(null)

  const unread = selectors.notificationsForSession(session).filter((n) => !n.read).length
  const activeSites = sites.filter((s) => !s.archived)
  const currentCrumb = CRUMB_MAP[location.pathname] || 'Workspace'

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
    <div className="b2b-shell">
      <div className="b2b-notice" role="note">
        <ShieldAlert size={14} aria-hidden="true" />
        <span>{DEMO_AUTH_NOTICE}</span>
      </div>

      <div className={'b2b-frame' + (collapsed ? ' is-collapsed' : '')}>
        <aside
          className={'b2b-sidebar' + (drawerOpen ? ' is-open' : '')}
          aria-label="Corporate client navigation"
        >
          <div className="b2b-brand-row">
            <Link to="/" className="logo" aria-label="OniT home">
              <OniTLogo
                variant="light"
                size={collapsed ? 'compact' : 'dashboard'}
                alt=""
              />
            </Link>
            <button
              type="button"
              className="b2b-collapse-btn"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setCollapsed((v) => !v)}
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
            <button
              type="button"
              className="dash-mobile-close"
              aria-label="Close navigation menu"
              onClick={() => setDrawerOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {!collapsed && (
            <div className="b2b-org-card">
              <span className="dash-role-pill">Corporate Client</span>
              <strong className="block text-sm text-ink leading-snug break-words mt-1.5">
                {session?.name}
              </strong>
              <small className="text-xs text-muted tabular-nums block mt-0.5">
                {activeSites.length} active site{activeSites.length === 1 ? '' : 's'}
              </small>
            </div>
          )}

          <nav className="b2b-nav">
            {NAV_ITEMS.map(({ to, label, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                title={collapsed ? label : undefined}
                className={({ isActive }) => 'b2b-nav-link' + (isActive ? ' is-active' : '')}
                onClick={() => setDrawerOpen(false)}
              >
                <Icon size={17} aria-hidden="true" />
                {!collapsed && <span className="truncate">{label}</span>}
              </NavLink>
            ))}
          </nav>

          <div className="b2b-sidebar-foot">
            <button
              type="button"
              className="b2b-nav-link dash-logout w-full"
              title={collapsed ? 'Sign Out' : undefined}
              onClick={handleLogout}
            >
              <LogOut size={16} aria-hidden="true" />
              {!collapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>

        {drawerOpen && (
          <button
            type="button"
            className="dash-backdrop"
            aria-label="Close sidebar overlay"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        <div className="b2b-main">
          <header className="b2b-topbar">
            <button
              type="button"
              className="dash-menu-btn"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={19} aria-hidden="true" />
            </button>

            <div className="b2b-breadcrumb min-w-0 hidden md:flex">
              <span className="text-muted">Client</span>
              <span className="text-muted">/</span>
              <strong className="text-ink truncate">{currentCrumb}</strong>
            </div>

            <div className="b2b-topbar-right">
              <label className="b2b-site-select-wrap">
                <MapPin size={14} className="text-brand shrink-0" aria-hidden="true" />
                <span className="sr-only">Filter by site</span>
                <select
                  value={selectedSiteId}
                  onChange={(e) => onSelectSite(e.target.value)}
                  className="b2b-site-select"
                >
                  <option value="all">All Sites ({activeSites.length})</option>
                  {activeSites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <Link
                to="/client/bulk-booking"
                className="outline-btn b2b-action-btn hidden lg:inline-flex"
              >
                <Upload size={14} aria-hidden="true" />
                Bulk Upload
              </Link>

              <button
                type="button"
                className="btn b2b-action-btn"
                aria-label="New Request"
                onClick={onNewRequest}
              >
                <Plus size={15} aria-hidden="true" />
                <span className="hidden sm:inline">New Request</span>
              </button>

              <Link
                to="/client/notifications"
                className="help topbar-notif-btn"
                aria-label={'Notifications (' + unread + ' unread)'}
              >
                <Bell size={17} aria-hidden="true" />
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
                  aria-label="Open profile menu"
                  onClick={() => setProfileOpen((v) => !v)}
                >
                  <UserRound size={16} aria-hidden="true" />
                  <ChevronDown size={13} aria-hidden="true" />
                </button>
                {profileOpen && (
                  <div className="profile-dropdown" role="menu">
                    <div className="profile-dropdown-head">
                      <span className="dash-role-pill">Corporate Client</span>
                      <strong className="block text-sm text-ink leading-snug break-words mt-1">
                        {session?.name}
                      </strong>
                    </div>
                    <Link
                      to="/client/profile"
                      role="menuitem"
                      className="profile-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                    >
                      Company Profile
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

          <main className="b2b-content">{children}</main>
        </div>
      </div>
    </div>
  )
}
