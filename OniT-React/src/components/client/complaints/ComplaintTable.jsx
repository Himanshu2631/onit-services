import { ArrowRight, Check, Search } from 'lucide-react'
import { formatShortDate } from '../../../utils/corporateComplaints'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export function ComplaintStatusBadge({ statusMeta }) {
  const key = statusMeta?.key || 'open'
  const label = statusMeta?.label || 'Open'
  return (
    <span className={`cc-status-badge is-${statusMeta?.tone || 'open'}`}>
      {key === 'open' && <span className="cc-status-dot" aria-hidden="true" />}
      {key === 'investigating' && <Search size={12} strokeWidth={2.4} aria-hidden="true" />}
      {key === 'resolved' && <Check size={12} strokeWidth={2.8} aria-hidden="true" />}
      <span>{label}</span>
    </span>
  )
}

export default function ComplaintTable({
  complaints = [],
  hasTimestamps = true,
  onSelectComplaint,
}) {
  return (
    <section className="cc-list-section" aria-labelledby="cc-history-heading">
      <div className="cc-list-head">
        <h2 id="cc-history-heading" className="cc-section-title">
          Complaint history
        </h2>
      </div>

      <div className="cc-table-card">
        {/* Desktop Table */}
        <table className="cc-table">
          <thead>
            <tr>
              <th scope="col">Complaint</th>
              <th scope="col">Related service</th>
              <th scope="col">Business site</th>
              {hasTimestamps && <th scope="col">Date raised</th>}
              <th scope="col">Status</th>
              <th scope="col" className="is-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {complaints.map((cmp) => (
              <tr
                key={cmp.id}
                className="cc-table-row"
                onClick={(e) => onSelectComplaint(cmp, e.currentTarget)}
              >
                <td className="cc-col-complaint">
                  <strong className="cc-cmp-ref tabular-nums">{cmp.refLabel}</strong>
                  <span className="cc-cmp-cat">{cmp.category}</span>
                  <p className="cc-cmp-desc">{cmp.description}</p>
                </td>
                <td>
                  <div className="cc-svc-cell">
                    {cmp.serviceId ? (
                      <span className="cc-svc-thumb" aria-hidden="true">
                        <ServiceThumbnail
                          serviceId={cmp.serviceId}
                          size={30}
                          className="cc-svc-img"
                          fallbackClassName="cc-svc-fallback"
                        />
                      </span>
                    ) : null}
                    <div className="min-w-0">
                      <strong className="cc-svc-name">{cmp.serviceName || '—'}</strong>
                      {cmp.jobRef && <small className="tabular-nums">#{cmp.jobRef}</small>}
                    </div>
                  </div>
                </td>
                <td className="cc-site-cell">{cmp.siteName || '—'}</td>
                {hasTimestamps && (
                  <td className="tabular-nums cc-date-cell">
                    {formatShortDate(cmp.createdAt) || '—'}
                  </td>
                )}
                <td>
                  <ComplaintStatusBadge statusMeta={cmp.statusMeta} />
                </td>
                <td className="is-right">
                  <button
                    type="button"
                    className="cc-view-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectComplaint(cmp, e.currentTarget)
                    }}
                  >
                    <span>View details</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Mobile Stacked Complaint Cards */}
        <div className="cc-mobile-list">
          {complaints.map((cmp) => (
            <button
              key={cmp.id}
              type="button"
              className="cc-mob-card"
              onClick={(e) => onSelectComplaint(cmp, e.currentTarget)}
            >
              <div className="cc-mob-top">
                <div className="min-w-0">
                  <strong className="cc-cmp-ref tabular-nums">{cmp.refLabel}</strong>
                  <span className="cc-cmp-cat">{cmp.category}</span>
                </div>
                <ComplaintStatusBadge statusMeta={cmp.statusMeta} />
              </div>

              <p className="cc-cmp-desc">{cmp.description}</p>

              <div className="cc-mob-meta">
                <span>
                  {cmp.serviceName || 'Service'}
                  {cmp.jobRef ? ` · #${cmp.jobRef}` : ''}
                </span>
                {cmp.siteName && <span>{cmp.siteName}</span>}
              </div>

              <div className="cc-mob-foot">
                <span className="tabular-nums cc-date-cell">
                  {formatShortDate(cmp.createdAt) || ''}
                </span>
                <span className="cc-view-btn">
                  <span>View details</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
