import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  ChevronDown,
  ClipboardList,
  Clock,
  Cpu,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCheck,
  UserRound,
  X,
} from 'lucide-react'
import { DEMO_AUTH_NOTICE } from '../../data/roles'
import { getServiceById } from '../../data/catalog'
import { usePlatform } from '../../context/AppContext'
import { usePwa } from '../../context/PwaContext'
import OniTLogo from '../common/OniTLogo'

const OEM_NAV = [
  { to: '/oem', label: 'Overview', Icon: LayoutDashboard, end: true },
  { to: '/oem/products', label: 'Products', Icon: Package },
  { to: '/oem/tickets', label: 'Service Tickets', Icon: ClipboardList },
  { to: '/oem/bulk-tickets', label: 'Bulk Tickets', Icon: FileSpreadsheet },
  { to: '/oem/warranty', label: 'Warranty Management', Icon: ShieldCheck },
  { to: '/oem/allocation', label: 'Technician Allocation', Icon: UserCheck },
  { to: '/oem/parts', label: 'Parts & Materials', Icon: Cpu },
  { to: '/oem/coverage', label: 'Service Coverage', Icon: MapPin },
  { to: '/oem/tat', label: 'TAT Monitoring', Icon: Clock },
  { to: '/oem/invoices', label: 'Invoices', Icon: Receipt },
  { to: '/oem/reports', label: 'MIS Reports', Icon: BarChart3 },
  { to: '/oem/profile', label: 'Company Profile', Icon: Settings },
]

export default function OemLayout({
  oem,
  categories = [],
  selectedCategory,
  onSelectCategory,
  rangeDays,
  onRangeDaysChange,
  onCreateTicket,
  children,
}) {
  const { session, actions, selectors } = usePlatform()
  const { canShowInstallEntry, installLabel, promptInstall } = usePwa()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef(null)

  const unread = selectors.notificationsForSession(session).filter((n) => !n.read).length
  const activeNav = OEM_NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))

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
        <aside className={'b2b-sidebar' + (drawerOpen ? ' is-open' : '')} aria-label="OEM navigation">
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
              <span className="dash-role-pill">OEM Portal</span>
              <strong className="block text-sm text-ink truncate mt-1">
                {oem?.companyName || session?.name}
              </strong>
              <small className="text-xs text-muted tabular-nums">
                {categories.length} product categories
              </small>
            </div>
          )}

          <nav className="b2b-nav">
            {OEM_NAV.map(({ to, label, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                title={collapsed ? label : undefined}
                className={({ isActive }) => 'b2b-nav-link' + (isActive ? ' is-active' : '')}
                onClick={() => setDrawerOpen(false)}
              >
                <Icon size={16} aria-hidden="true" />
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

            <div className="b2b-breadcrumb min-w-0 hidden xl:flex">
              <span className="text-muted">OEM</span>
              <span className="text-muted">/</span>
              <strong className="text-ink truncate">{activeNav?.label || 'Workspace'}</strong>
            </div>

            <div className="b2b-topbar-right">
              <label className="b2b-site-select-wrap hidden sm:inline-flex">
                <span className="sr-only">Filter by product category</span>
                <select
                  className="b2b-site-select"
                  value={selectedCategory}
                  onChange={(e) => onSelectCategory(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  {categories.map((cid) => (
                    <option key={cid} value={cid}>
                      {getServiceById(cid)?.name || cid}
                    </option>
                  ))}
                </select>
              </label>

              <Link
                to="/oem/bulk-tickets"
                className="outline-btn b2b-action-btn hidden lg:inline-flex"
              >
                <Upload size={14} aria-hidden="true" />
                Bulk Upload
              </Link>

              <button
                type="button"
                className="btn b2b-action-btn"
                aria-label="Create Ticket"
                onClick={onCreateTicket}
              >
                <Plus size={15} aria-hidden="true" />
                <span className="hidden sm:inline">Create Ticket</span>
              </button>

              <Link
                to="/oem/notifications"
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
                      <span className="dash-role-pill">OEM / Manufacturer</span>
                      <strong className="block text-sm text-ink truncate mt-1">
                        {oem?.companyName || session?.name}
                      </strong>
                    </div>
                    <Link
                      to="/oem/profile"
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
