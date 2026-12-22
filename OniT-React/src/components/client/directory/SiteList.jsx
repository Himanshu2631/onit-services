import { useEffect, useRef, useState } from 'react'
import { Building2, MoreVertical } from 'lucide-react'
import { computeSiteJobStats } from '../../../utils/corporateDirectory'

export default function SiteList({
  sites = [],
  jobs = [],
  onSelectSite,
  onEditSite,
  onSetDefault,
  onCheckCoverage,
  onRequestArchive,
  onRestoreSite,
}) {
  const [openMenuId, setOpenMenuId] = useState('')
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!openMenuId) return undefined
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpenMenuId('')
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenMenuId('')
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [openMenuId])

  return (
    <div className="cd-table-card" ref={wrapRef}>
      <table className="cd-table">
        <thead>
          <tr>
            <th scope="col">Site name</th>
            <th scope="col">City / PIN</th>
            <th scope="col">Contact</th>
            <th scope="col" className="is-num">Active</th>
            <th scope="col" className="is-num">Completed</th>
            <th scope="col">Status</th>
            <th scope="col" className="is-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sites.map((site) => {
            const stats = computeSiteJobStats(site, jobs)
            const menuOpen = openMenuId === site.id
            return (
              <tr
                key={site.id}
                className="cd-table-row"
                onClick={(e) => onSelectSite(site, e.currentTarget)}
              >
                <td>
                  <div className="cd-tbl-primary">
                    <span className="cd-site-icon is-sm" aria-hidden="true">
                      <Building2 size={15} />
                    </span>
                    <div className="min-w-0">
                      <strong>{site.name}</strong>
                      {site.isDefault && !site.archived && (
                        <span className="cd-default-badge ml-1.5">Default</span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="tabular-nums">
                  {[site.city, site.pincode].filter(Boolean).join(' · ')}
                </td>
                <td>{site.contactName || '—'}</td>
                <td className="is-num tabular-nums font-semibold">{stats.active}</td>
                <td className="is-num tabular-nums">{stats.completed}</td>
                <td>
                  {site.archived ? (
                    <span className="cd-archived-badge">Archived</span>
                  ) : (
                    <span className="cd-active-pill">Active</span>
                  )}
                </td>
                <td className="is-right" onClick={(e) => e.stopPropagation()}>
                  <div className="cd-menu-wrap is-inline">
                    <button
                      type="button"
                      className="cd-menu-btn"
                      aria-label={`More actions for ${site.name}`}
                      aria-expanded={menuOpen}
                      onClick={() => setOpenMenuId((prev) => (prev === site.id ? '' : site.id))}
                    >
                      <MoreVertical size={16} aria-hidden="true" />
                    </button>
                    {menuOpen && (
                      <div className="cd-menu-popover" role="menu">
                        <button type="button" role="menuitem" onClick={() => { setOpenMenuId(''); onSelectSite(site) }}>
                          View details
                        </button>
                        <button type="button" role="menuitem" onClick={() => { setOpenMenuId(''); onEditSite(site) }}>
                          Edit site
                        </button>
                        {!site.archived && !site.isDefault && (
                          <button type="button" role="menuitem" onClick={() => { setOpenMenuId(''); onSetDefault(site) }}>
                            Set as default
                          </button>
                        )}
                        <button type="button" role="menuitem" onClick={() => { setOpenMenuId(''); onCheckCoverage(site) }}>
                          Check coverage
                        </button>
                        {site.archived ? (
                          <button type="button" role="menuitem" onClick={() => { setOpenMenuId(''); onRestoreSite(site) }}>
                            Restore site
                          </button>
                        ) : (
                          <button type="button" role="menuitem" className="is-danger" onClick={() => { setOpenMenuId(''); onRequestArchive(site) }}>
                            Archive site
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {/* Mobile Stacked Rows */}
      <div className="cd-mobile-list">
        {sites.map((site) => {
          const stats = computeSiteJobStats(site, jobs)
          return (
            <button
              key={site.id}
              type="button"
              className="cd-mob-row"
              onClick={(e) => onSelectSite(site, e.currentTarget)}
            >
              <div className="cd-mob-top">
                <strong>{site.name}</strong>
                {site.archived ? (
                  <span className="cd-archived-badge">Archived</span>
                ) : site.isDefault ? (
                  <span className="cd-default-badge">Default</span>
                ) : null}
              </div>
              <span className="cd-mob-sub tabular-nums">
                {[site.city, site.pincode].filter(Boolean).join(' · ')}
                {site.contactName ? ` · ${site.contactName}` : ''}
              </span>
              <span className="cd-mob-stats tabular-nums">
                <span>Active: <b>{stats.active}</b></span>
                <span>Completed: <b>{stats.completed}</b></span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
