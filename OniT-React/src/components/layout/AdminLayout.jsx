import { useMemo, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Factory,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Star,
  Users,
  Wallet,
  Wrench,
  X,
  Sliders,
} from 'lucide-react'
import { usePlatform } from '../../context/AppContext'
import { ADMIN_ROLE_PROFILES, computeNeedsAttention } from '../../utils/adminConfig'
import OniTLogo from '../common/OniTLogo'

const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/activity', label: 'Activity Log', icon: Activity },
    ],
  },
  {
    label: 'OPERATIONS',
    items: [
      { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
      { to: '/admin/providers', label: 'Technician Management', icon: Wrench },
      { to: '/admin/services', label: 'Services', icon: Sliders },
      { to: '/admin/complaints', label: 'Complaints', icon: AlertTriangle },
    ],
  },
  {
    label: 'BUSINESS NETWORK',
    items: [
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/clients', label: 'Corporate Clients', icon: Building2 },
      { to: '/admin/oems', label: 'OEMs & Manufacturers', icon: Factory },
    ],
  },
  {
    label: 'QUALITY AND FINANCE',
    items: [
      { to: '/admin/reviews', label: 'Reviews', icon: Star },
      { to: '/admin/payments', label: 'Payments', icon: Wallet },
      { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    ],
  },
  {
    label: 'SYSTEM',
    items: [{ to: '/admin/settings', label: 'Settings', icon: Settings }],
  },
]

const FLAT_LABELS = NAV_GROUPS.flatMap((g) => g.items)

export default function AdminLayout({ children }) {
  const { state, session, actions } = usePlatform()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [globalQuery, setGlobalQuery] = useState('')

  const alerts = useMemo(() => computeNeedsAttention(state), [state])
  const alertTotal = alerts.reduce((s, a) => s + a.count, 0)
  const activeProfile =
    ADMIN_ROLE_PROFILES.find((p) => p.id === (state.adminRoleProfile || 'super_admin')) ||
    ADMIN_ROLE_PROFILES[0]

  const activeNav = FLAT_LABELS.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
  )

  function handleLogout() {
    actions.demoLogout({ redirectTo: '/admin/login' })
  }

  function handleGlobalSearch(e) {
    e.preventDefault()
    const q = globalQuery.trim()
    navigate(q ? `/admin/bookings?q=${encodeURIComponent(q)}` : '/admin/bookings')
    setMobileOpen(false)
  }

  return (
    <div className={'adm-shell' + (collapsed ? ' is-collapsed' : '')}>
      {/* Sidebar */}
      <aside
        className={'adm-sidebar' + (mobileOpen ? ' is-open' : '')}
        aria-label="Administration navigation"
      >
        <div className="adm-sidebar-head">
          <Link
            to="/admin"
            className="adm-brand"
            aria-label="OniT Admin Console"
            onClick={() => setMobileOpen(false)}
          >
            <OniTLogo
              variant="dark"
              size={collapsed ? 'compact' : 'dashboard'}
              alt=""
            />
            {!collapsed && (
              <span className="adm-brand-text">
                <small>Admin Console</small>
              </span>
            )}
          </Link>
          <button
            type="button"
            className="adm-collapse-btn"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((v) => !v)}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
          <button
            type="button"
            className="adm-mobile-close"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="adm-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="adm-nav-group">
              {!collapsed && <div className="adm-nav-label">{group.label}</div>}
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) => 'adm-nav-link' + (isActive ? ' is-active' : '')}
                    onClick={() => setMobileOpen(false)}
                  >
                    <Icon size={17} strokeWidth={1.9} className="shrink-0" aria-hidden="true" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="adm-sidebar-foot">
          <button type="button" className="adm-nav-link adm-signout" onClick={handleLogout}>
            <LogOut size={17} strokeWidth={1.9} className="shrink-0" aria-hidden="true" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          className="adm-backdrop"
          aria-label="Close navigation overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-menu-btn"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            <nav className="adm-breadcrumb" aria-label="Breadcrumb">
              <Link to="/admin">Admin</Link>
              {activeNav && activeNav.to !== '/admin' && (
                <>
                  <span aria-hidden="true">/</span>
                  <strong>{activeNav.label}</strong>
                </>
              )}
              {(!activeNav || activeNav.to === '/admin') && (
                <>
                  <span aria-hidden="true">/</span>
                  <strong>Dashboard</strong>
                </>
              )}
            </nav>
          </div>

          <form className="adm-global-search" onSubmit={handleGlobalSearch} role="search">
            <Search size={15} className="text-muted shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={globalQuery}
              placeholder="Search tickets, IDs, services…"
              aria-label="Global admin search"
              onChange={(e) => setGlobalQuery(e.target.value)}
            />
          </form>

          <div className="adm-topbar-right">
            <span className="adm-sim-pill">Simulation Mode</span>

            <Link
              to="/admin/activity"
              className="adm-icon-btn"
              aria-label={`${alertTotal} items need attention`}
              title="View activity & alerts"
            >
              <Bell size={17} aria-hidden="true" />
              {alertTotal > 0 && <b className="adm-notif-dot" aria-hidden="true" />}
            </Link>

            <Link to="/" className="adm-website-link">
              <span>View Website</span>
              <ExternalLink size={13} aria-hidden="true" />
            </Link>

            <div className="adm-profile-wrap">
              <button
                type="button"
                className="adm-profile-btn"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
              >
                <span className="adm-avatar" aria-hidden="true">
                  AR
                </span>
                <span className="adm-profile-meta">
                  <strong>{session?.name?.split('(')[0]?.trim() || 'Demo Admin'}</strong>
                  <small>{activeProfile.label}</small>
                </span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>

              {menuOpen && (
                <div className="adm-profile-menu" role="menu">
                  <Link
                    to="/admin/settings"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Settings size={15} aria-hidden="true" />
                    Settings &amp; permissions
                  </Link>
                  <Link to="/customer" role="menuitem" onClick={() => setMenuOpen(false)}>
                    <Users size={15} aria-hidden="true" />
                    Switch to public site
                  </Link>
                  <button type="button" role="menuitem" onClick={handleLogout}>
                    <LogOut size={15} aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="adm-content">{children}</main>
      </div>
    </div>
  )
}
