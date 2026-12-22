import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight,
  Bell,
  Briefcase,
  ChevronDown,
  FileCheck2,
  Headset,
  Home as HomeIcon,
  Inbox,
  LogOut,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  Star,
  UserRound,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react'
import { getServiceById } from '../../data/catalog'
import { DEMO_AUTH_NOTICE } from '../../data/roles'
import { countOpenJobsForProvider } from '../../utils/dispatch'
import { usePlatform } from '../../context/AppContext'
import DemoRoleSwitcher from '../auth/DemoRoleSwitcher'

const PROVIDER_NAV = [
  { to: '/provider', label: 'Overview', Icon: HomeIcon, end: true },
  { to: '/provider/requests', label: 'Job Requests', Icon: Inbox },
  { to: '/provider/jobs', label: 'My Jobs', Icon: Briefcase },
  { to: '/provider/earnings', label: 'Earnings & Payments', Icon: Wallet },
  { to: '/provider/reviews', label: 'Ratings & Reviews', Icon: Star },
  { to: '/provider/skills', label: 'Skills', Icon: Wrench },
  { to: '/provider/areas', label: 'Service Areas', Icon: MapPin },
  { to: '/provider/kyc', label: 'KYC & Documents', Icon: FileCheck2 },
  { to: '/provider/notifications', label: 'Notifications', Icon: Bell },
  { to: '/provider/support', label: 'Support', Icon: Headset },
  { to: '/provider/profile', label: 'My Profile', Icon: UserRound },
]

