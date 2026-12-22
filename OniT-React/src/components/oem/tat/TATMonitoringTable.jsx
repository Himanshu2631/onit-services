import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDurationHm } from '../../../utils/oemTat'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import TATProgressIndicator from './TATProgressIndicator'

function PriorityBadge({ priority }) {
  const tone = (priority || 'Medium').toLowerCase()
  return <span className={`otat-prio is-${tone}`}>{priority || 'Medium'}</span>
}

function OutcomeText({ state, label }) {
  const cls =
    state === 'overdue'
      ? 'is-overdue'
      : state === 'at_risk' || state === 'resolved_late'
        ? 'is-amber'
        : state === 'resolved_within_target' || state === 'on_track'
          ? 'is-teal'
          : 'is-muted'
  return <span className={`otat-outcome ${cls} tabular-nums`}>{label}</span>
}

export default function TATMonitoringTable({
  rows = [],
  totalCount = 0,
  page = 1,
  pageSize = 10,
  onPageChange,
  onSelectRow,
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const startIdx = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const endIdx = Math.min(totalCount, page * pageSize)

  if (totalCount === 0) {
    return (
      <div className="otat-empty-box" role="status">
        <h3>No tickets match your current monitoring filters.</h3>
        <p>Try switching tabs, clearing your search query or adjusting the priority/TAT filter.</p>
      </div>
    )
  }

  return (
    <div className="otat-table-card">
      {/* Desktop / Tablet Table */}
      <div className="otat-table-wrap">
        <table className="otat-table">
          <thead>
            <tr>
              <th scope="col">Ticket / Product</th>
              <th scope="col">Assigned technician</th>
              <th scope="col">Priority</th>
              <th scope="col" className="is-num">Target</th>
              <th scope="col" className="is-num">Elapsed time</th>
              <th scope="col">TAT progress</th>
              <th scope="col">Remaining / Overdue</th>
              <th scope="col" className="is-action">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="otat-table-row"
                onClick={(e) => onSelectRow(row, e.currentTarget)}
              >
                <td>
                  <div className="otat-ticket-cell">
                    <span className="otat-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={row.job.serviceId}
                        size={26}
                        className="otat-thumb-img"
                        fallbackClassName="otat-thumb-fallback"
                      />
                    </span>
                    <div className="min-w-0">
                      <strong className="otat-ref tabular-nums">#{row.job.ref}</strong>
                      <small className="otat-model">
                        {row.productSku || row.serviceName}
                        {row.job.serviceType ? ` · ${row.job.serviceType}` : ''}
                      </small>
                    </div>
                  </div>
                </td>

                <td>
                  {row.providerName ? (
                    <div className="otat-tech-cell">
                      <span className="otat-avatar" aria-hidden="true">
                        {row.providerInitials}
                      </span>
                      <span className="otat-tech-name">{row.providerName}</span>
                    </div>
                  ) : (
                    <span className="otat-unassigned">Awaiting assignment</span>
                  )}
                </td>

                <td>
                  <PriorityBadge priority={row.priority} />
                </td>

                <td className="is-num tabular-nums">
                  {row.tat.targetHours ? `${row.tat.targetHours} hrs` : '—'}
                </td>

                <td className="is-num tabular-nums">
                  <strong>{formatDurationHm(row.tat.elapsedHours)}</strong>
                  {row.isCompleted && (
                    <small className="otat-frozen-tag">Final</small>
                  )}
                </td>

                <td>
                  <TATProgressIndicator
                    state={row.tat.state}
                    barPct={row.barPct}
                    consumptionPct={row.consumptionPct}
                    targetHours={row.tat.targetHours}
                  />
                </td>

                <td>
                  <OutcomeText state={row.tat.state} label={row.outcomeLabel} />
                </td>

                <td className="is-action" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="otat-view-btn"
                    onClick={(e) => onSelectRow(row, e.currentTarget)}
                  >
                    <span>View details</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Cards */}
      <ul className="otat-mobile-list" aria-label="Turnaround monitoring tickets">
        {rows.map((row) => (
          <li key={row.id}>
            <div
              className="otat-mobile-card"
              role="button"
              tabIndex={0}
              onClick={(e) => onSelectRow(row, e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectRow(row, e.currentTarget)
                }
              }}
            >
              <div className="otat-mobile-top">
                <div className="otat-ticket-cell">
                  <span className="otat-thumb" aria-hidden="true">
                    <ServiceThumbnail
                      serviceId={row.job.serviceId}
                      size={24}
                      className="otat-thumb-img"
                      fallbackClassName="otat-thumb-fallback"
                    />
                  </span>
                  <div>
                    <strong className="otat-ref tabular-nums">#{row.job.ref}</strong>
                    <small className="otat-model">{row.productSku || row.serviceName}</small>
                  </div>
                </div>
                <PriorityBadge priority={row.priority} />
              </div>

              <div className="otat-mobile-mid tabular-nums">
                <OutcomeText state={row.tat.state} label={row.outcomeLabel} />
                <span className="otat-mobile-dur">
                  {formatDurationHm(row.tat.elapsedHours)} / {row.tat.targetHours ? `${row.tat.targetHours}h` : '—'}
                </span>
              </div>

              <TATProgressIndicator
                state={row.tat.state}
                barPct={row.barPct}
                consumptionPct={row.consumptionPct}
                targetHours={row.tat.targetHours}
              />

              <div className="otat-mobile-foot">
                <span className="otat-mobile-tech">
                  {row.providerName || 'Awaiting assignment'}
                </span>
                <span className="otat-mobile-cta">
                  View details <ArrowRight size={12} aria-hidden="true" />
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <footer className="otat-pagination" aria-label="TAT monitoring pagination">
          <span className="tabular-nums otat-page-info">
            Showing {startIdx}–{endIdx} of {totalCount}
          </span>
          <div className="otat-page-btns">
            <button
              type="button"
              className="otat-page-btn"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft size={14} aria-hidden="true" />
              <span>Prev</span>
            </button>
            <span className="otat-page-curr tabular-nums">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="otat-page-btn"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <span>Next</span>
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </footer>
      )}
    </div>
  )
}
