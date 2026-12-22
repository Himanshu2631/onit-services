import { useEffect, useId, useRef } from 'react'
import { MapPin, Plus, Users, Wrench, X } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function OemServiceAvailabilityDrawer({
  location,
  selectedModel = null,
  selectedServiceType = 'all',
  onClose,
  onCreateTicket,
  onViewTechnicians,
}) {
  const titleId = useId()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!location) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [location, onClose])

  if (!location) return null

  const lookup = location.lookup || {}
  const categories = Array.isArray(lookup.categoryBreakdown) ? lookup.categoryBreakdown : []
  const eligibleCount = lookup.uniqueEligibleCount ?? location.eligibleCount ?? 0
  const supportedCount = lookup.supportedCategoryCount ?? location.supportedCategoryCount ?? 0

  return (
    <div className="ocv-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="ocv-drawer-backdrop"
        aria-label="Close product service availability"
        onClick={onClose}
      />
      <aside className="ocv-drawer-panel ocv-avail-drawer">
        <header className="ocv-drawer-head">
          <div className="min-w-0">
            <h2 id={titleId} className="ocv-drawer-title">
              Product service availability
            </h2>
            <p className="ocv-drawer-sub tabular-nums">
              {location.areaName} · PIN {location.pincode}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="ocv-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="ocv-drawer-body">
          {/* Location Summary Card */}
          <div className="ocv-avail-loc-card">
            <div className="ocv-avail-loc-top">
              <div className="min-w-0">
                <strong className="ocv-avail-loc-name">{location.areaName}</strong>
                <span className="ocv-avail-loc-meta tabular-nums">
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
              <div className="ocv-avail-stats tabular-nums">
                <span>
                  <Users size={14} aria-hidden="true" />
                  <b>{eligibleCount}</b> eligible {eligibleCount === 1 ? 'technician' : 'technicians'}
                </span>
                <span>
                  <Wrench size={14} aria-hidden="true" />
                  <b>{supportedCount}</b> supported{' '}
                  {supportedCount === 1 ? 'category' : 'categories'}
                </span>
              </div>
            )}

            {(selectedModel || selectedServiceType !== 'all') && (
              <div className="ocv-avail-filter-tags">
                {selectedModel && (
                  <span className="ocv-skill-chip">
                    Model: {selectedModel.sku || selectedModel.name}
                  </span>
                )}
                {selectedServiceType !== 'all' && (
                  <span className="ocv-skill-chip">Service: {selectedServiceType}</span>
                )}
              </div>
            )}
          </div>

          {!location.active ? (
            <div className="ocv-avail-pending">
              <strong>Coverage not yet available</strong>
              <p>
                Product service coverage is planned for this area but is currently unavailable.
                Tickets cannot be created for this location yet.
              </p>
            </div>
          ) : (
            <>
              <p className="ocv-privacy-note">
                Counts reflect unique category-eligible technicians in this PIN code. Technician
                eligibility is subject to appointment availability. Contact details are hidden.
              </p>

              <ul className="ocv-avail-cat-list">
                {categories.map((cat) => {
                  const defaultProduct = cat.models?.[0] || null
                  const canCreate = cat.mapped && cat.eligibleCount > 0
                  return (
                    <li key={cat.serviceId} className="ocv-avail-cat-row">
                      <span className="ocv-avail-thumb" aria-hidden="true">
                        <ServiceThumbnail
                          serviceId={cat.serviceId}
                          size={40}
                          className="ocv-avail-img"
                          fallbackClassName="ocv-avail-fallback"
                        />
                      </span>

                      <div className="min-w-0 flex-1">
                        <strong className="ocv-avail-cat-name truncate">{cat.name}</strong>
                        <small className="ocv-avail-cat-count tabular-nums">
                          {cat.mapped
                            ? `${cat.eligibleCount} eligible ${cat.eligibleCount === 1 ? 'technician' : 'technicians'}`
                            : 'Not mapped in this PIN'}
                        </small>
                      </div>

                      {canCreate ? (
                        <button
                          type="button"
                          className="ocv-avail-req-btn"
                          onClick={() => {
                            onClose?.()
                            onCreateTicket?.({
                              pincode: location.pincode,
                              productId:
                                selectedModel && selectedModel.serviceId === cat.serviceId
                                  ? selectedModel.id
                                  : defaultProduct?.id || '',
                              serviceType:
                                selectedServiceType !== 'all' ? selectedServiceType : '',
                            })
                          }}
                        >
                          <Plus size={13} aria-hidden="true" />
                          <span>Create ticket</span>
                        </button>
                      ) : (
                        <span className="ocv-avail-na">
                          {cat.mapped ? 'No pros online' : 'Unsupported'}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>

              {eligibleCount > 0 && (
                <button
                  type="button"
                  className="outline-btn w-full"
                  onClick={() => onViewTechnicians?.(location)}
                >
                  <Users size={15} aria-hidden="true" />
                  <span>View eligible technicians ({eligibleCount})</span>
                </button>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
