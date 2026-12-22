import { useState } from 'react'
import { Clock } from 'lucide-react'
import { TICKET_STATUS_META } from '../../../utils/oemTickets'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { WarrantyPill } from './TicketTable'

export default function TicketBoard({ rows = [], onSelectRow }) {
  const [showCancelled, setShowCancelled] = useState(false)
  const columns = showCancelled
    ? TICKET_STATUS_META
    : TICKET_STATUS_META.filter((c) => c.key !== 'cancelled')
  const cancelledCount = rows.filter((r) => r.status === 'cancelled').length

  return (
    <section className="otk-board-section" aria-label="Service ticket lifecycle board">
      {cancelledCount > 0 && (
        <div className="otk-board-bar">
          <label className="otk-cancelled-toggle">
            <input
              type="checkbox"
              checked={showCancelled}
              onChange={(e) => setShowCancelled(e.target.checked)}
            />
            <span>Show cancelled tickets ({cancelledCount})</span>
          </label>
          <small>Read-only lifecycle view across all filtered tickets</small>
        </div>
      )}

      <div className="otk-board-scroll">
        <div className="otk-board-grid">
          {columns.map((col) => {
            const colRows = rows.filter((r) => r.status === col.key)
            return (
              <div key={col.key} className="otk-board-col">
                <header className="otk-col-head">
                  <span className="otk-col-title">
                    <i className={`otk-dot is-${col.tone}`} aria-hidden="true" />
                    <span>{col.label}</span>
                  </span>
                  <span className="otk-col-count tabular-nums">{colRows.length}</span>
                </header>

                <div className="otk-col-body">
                  {colRows.length === 0 ? (
                    <p className="otk-col-empty">No tickets</p>
                  ) : (
                    colRows.map((row) => (
                      <button
                        key={row.id}
                        type="button"
                        className={'otk-board-card' + (row.isUrgentAttention ? ' is-urgent-row' : '')}
                        onClick={(e) => onSelectRow(row, 'overview', e.currentTarget)}
                      >
                        <div className="otk-bc-top">
                          <span className="otk-thumb is-sm" aria-hidden="true">
                            <ServiceThumbnail
                              serviceId={row.job.serviceId}
                              size={20}
                              className="otk-thumb-img"
                              fallbackClassName="otk-thumb-fallback"
                            />
                          </span>
                          <span className={`otk-prio-pill is-${row.priority.toLowerCase()}`}>
                            {row.priority}
                          </span>
                        </div>

                        <strong className="otk-bc-sku">{row.productSku || row.categoryName}</strong>
                        <span className="otk-bc-ref tabular-nums">
                          #{row.job.ref} · {row.serviceType}
                        </span>
                        <span className="otk-bc-loc tabular-nums">
                          {row.job.siteLabel ? `${row.job.siteLabel} · ` : ''}
                          {row.job.pincode}
                        </span>

                        <div className="otk-bc-tags">
                          <WarrantyPill warrantyKey={row.warrantyKey} label={row.warrantyLabel} />
                        </div>

                        <div className="otk-bc-foot">
                          <span className={`otk-tat-txt is-${row.tatBadge.tone} tabular-nums`}>
                            <Clock size={11} aria-hidden="true" />
                            <span>{row.tatBadge.text}</span>
                          </span>
                          <small>{row.providerName || 'Unassigned'}</small>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
