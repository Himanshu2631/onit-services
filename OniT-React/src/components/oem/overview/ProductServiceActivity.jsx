import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function ProductServiceActivity({ totalTickets = 0, rows = [] }) {
  return (
    <section className="oo-card oo-prod-act-panel" aria-labelledby="oo-prod-act-heading">
      <div className="oo-section-head">
        <div>
          <h2 id="oo-prod-act-heading">Product service activity</h2>
          <p>Service requests by product model.</p>
        </div>
        <Link to="/oem/products" className="oo-text-link">
          <span>View products</span>
          <ArrowRight size={14} className="oo-cta-arrow" aria-hidden="true" />
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="oo-chart-empty">No product models or tickets in this category.</div>
      ) : (
        <ul className="oo-pa-list">
          {rows.map((item) => (
            <li key={item.productId}>
              <Link to={`/oem/tickets?model=${encodeURIComponent(item.productId)}`} className="oo-pa-row">
                <span className="oo-pa-thumb" aria-hidden="true">
                  <ServiceThumbnail
                    serviceId={item.serviceId}
                    size={38}
                    className="oo-thumb-img"
                    fallbackClassName="oo-thumb-fallback"
                  />
                </span>
                <div className="oo-pa-body">
                  <div className="oo-pa-top">
                    <div className="min-w-0">
                      <strong>
                        {item.name}
                        {item.archived && <em className="oo-arch-tag">Archived</em>}
                      </strong>
                      {item.sku && <small className="tabular-nums">{item.sku}</small>}
                    </div>
                    <span className="oo-pa-count tabular-nums">
                      <strong>{item.count}</strong> {item.count === 1 ? 'ticket' : 'tickets'} ·{' '}
                      {item.sharePct}%
                    </span>
                  </div>
                  <div className="oo-pa-bar-track" aria-hidden="true">
                    <span
                      className="oo-pa-bar-fill"
                      style={{ width: `${item.count > 0 ? Math.max(4, item.sharePct) : 0}%` }}
                    />
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="oo-disclaimer-note tabular-nums">
        Shows raw service request volume across {totalTickets} applicable{' '}
        {totalTickets === 1 ? 'ticket' : 'tickets'} — not product failure rate or manufacturing
        quality.
      </p>
    </section>
  )
}
