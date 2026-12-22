import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { LogOut, Menu, ShieldAlert, X, Bell, Home as HomeIcon } from 'lucide-react'
import { DEMO_AUTH_NOTICE, ROLE_DEFINITIONS } from '../../data/roles'
import { usePlatform } from '../../context/AppContext'
import OniTLogo from '../common/OniTLogo'

export default function DashboardShell({ role, children }) {
  const { session, actions, selectors } = usePlatform()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const def = ROLE_DEFINITIONS[role]
  const unread = selectors.notificationsForSession(session).filter((n) => !n.read).length

  function handleLogout() {
    actions.demoLogout()
  }

  return (
    <div className="dash-shell">
      <div className="dash-notice" role="note">
        <ShieldAlert size={16} aria-hidden="true" />
        <span>{DEMO_AUTH_NOTICE}</span>
      </div>

      <div className="dash-frame">
        <aside className={'dash-sidebar' + (drawerOpen ? ' is-open' : '')} aria-label={def.label + ' navigation'}>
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

          <div className="dash-identity">
            <span className="dash-role-pill">{def.label}</span>
            <strong className="block text-sm text-ink truncate mt-1.5">
              {session?.name || def.label}
            </strong>
            <small className="text-xs text-muted truncate">ID · {session?.userId}</small>
          </div>

          <nav className="dash-nav">
            {def.nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => 'dash-nav-link' + (isActive ? ' is-active' : '')}
                onClick={() => setDrawerOpen(false)}
              >
                <span>{item.label}</span>
                {item.label === 'Notifications' && unread > 0 && (
                  <b className="counter" aria-label={unread + ' unread notifications'}>
                    {unread}
                  </b>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="dash-sidebar-footer">
            <Link to="/" className="dash-nav-link" onClick={() => setDrawerOpen(false)}>
              <HomeIcon size={16} aria-hidden="true" />
              <span>Public site</span>
            </Link>
            <button type="button" className="dash-nav-link dash-logout" onClick={handleLogout}>
              <LogOut size={16} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {drawerOpen && (
          <button
            type="button"
            className="dash-backdrop"
            aria-label="Close navigation overlay"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        <div className="dash-main">
          <header className="dash-topbar">
            <button
              type="button"
              className="dash-menu-btn"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <div className="min-w-0 flex-1">
              <strong className="text-ink text-base block truncate">{def.label} Workspace</strong>
              <small className="truncate">Shared prototype state · derived live metrics</small>
            </div>
            <Link
              to={def.basePath + '/notifications'}
              className="help relative"
              aria-label={'Notifications (' + unread + ' unread)'}
            >
              <Bell size={18} aria-hidden="true" />
              {unread > 0 && <b className="counter bottom-nav-badge">{unread}</b>}
            </Link>
          </header>

          <main className="dash-content">{children}</main>
        </div>
      </div>
    </div>
  )
}
