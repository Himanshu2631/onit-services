import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function PriorityTicketQueue({ tickets = [], onSelectTicket }) {
  if (!tickets.length) return null

  return (
    <section className="oo-card oo-priority-panel" aria-labelledby="oo-prio-heading">
      <div className="oo-section-head">
        <div>
          <h2 id="oo-prio-heading">Priority tickets</h2>
          <p>Active service requests requiring immediate follow-up.</p>
        </div>
        <Link to="/oem/tickets" className="oo-text-link">
          <span>View all tickets</span>
          <ArrowRight size={14} className="oo-cta-arrow" aria-hidden="true" />
        </Link>
      </div>

      {/* Desktop Compact Table */}
      <div className="oo-prio-table-wrap">
        <table className="oo-prio-table">
          <thead>
            <tr>
              <th scope="col">Product / Ticket</th>
              <th scope="col">Service type</th>
              <th scope="col">Priority</th>
              <th scope="col">Technician</th>
              <th scope="col">Turnaround</th>
              <th scope="col" className="is-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((row) => (
              <tr
                key={row.id}
                className="oo-prio-row"
                onClick={() => onSelectTicket(row)}
              >
                <td>
                  <div className="oo-prod-cell">
                    <span className="oo-prod-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={row.job.serviceId}
                        size={30}
                        className="oo-thumb-img"
                        fallbackClassName="oo-thumb-fallback"
                      />
                    </span>
                    <div className="min-w-0">
                      <strong>{row.productSku || row.productName}</strong>
                      <small className="tabular-nums">#{row.job.ref}</small>
                    </div>
                  </div>
                </td>
                <td>{row.serviceType}</td>
                <td>
                  <span className={`oo-prio-badge is-${row.priority.toLowerCase()}`}>
                    {row.priority}
                  </span>
                </td>
                <td>
                  {row.providerName ? (
                    <span className="oo-tech-inline">
                      <span className="oo-avatar" aria-hidden="true">{row.providerInitials}</span>
                      <span>{row.providerName}</span>
                    </span>
                  ) : (
                    <span className="oo-unassigned-txt">Awaiting assignment</span>
                  )}
                </td>
                <td>
                  <span className={`oo-tat-pill is-${row.turnaround.tone} tabular-nums`}>
                    {row.turnaround.text}
                  </span>
                </td>
                <td className="is-right" onClick={(e) => e.stopPropagation()}>
                  <Link to={row.quickAction.to} className="oo-row-action">
                    <span>{row.quickAction.label}</span>
                    <ArrowRight size={13} className="oo-cta-arrow" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Cards */}
      <ul className="oo-prio-cards">
        {tickets.map((row) => (
          <li key={row.id}>
            <div
              role="button"
              tabIndex={0}
              className="oo-prio-card"
              onClick={() => onSelectTicket(row)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectTicket(row)
                }
              }}
            >
              <div className="oo-pc-top">
                <div className="oo-prod-cell">
                  <span className="oo-prod-thumb" aria-hidden="true">
                    <ServiceThumbnail
                      serviceId={row.job.serviceId}
                      size={28}
                      className="oo-thumb-img"
                      fallbackClassName="oo-thumb-fallback"
                    />
                  </span>
                  <div className="min-w-0">
                    <strong>{row.productSku || row.productName}</strong>
                    <small className="tabular-nums">
                      #{row.job.ref} · {row.serviceType}
                    </small>
                  </div>
                </div>
                <span className={`oo-prio-badge is-${row.priority.toLowerCase()}`}>
                  {row.priority}
                </span>
              </div>

              <div className="oo-pc-meta">
                {row.providerName ? (
                  <span className="oo-tech-inline">
                    <span className="oo-avatar" aria-hidden="true">{row.providerInitials}</span>
                    <span>{row.providerName}</span>
                  </span>
                ) : (
                  <span className="oo-unassigned-txt">Awaiting assignment</span>
                )}
                <span className={`oo-tat-pill is-${row.turnaround.tone} tabular-nums`}>
                  {row.turnaround.text}
                </span>
              </div>

              <div className="oo-pc-foot" onClick={(e) => e.stopPropagation()}>
                <Link to={row.quickAction.to} className="oo-row-action">
                  <span>{row.quickAction.label}</span>
                  <ArrowRight size={13} className="oo-cta-arrow" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
