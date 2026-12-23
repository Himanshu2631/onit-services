import { Link } from 'react-router-dom'
import { Download, LogOut } from 'lucide-react'
import { usePwa } from '../../context/PwaContext'
import './dashboardProfileDropdown.css'

export default function DashboardProfileDropdown({
  roleLabel,
  name,
  profileTo,
  profileLabel,
  ProfileIcon,
  onClose,
  onLogout,
}) {
  const { canShowInstallEntry, installLabel, promptInstall } = usePwa()

  return (
    <div className="dpd-menu" role="menu">
      <div className="dpd-head">
        <span className="dash-role-pill">{roleLabel}</span>
        {name && <strong className="dpd-name">{name}</strong>}
      </div>

      <hr className="dpd-divider" />

      <div className="dpd-group">
        <Link
          to={profileTo}
          role="menuitem"
          className="dpd-item"
          onClick={onClose}
        >
          <ProfileIcon size={18} strokeWidth={2} aria-hidden="true" />
          <span className="dpd-item-label">{profileLabel}</span>
        </Link>

        {canShowInstallEntry && (
          <button
            type="button"
            role="menuitem"
            className="dpd-item"
            onClick={() => {
              onClose()
              promptInstall()
            }}
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            <span className="dpd-item-label">{installLabel}</span>
          </button>
        )}
      </div>

      <hr className="dpd-divider" />

      <button
        type="button"
        role="menuitem"
        className="dpd-item is-danger"
        onClick={onLogout}
      >
        <LogOut size={18} strokeWidth={2} aria-hidden="true" />
        <span className="dpd-item-label">Sign Out</span>
      </button>
    </div>
  )
}
