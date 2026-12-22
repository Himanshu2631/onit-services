import { AlertCircle, ArrowRight, Clock, MapPin, SearchX, Users } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function ProductAvailabilityPanel({
  lookup,
  onCheckAnother,
  onOpenTechnicians,
  onCreateTicket,
  onSelectAnotherModel,
}) {
  if (!lookup || lookup.status === 'empty' || lookup.status === 'invalid_pin') {
    return (
      <section className="ocv-card ocv-avail-card" aria-label="Selected location details">
        <div className="ocv-empty-state">
          <span className="ocv-empty-icon" aria-hidden="true">
            <MapPin size={22} />
          </span>
          <h3>Select a location to check coverage</h3>
          <p>
            Search by 6-digit PIN code or click any area chip or location card to inspect OEM
            product support and eligible technicians.
          </p>
        </div>
      </section>
    )
  }

  if (lookup.status === 'unsupported_pin') {
    return (
      <section className="ocv-card ocv-avail-card" aria-label="Coverage result">
        <div className="ocv-empty-state is-muted">
          <span className="ocv-empty-icon" aria-hidden="true">
            <SearchX size={22} />
          </span>
          <h3>Service coverage is unavailable for this PIN code.</h3>
          <p>
            {lookup.pincode
              ? `PIN ${lookup.pincode} is not currently mapped in the active OniT network.`
              : 'Try searching an active Delhi NCR area such as Indirapuram, Noida Sector 62 or Vaishali.'}
          </p>
          <button type="button" className="ocv-btn-outline" onClick={onCheckAnother}>
            Check another location
          </button>
        </div>
      </section>
    )
  }

  if (lookup.status === 'pending') {
    return (
      <section className="ocv-card ocv-avail-card" aria-label="Pending coverage result">
        <div className="ocv-loc-head">
          <div>
            <h3>{lookup.entry.areaName}</h3>
            <p className="tabular-nums">
              {lookup.entry.city} · {lookup.entry.pincode}
            </p>
          </div>
          <span className="ocv-status-pill is-pending">
            <Clock size={12} aria-hidden="true" />
            <span>Pending</span>
          </span>
        </div>

        <div className="ocv-alert-box is-amber" role="status">
          <Clock size={16} aria-hidden="true" />
          <div>
            <strong>Service coverage is currently pending in this area.</strong>
            <p>
              This location is in the planned expansion roadmap. Service tickets cannot be
              created here yet.
            </p>
          </div>
        </div>

        <button type="button" className="ocv-btn-outline" onClick={onCheckAnother}>
          Check another location
        </button>
      </section>
    )
  }

  const { entry, uniqueEligibleCount, supportedCategoryCount, categoryBreakdown = [] } = lookup
  const isProductUnsupported = lookup.status === 'product_unsupported'
  const isNoPros = lookup.status === 'no_technicians'

  return (
    <section className="ocv-card ocv-avail-card" aria-label="Selected location details">
      <div className="ocv-loc-head">
        <div>
          <h3>{entry.areaName}</h3>
          <p className="tabular-nums">
            {entry.city} · {entry.pincode}
          </p>
        </div>
        <span className="ocv-status-pill is-active">Active</span>
      </div>

      {/* Two Compact Metrics */}
      <div className="ocv-metrics-pair">
        <div className="ocv-metric-tile">
          <span className="ocv-metric-label">Eligible technicians</span>
          <strong className="ocv-metric-val tabular-nums">{uniqueEligibleCount}</strong>
          <small>Unique · category-level</small>
        </div>
        <div className="ocv-metric-tile">
          <span className="ocv-metric-label">Supported categories</span>
          <strong className="ocv-metric-val tabular-nums">{supportedCategoryCount}</strong>
          <small>Registered OEM categories</small>
        </div>
      </div>

      {isProductUnsupported && (
        <div className="ocv-alert-box is-amber" role="status">
          <AlertCircle size={16} aria-hidden="true" />
          <div>
            <strong>{lookup.message}</strong>
            <button
              type="button"
              className="ocv-inline-link"
              onClick={onSelectAnotherModel}
            >
              Show all product models
            </button>
          </div>
        </div>
      )}

      {isNoPros && (
        <div className="ocv-alert-box is-muted" role="status">
          <AlertCircle size={16} aria-hidden="true" />
          <div>
            <strong>No eligible technicians were found for this selection.</strong>
            <p>
              Eligibility reflects category skills, active PIN coverage and availability — not
              live appointment slots.
            </p>
          </div>
        </div>
      )}

      <div className="ocv-divider" />

      <div className="ocv-avail-head">
        <h4>Product service availability</h4>
        {uniqueEligibleCount > 0 && (
          <button
            type="button"
            className="ocv-text-cta"
            onClick={() => onOpenTechnicians(lookup)}
          >
            <Users size={13} aria-hidden="true" />
            <span>View eligible technicians</span>
            <ArrowRight size={13} aria-hidden="true" />
          </button>
        )}
      </div>

      <ul className="ocv-cat-list" aria-label="Product category availability">
        {categoryBreakdown.map((cat) => {
          const canBook = cat.mapped && cat.eligibleCount > 0
          return (
            <li
              key={cat.serviceId}
              className={'ocv-cat-row' + (cat.isFocused ? ' is-focused' : '')}
            >
              <span className="ocv-cat-thumb" aria-hidden="true">
                <ServiceThumbnail
                  serviceId={cat.serviceId}
                  size={28}
                  className="ocv-cat-img"
                  fallbackClassName="ocv-cat-fallback"
                />
              </span>
              <div className="ocv-cat-info">
                <strong>{cat.name}</strong>
                <small className="tabular-nums">
                  {cat.mapped
                    ? `${cat.eligibleCount} eligible ${cat.eligibleCount === 1 ? 'technician' : 'technicians'} (category skill)`
                    : 'Not supported in this area'}
                </small>
              </div>
              {canBook && (
                <button
                  type="button"
                  className="ocv-row-book-btn"
                  onClick={() =>
                    onCreateTicket({
                      pincode: entry.pincode,
                      productId:
                        lookup.selectedModel?.serviceId === cat.serviceId
                          ? lookup.selectedModel.id
                          : cat.models?.[0]?.id || '',
                    })
                  }
                >
                  <span>Create ticket</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              )}
            </li>
          )
        })}
      </ul>

      <p className="ocv-honesty-note">
        Unique technician total avoids double-counting multi-skill professionals. Category
        counts may overlap. Eligibility does not guarantee immediate appointment slots.
      </p>
    </section>
  )
}
