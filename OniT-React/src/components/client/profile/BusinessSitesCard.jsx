import { Link } from 'react-router-dom'
import { ArrowRight, ChevronRight, MapPin } from 'lucide-react'

export default function BusinessSitesCard({ activeSites = [], defaultSiteId }) {
  const visibleSites = activeSites.slice(0, 3)

  return (
    <section className="cp-card" aria-labelledby="cp-sites-heading">
      <div className="cp-card-head">
        <div className="cp-card-title-wrap">
          <span className="cp-card-icon" aria-hidden="true">
            <MapPin size={18} strokeWidth={2} />
          </span>
          <h2 id="cp-sites-heading" className="cp-card-title">
            Business sites
          </h2>
          <span className="cp-count-pill tabular-nums">{activeSites.length}</span>
        </div>
      </div>

      {visibleSites.length === 0 ? (
        <p className="cp-sites-empty">No active business sites added yet.</p>
      ) : (
        <div className="cp-sites-list">
          {visibleSites.map((site) => {
            const isDefault = site.id === defaultSiteId || (!defaultSiteId && site.isDefault)
            return (
              <Link
                key={site.id}
                to="/client/sites"
                className="cp-site-row"
              >
                <span className="cp-site-icon" aria-hidden="true">
                  <MapPin size={15} />
                </span>
                <span className="cp-site-body">
                  <strong className="cp-site-name">{site.name}</strong>
                  <span className="cp-site-meta tabular-nums">
                    {[site.city, site.pincode].filter(Boolean).join(' · ')}
                  </span>
                </span>
                {isDefault && <span className="cp-default-badge">Default</span>}
                <ChevronRight size={16} className="cp-site-chev" aria-hidden="true" />
              </Link>
            )
          })}
        </div>
      )}

      <div className="cp-sites-foot">
        <Link to="/client/sites" className="cp-manage-sites-link">
          <span>Manage sites</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
