import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, Plus, Users, Wrench, X } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function ServiceAvailabilityDrawer({
  location,
  matchingSites = [],
  onClose,
  onRequestService,
}) {
  useEffect(() => {
    if (!location) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [location, onClose])

  if (!location) return null

  const defaultSiteId = matchingSites.length === 1 ? matchingSites[0].id : ''
  const services = Array.isArray(location.serviceBreakdown) ? location.serviceBreakdown : []

  return (
    <div
      className="ccv-drawer-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ccv-drawer-title"
    >
      <button
        type="button"
        className="ccv-drawer-backdrop"
        aria-label="Close service availability drawer"
        onClick={onClose}
      />
      <aside className="ccv-drawer-panel">
        <header className="ccv-drawer-head">
          <div className="min-w-0">
            <h2 id="ccv-drawer-title" className="ccv-drawer-title">
              Service availability
            </h2>
            <p className="ccv-drawer-sub">
              Mapped categories and eligible professionals for this locality.
            </p>
          </div>
          <button
            type="button"
            className="ccv-icon-close"
            aria-label="Close drawer"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="ccv-drawer-body">
          {/* Location summary */}
          <div className="ccv-drawer-loc-card">
            <div className="ccv-drawer-loc-top">
              <div className="min-w-0">
                <strong className="ccv-drawer-loc-name">{location.areaName}</strong>
                <span className="ccv-drawer-loc-meta tabular-nums">
                  <MapPin size={13} aria-hidden="true" />
                  <span>
                    {location.city}, {location.state} · PIN {location.pincode}
                  </span>
                </span>
              </div>
              <span className={'ccv-badge' + (location.active ? ' is-active' : ' is-pending')}>
                {location.active ? 'Active' : 'Coming soon'}
              </span>
            </div>

            {location.active && (
              <div className="ccv-drawer-stats tabular-nums">
                <span>
                  <Users size={14} aria-hidden="true" />
                  <b>{location.eligibleCount ?? 0}</b> eligible{' '}
                  {location.eligibleCount === 1 ? 'professional' : 'professionals'}
                </span>
                <span>
                  <Wrench size={14} aria-hidden="true" />
                  <b>{location.mappedCount}</b> mapped{' '}
                  {location.mappedCount === 1 ? 'service' : 'services'}
                </span>
              </div>
            )}
          </div>

          {!location.active ? (
            <div className="ccv-drawer-pending">
              <strong>Coverage planned</strong>
              <p>
                Service coverage is planned for this area but is currently unavailable. Requests
                cannot be raised for this PIN code yet.
              </p>
            </div>
          ) : (
            <>
              {matchingSites.length === 0 && (
                <div className="ccv-site-hint">
                  <span>No registered business site matches PIN {location.pincode}.</span>
                  <Link to="/client/sites" className="ccv-site-hint-link" onClick={onClose}>
                    Add site
                  </Link>
                </div>
              )}

              <p className="ccv-drawer-note">
                Mapped services reflect PIN-code eligibility; appointment slot confirmation happens
                when raising a request.
              </p>

              <ul className="ccv-drawer-list">
                {services.map((svc) => (
                  <li key={svc.serviceId} className="ccv-drawer-svc-row">
                    <span className="ccv-drawer-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={svc.serviceId}
                        size={40}
                        className="ccv-svc-img"
                        fallbackClassName="ccv-svc-fallback"
                      />
                    </span>

                    <div className="min-w-0 flex-1">
                      <strong className="ccv-drawer-svc-name truncate">{svc.name}</strong>
                      <small className="ccv-drawer-svc-count tabular-nums">
                        {svc.eligibleCount}{' '}
                        {svc.eligibleCount === 1 ? 'eligible professional' : 'eligible professionals'}
                      </small>
                    </div>

                    {svc.available ? (
                      <button
                        type="button"
                        className="ccv-drawer-req-btn"
                        onClick={() => {
                          onClose?.()
                          onRequestService?.({
                            siteId: defaultSiteId,
                            pincode: location.pincode,
                            serviceId: svc.serviceId,
                          })
                        }}
                      >
                        <span>Request</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="ccv-unavail-pill">No pros online</span>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {location.active && (
          <footer className="ccv-drawer-foot">
            <button
              type="button"
              className="btn w-full"
              onClick={() => {
                onClose?.()
                onRequestService?.({
                  siteId: defaultSiteId,
                  pincode: location.pincode,
                  serviceId: '',
                })
              }}
            >
              <Plus size={15} aria-hidden="true" />
              <span>Create request for {location.areaName}</span>
            </button>
          </footer>
        )}
      </aside>
    </div>
  )
}
