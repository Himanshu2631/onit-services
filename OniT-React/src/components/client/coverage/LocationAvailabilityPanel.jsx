import { useState } from 'react'
import { ArrowRight, CheckCircle2, Clock, MapPin, SearchX } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

const INITIAL_VISIBLE = 5

export default function LocationAvailabilityPanel({
  lookup,
  selectedServiceId = 'all',
  matchingSites = [],
  onRequestService,
  onClearSearch,
  onShowAllServices,
}) {
  const [expanded, setExpanded] = useState(false)
  const [siteChooserForService, setSiteChooserForService] = useState(null)

  if (!lookup || lookup.status === 'empty') {
    return (
      <section className="ccv-explorer-card ccv-avail-card">
        <div className="ccv-state-empty">
          <MapPin size={26} aria-hidden="true" />
          <h3>Select a location</h3>
          <p>Enter a PIN code or pick an area to view eligible professionals and services.</p>
        </div>
      </section>
    )
  }

  if (lookup.status === 'invalid_pin') {
    return (
      <section className="ccv-explorer-card ccv-avail-card" role="status">
        <div className="ccv-state-empty is-warn">
          <MapPin size={26} aria-hidden="true" />
          <h3>Invalid PIN code</h3>
          <p>{lookup.error}</p>
        </div>
      </section>
    )
  }

  if (lookup.status === 'unsupported') {
    return (
      <section className="ccv-explorer-card ccv-avail-card" role="status">
        <div className="ccv-state-empty">
          <SearchX size={26} aria-hidden="true" />
          <h3>Coverage unavailable</h3>
          <p>{lookup.message}</p>
          <button type="button" className="ccv-btn-outline" onClick={onClearSearch}>
            Check another location
          </button>
        </div>
      </section>
    )
  }

  const { entry, status } = lookup

  if (status === 'pending') {
    return (
      <section className="ccv-explorer-card ccv-avail-card" role="status">
        <div className="ccv-avail-head">
          <div>
            <h2 className="ccv-avail-area">{entry.areaName}</h2>
            <p className="ccv-avail-meta tabular-nums">
              {entry.city} · {entry.pincode}
            </p>
          </div>
          <span className="ccv-badge is-pending">Pending</span>
        </div>

        <div className="ccv-pending-banner">
          <Clock size={18} aria-hidden="true" />
          <div>
            <strong>{lookup.message}</strong>
            <p>
              Bookings are not enabled for planned expansion areas yet. Explore active locations
              below to submit service requests.
            </p>
          </div>
        </div>
      </section>
    )
  }

  const serviceRows = lookup.serviceBreakdown || []
  const visibleRows = expanded ? serviceRows : serviceRows.slice(0, INITIAL_VISIBLE)
  const hasMore = serviceRows.length > INITIAL_VISIBLE

  function handleRequestClick(svcRow) {
    if (matchingSites.length > 1) {
      setSiteChooserForService(svcRow)
      return
    }
    const chosenSiteId = matchingSites.length === 1 ? matchingSites[0].id : ''
    onRequestService?.({
      siteId: chosenSiteId,
      pincode: entry.pincode,
      serviceId: svcRow.serviceId,
    })
  }

  return (
    <section className="ccv-explorer-card ccv-avail-card" aria-labelledby="ccv-avail-heading">
      <div className="ccv-avail-head">
        <div>
          <h2 id="ccv-avail-heading" className="ccv-avail-area">
            {entry.areaName}
          </h2>
          <p className="ccv-avail-meta tabular-nums">
            {entry.city} · {entry.pincode}
          </p>
        </div>
        <span className="ccv-badge is-active">
          <CheckCircle2 size={13} aria-hidden="true" />
          <span>Active</span>
        </span>
      </div>

      {/* Two Compact Metrics */}
      <div className="ccv-avail-metrics">
        <div>
          <strong className="tabular-nums">{lookup.eligibleCount ?? 0}</strong>
          <span>Eligible professionals</span>
        </div>
        <div>
          <strong className="tabular-nums">{lookup.mappedCount ?? 0}</strong>
          <span>Mapped services</span>
        </div>
      </div>

      {status === 'service_unavailable' && (
        <div className="ccv-pending-banner" role="status">
          <Clock size={16} aria-hidden="true" />
          <div>
            <strong>{lookup.message}</strong>
            <button type="button" className="ccv-inline-link mt-1" onClick={onShowAllServices}>
              Explore supported services in {entry.areaName}
            </button>
          </div>
        </div>
      )}

      {/* Multiple Sites Sharing PIN Chooser */}
      {siteChooserForService && (
        <div className="ccv-site-chooser" role="dialog" aria-label="Choose business site">
          <p>
            Multiple sites share PIN <strong className="tabular-nums">{entry.pincode}</strong>.
            Choose a site for <strong>{siteChooserForService.name}</strong>:
          </p>
          <div className="ccv-chooser-btns">
            {matchingSites.map((s) => (
              <button
                key={s.id}
                type="button"
                className="ccv-btn-outline is-sm"
                onClick={() => {
                  onRequestService?.({
                    siteId: s.id,
                    pincode: entry.pincode,
                    serviceId: siteChooserForService.serviceId,
                  })
                  setSiteChooserForService(null)
                }}
              >
                {s.name}
              </button>
            ))}
            <button
              type="button"
              className="ccv-inline-link"
              onClick={() => setSiteChooserForService(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Service Availability List */}
      <div className="ccv-svc-section">
        <div className="ccv-svc-head">
          <h3>Service availability</h3>
          <span className="ccv-svc-note">Subject to slot availability</span>
        </div>

        <ul className="ccv-svc-list">
          {visibleRows.map((row) => {
            const isHighlighted =
              selectedServiceId !== 'all' && row.serviceId === selectedServiceId
            return (
              <li
                key={row.serviceId}
                className={'ccv-svc-row' + (isHighlighted ? ' is-highlighted' : '')}
              >
                <span className="ccv-svc-thumb" aria-hidden="true">
                  <ServiceThumbnail
                    serviceId={row.serviceId}
                    size={28}
                    className="ccv-svc-img"
                    fallbackClassName="ccv-svc-fallback"
                  />
                </span>

                <div className="ccv-svc-info">
                  <strong>{row.name}</strong>
                  <span className="tabular-nums">
                    {!row.mapped
                      ? 'Not mapped in this area'
                      : row.eligibleCount > 0
                        ? `${row.eligibleCount} eligible ${row.eligibleCount === 1 ? 'professional' : 'professionals'}`
                        : 'Mapped · No eligible professional right now'}
                  </span>
                </div>

                {row.mapped && row.eligibleCount > 0 ? (
                  <button
                    type="button"
                    className="ccv-req-link"
                    onClick={() => handleRequestClick(row)}
                  >
                    <span>Request</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                ) : (
                  <span className="ccv-unavail-tag">Unavailable</span>
                )}
              </li>
            )
          })}
        </ul>

        {hasMore && (
          <button
            type="button"
            className="ccv-expand-btn"
            onClick={() => setExpanded((v) => !v)}
          >
            <span>{expanded ? 'Show fewer services' : `View all ${serviceRows.length} services`}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  )
}