export default function ProviderLayout({
  provider,
  pendingCount = 0,
  confirmBeforeSwitch = null,
  children,
}) {
  const { state, session, actions, selectors } = usePlatform()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const profileRef = useRef(null)

  const unread = selectors.notificationsForSession(session).filter((n) => !n.read).length
  const isOnline = provider?.availability === 'available'
  const activeNav = PROVIDER_NAV.find((n) =>
    n.end ? location.pathname === n.to : location.pathname.startsWith(n.to),
  )

  useEffect(() => {
    const onDown = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setProfileOpen(false)
        setDrawerOpen(false)
        setSwitcherOpen(false)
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
    navigate('/login')
  }

  function handleToggleAvailability() {
    if (!provider) return
    actions.setProviderAvailability(provider.id, isOnline ? 'offline' : 'available')
  }

  function switchDemoProvider(target) {
    if (target.id !== provider?.id && confirmBeforeSwitch && !confirmBeforeSwitch()) {
      return
    }
    actions.demoLogin('provider', {
      role: 'provider',
      userId: target.id,
      name: target.name,
    })
    setSwitcherOpen(false)
    setProfileOpen(false)
  }

  return (
    <div className="b2b-shell prov-shell">
      <div className="b2b-notice" role="note">
        <ShieldAlert size={14} aria-hidden="true" />
        <span>{DEMO_AUTH_NOTICE}</span>
      </div>

      <div className={'b2b-frame' + (collapsed ? ' is-collapsed' : '')}>
        {/* Desktop Sidebar / Mobile Secondary Drawer */}
        <aside
          className={'b2b-sidebar prov-sidebar' + (drawerOpen ? ' is-open' : '')}
          aria-label="Service provider navigation"
        >
          <div className="b2b-brand-row">
            <Link to="/" className="logo" aria-label="OniT home">
              <img src="/logo.svg" alt="" width="26" height="28" />
              {!collapsed && (
                <span>
                  Oni<span className="text-brand">T</span>
                </span>
              )}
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

          {!collapsed && provider && (
            <div className="b2b-org-card">
              <div className="flex items-center justify-between gap-2">
                <span className="dash-role-pill">Partner (Demo)</span>
                <span className={'prov-dot' + (isOnline ? ' is-online' : '')} aria-hidden="true" />
              </div>
              <strong className="block text-sm text-ink leading-snug mt-1.5">
                {provider.name}
              </strong>
              <small className="text-xs text-muted block mt-0.5">
                {isOnline ? 'Online · accepting jobs' : 'Offline · paused new jobs'}
              </small>
              <button
                type="button"
                className="action text-xs inline-flex items-center gap-1 mt-2"
                onClick={() => setSwitcherOpen(true)}
              >
                <ArrowLeftRight size={12} aria-hidden="true" />
                Switch demo tech
              </button>
            </div>
          )}

          <nav className="b2b-nav">
            {PROVIDER_NAV.map(({ to, label, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                title={collapsed ? label : undefined}
                className={({ isActive }) => 'b2b-nav-link' + (isActive ? ' is-active' : '')}
                onClick={() => setDrawerOpen(false)}
              >
                <Icon size={17} aria-hidden="true" />
                {!collapsed && (
                  <span className="flex items-center justify-between gap-2 flex-1 min-w-0">
                    <span className="truncate">{label}</span>
                    {label === 'Job Requests' && pendingCount > 0 && (
                      <b className="counter" aria-label={pendingCount + ' pending requests'}>
                        {pendingCount}
                      </b>
                    )}
                    {label === 'Notifications' && unread > 0 && (
                      <b className="counter" aria-label={unread + ' unread alerts'}>
                        {unread}
                      </b>
                    )}
                  </span>
                )}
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
            aria-label="Close menu overlay"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        <div className="b2b-main">
          <header className="b2b-topbar prov-topbar">
            <button
              type="button"
              className="dash-menu-btn"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={19} aria-hidden="true" />
            </button>

            <div className="min-w-0 flex items-center gap-2">
              <div className="b2b-breadcrumb hidden md:flex">
                <span className="text-muted">Partner</span>
                <span className="text-muted">/</span>
                <strong className="text-ink truncate">{activeNav?.label || 'Overview'}</strong>
              </div>
              <strong className="text-sm text-ink truncate md:hidden">
                {provider?.name || 'Partner'}
              </strong>
            </div>

            <div className="b2b-topbar-right">
              <button
                type="button"
                role="switch"
                aria-checked={isOnline}
                className={'prov-avail-toggle' + (isOnline ? ' is-online' : '')}
                onClick={handleToggleAvailability}
              >
                <span className="prov-avail-knob" aria-hidden="true" />
                <span>{isOnline ? 'Online' : 'Offline'}</span>
              </button>

              <button
                type="button"
                className="outline-btn b2b-action-btn hidden sm:inline-flex"
                onClick={() => setSwitcherOpen(true)}
              >
                <Users size={14} aria-hidden="true" />
                <span className="hidden lg:inline">Demo Techs</span>
              </button>

              <Link
                to="/provider/notifications"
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
                  aria-label="Provider profile menu"
                  onClick={() => setProfileOpen((v) => !v)}
                >
                  <UserRound size={16} aria-hidden="true" />
                  <ChevronDown size={13} aria-hidden="true" />
                </button>
                {profileOpen && (
                  <div className="profile-dropdown" role="menu">
                    <div className="profile-dropdown-head">
                      <span className="dash-role-pill">Service Provider (Demo)</span>
                      <strong className="block text-sm text-ink leading-snug mt-1">
                        {provider?.name}
                      </strong>
                    </div>
                    <Link
                      to="/provider/profile"
                      role="menuitem"
                      className="profile-dropdown-item"
                      onClick={() => setProfileOpen(false)}
                    >
                      My Profile
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      className="profile-dropdown-item"
                      onClick={() => {
                        setProfileOpen(false)
                        setSwitcherOpen(true)
                      }}
                    >
                      Switch demo technician
                    </button>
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
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="prov-content">{children}</main>
        </div>
      </div>

      {/* Mobile Sticky 5-tab Partner Bottom Navigation */}
      <nav className="cust-bottom-nav" aria-label="Provider mobile navigation">
        <NavLink to="/provider" end className={({ isActive }) => (isActive ? 'active' : '')}>
          <HomeIcon size={20} aria-hidden="true" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/provider/requests" className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="bottom-nav-icon">
            <Inbox size={20} aria-hidden="true" />
            {pendingCount > 0 && <b className="counter bottom-nav-badge">{pendingCount}</b>}
          </span>
          <span>Requests</span>
        </NavLink>
        <NavLink to="/provider/jobs" className={({ isActive }) => (isActive ? 'active' : '')}>
          <Briefcase size={20} aria-hidden="true" />
          <span>My Jobs</span>
        </NavLink>
        <NavLink to="/provider/earnings" className={({ isActive }) => (isActive ? 'active' : '')}>
          <Wallet size={20} aria-hidden="true" />
          <span>Earnings</span>
        </NavLink>
        <NavLink to="/provider/profile" className={({ isActive }) => (isActive ? 'active' : '')}>
          <UserRound size={20} aria-hidden="true" />
          <span>Profile</span>
        </NavLink>
      </nav>

      {/* Demo Provider Switcher Modal / Bottom Sheet */}
      {switcherOpen && (
        <div className="wizard-layer" role="dialog" aria-modal="true" aria-labelledby="prov-switch-title">
          <button
            type="button"
            className="pro-drawer-backdrop"
            aria-label="Close demo technician switcher"
            onClick={() => setSwitcherOpen(false)}
          />
          <div className="wizard-panel" style={{ maxWidth: '580px' }}>
            <div className="wizard-head">
              <div>
                <h2 id="prov-switch-title" className="text-lg">
                  Switch demo technician
                </h2>
                <small className="text-xs text-muted">
                  Simulated demo account switch — shared jobs and bookings remain preserved.
                </small>
              </div>
              <button
                type="button"
                className="close"
                aria-label="Close"
                onClick={() => setSwitcherOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="wizard-body grid gap-2.5">
              {state.serviceProviders.map((tech) => {
                const active = tech.id === provider?.id
                const openCount = countOpenJobsForProvider(tech, state.jobs)
                const pendingAssigned = state.jobs.filter(
                  (j) => j.assignedProviderId === tech.id && j.status === 'assigned',
                ).length
                const inProg = state.jobs.filter(
                  (j) => j.assignedProviderId === tech.id && j.status === 'in_progress',
                ).length
                return (
                  <button
                    key={tech.id}
                    type="button"
                    className={'prov-switch-card' + (active ? ' is-active' : '')}
                    onClick={() => switchDemoProvider(tech)}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={'prov-dot' + (tech.availability === 'available' ? ' is-online' : '')}
                          aria-hidden="true"
                        />
                        <strong className="text-sm text-ink">{tech.name}</strong>
                        {active && <span className="badge badge-completed">Active</span>}
                      </div>
                      <span className="text-xs font-bold text-muted tabular-nums">
                        {openCount}/{tech.maxOpenJobs ?? 4} open · {pendingAssigned} req · {inProg} live
                      </span>
                    </div>
                    <div className="text-xs text-muted mt-1.5 text-left">
                      Skills: {(tech.skills || []).map((id) => getServiceById(id)?.name || id).join(', ')}
                    </div>
                    <div className="text-xs text-muted mt-0.5 text-left tabular-nums">
                      PINs: {(tech.pincodes || []).join(', ')} ·{' '}
                      {tech.availability === 'available' ? 'Online' : 'Offline'}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
