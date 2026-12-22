import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Building2, MapPin, MoreVertical, Plus } from 'lucide-react'
import { computeSiteJobStats, getPersonInitials } from '../../../utils/corporateDirectory'

export default function SiteGrid({
  sites = [],
  jobs = [],
  onSelectSite,
  onEditSite,
  onSetDefault,
  onCheckCoverage,
  onRequestArchive,
  onRestoreSite,
  onViewRequests,
  onNewRequest,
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
    <div className="cd-site-grid" ref={wrapRef}>
      {sites.map((site) => {
        const stats = computeSiteJobStats(site, jobs)
        const menuOpen = openMenuId === site.id

        return (
          <article
            key={site.id}
            className={
              'cd-site-card' +
              (site.isDefault && !site.archived ? ' is-default' : '') +
              (site.archived ? ' is-archived' : '')
            }
            onClick={(e) => onSelectSite(site, e.currentTarget)}
          >
            {/* Top Row */}
            <div className="cd-site-top">
              <div className="cd-site-id">
                <span className="cd-site-icon" aria-hidden="true">
                  <Building2 size={18} strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <h3 className="cd-site-name">{site.name}</h3>
                  <div className="cd-site-badges">
                    {site.isDefault && !site.archived && (
                      <span className="cd-default-badge">Default</span>
                    )}
                    {site.archived && <span className="cd-archived-badge">Archived</span>}
                  </div>
                </div>
              </div>

              <div className="cd-menu-wrap" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="cd-menu-btn"
                  aria-label={`More actions for ${site.name}`}
                  aria-expanded={menuOpen}
                  onClick={() => setOpenMenuId((prev) => (prev === site.id ? '' : site.id))}
                >
                  <MoreVertical size={17} aria-hidden="true" />
                </button>
                {menuOpen && (
                  <div className="cd-menu-popover" role="menu">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpenMenuId('')
                        onSelectSite(site)
                      }}
                    >
                      View site details
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpenMenuId('')
                        onEditSite(site)
                      }}
                    >
                      Edit site
                    </button>
                    {!site.archived && !site.isDefault && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenuId('')
                          onSetDefault(site)
                        }}
                      >
                        Set as default
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpenMenuId('')
                        onCheckCoverage(site)
                      }}
                    >
                      Check service coverage
                    </button>
                    {site.archived ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenuId('')
                          onRestoreSite(site)
                        }}
                      >
                        Restore site
                      </button>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        className="is-danger"
                        onClick={() => {
                          setOpenMenuId('')
                          onRequestArchive(site)
                        }}
                      >
                        Archive site
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Location Details */}
            <div className="cd-site-loc">
              <MapPin size={15} className="cd-loc-icon" aria-hidden="true" />
              <div className="min-w-0">
                <span className="cd-city-pin tabular-nums">
                  {[site.city, site.pincode].filter(Boolean).join(' · ')}
                </span>
                <p className="cd-site-addr">{site.address}</p>
              </div>
            </div>

            {/* Site Contact */}
            <div className="cd-contact-row">
              {site.contactName ? (
                <>
                  <span className="cd-avatar" aria-hidden="true">
                    {getPersonInitials(site.contactName)}
                  </span>
                  <div className="min-w-0">
                    <strong className="cd-contact-name">{site.contactName}</strong>
                    <span className="cd-contact-label">Site contact</span>
                  </div>
                </>
              ) : (
                <span className="cd-contact-empty">No site contact listed</span>
              )}
            </div>

            {/* Service Statistics */}
            <div className="cd-site-stats" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="cd-mini-stat"
                onClick={() => onViewRequests(site.id)}
              >
                <strong className="tabular-nums">{stats.active}</strong>
                <span>Active requests</span>
              </button>
              <button
                type="button"
                className="cd-mini-stat"
                onClick={() => onViewRequests(site.id)}
              >
                <strong className="tabular-nums">{stats.completed}</strong>
                <span>Completed</span>
              </button>
            </div>

            {/* Bottom Actions */}
            <div className="cd-site-foot" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="cd-foot-link"
                onClick={() => onViewRequests(site.id)}
              >
                <span>View requests</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>

              {!site.archived && (
                <button
                  type="button"
                  className="cd-foot-btn"
                  onClick={() => onNewRequest(site.id)}
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>New request</span>
                </button>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}
