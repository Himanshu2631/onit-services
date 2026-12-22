import { useMemo, useState } from 'react'
import { ChevronRight, Clock } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import {
  getBoardColumns,
  getPersonInitials,
} from '../../../utils/corporateRequests'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { RequestPriorityBadge } from './RequestTable'

const COLUMN_PAGE_SIZE = 6

export default function RequestBoard({
  jobs = [],
  statusFilter = 'all',
  historyTab = 'all',
  getProviderName,
  onSelectJob,
}) {
  const [includeHistory, setIncludeHistory] = useState(false)
  const [expandedLimits, setExpandedLimits] = useState({})
  const [mobileCol, setMobileCol] = useState('requested')

  const columns = useMemo(
    () => getBoardColumns({ includeHistory, statusFilter, historyTab }),
    [includeHistory, statusFilter, historyTab],
  )

  const showingHistoryForced =
    historyTab === 'completed' ||
    historyTab === 'cancelled' ||
    ['completed', 'cancelled', 'under_review'].includes(statusFilter)

  const activeColKey = columns.some((c) => c.key === mobileCol) ? mobileCol : columns[0]?.key

  return (
    <div className="crq-board-wrap">
      <div className="crq-board-meta">
        <span className="crq-board-note">
          {includeHistory || showingHistoryForced
            ? 'Read-only board · Showing active and historical statuses'
            : 'Read-only board · Showing active pipeline only'}
        </span>

        {!showingHistoryForced && (
          <label className="crq-history-toggle">
            <input
              type="checkbox"
              checked={includeHistory}
              onChange={(e) => setIncludeHistory(e.target.checked)}
            />
            <span>Include completed &amp; cancelled</span>
          </label>
        )}
      </div>

      {/* Mobile Status Tabs */}
      <div className="crq-mob-col-tabs" role="tablist" aria-label="Board status columns">
        {columns.map((col) => {
          const count = jobs.filter((j) => j.status === col.key).length
          const active = col.key === activeColKey
          return (
            <button
              key={col.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={'crq-mob-col-tab' + (active ? ' is-active' : '')}
              onClick={() => setMobileCol(col.key)}
            >
              <i style={{ background: col.dotColor }} aria-hidden="true" />
              <span>{col.label}</span>
              <b className="tabular-nums">{count}</b>
            </button>
          )
        })}
      </div>

      <div className="crq-board-scroll">
        <div
          className="crq-board-grid"
          style={{ '--crq-cols': Math.min(4, columns.length) }}
        >
          {columns.map((col) => {
            const colJobs = jobs.filter((j) => j.status === col.key)
            const limit = expandedLimits[col.key] || COLUMN_PAGE_SIZE
            const visible = colJobs.slice(0, limit)
            const remaining = colJobs.length - visible.length
            const isMobileHidden = col.key !== activeColKey

            return (
              <section
                key={col.key}
                className={'crq-board-col' + (isMobileHidden ? ' is-mob-hidden' : '')}
                aria-label={`${col.label} (${colJobs.length})`}
              >
                <header className="crq-board-col-head">
                  <span className="crq-col-title">
                    <i style={{ background: col.dotColor }} aria-hidden="true" />
                    <strong>{col.label}</strong>
                  </span>
                  <span className="crq-col-count tabular-nums">{colJobs.length}</span>
                </header>

                <div className="crq-board-cards">
                  {colJobs.length === 0 ? (
                    <p className="crq-col-empty">No requests in {col.label.toLowerCase()}.</p>
                  ) : (
                    visible.map((job) => {
                      const svc = getServiceById(job.serviceId)
                      const proName = job.assignedProviderId
                        ? getProviderName(job.assignedProviderId)
                        : ''
                      return (
                        <button
                          key={job.id}
                          type="button"
                          className="crq-board-card"
                          onClick={(e) => onSelectJob(job, e.currentTarget)}
                        >
                          <div className="crq-bc-top">
                            <span className="crq-bc-svc">
                              <span className="crq-svc-thumb is-xs" aria-hidden="true">
                                <ServiceThumbnail
                                  serviceId={job.serviceId}
                                  size={22}
                                  className="crq-svc-img is-xs"
                                  fallbackClassName="crq-svc-fallback"
                                />
                              </span>
                              <strong>{svc?.name || job.serviceId}</strong>
                            </span>
                            <RequestPriorityBadge priority={job.priority} />
                          </div>

                          <div className="crq-bc-mid">
                            <span className="crq-bc-ref tabular-nums">#{job.ref}</span>
                            <p className="crq-bc-task">{job.taskLabel}</p>
                            <span className="crq-bc-site">
                              {job.customerName ? `${job.customerName} · ` : ''}
                              {job.siteLabel}
                            </span>
                          </div>

                          <div className="crq-bc-foot">
                            <span className="crq-bc-sched tabular-nums">
                              {job.scheduledDate || 'Not scheduled'}
                            </span>
                            <span className="crq-bc-pro">
                              {proName && proName !== 'Unassigned' ? (
                                <span
                                  className="crq-pro-avatar is-sm"
                                  title={proName}
                                  aria-label={proName}
                                >
                                  {getPersonInitials(proName)}
                                </span>
                              ) : (
                                <span className="crq-unassigned is-compact" title="Awaiting assignment">
                                  <Clock size={12} aria-hidden="true" />
                                  <span>Unassigned</span>
                                </span>
                              )}
                              <ChevronRight size={14} className="crq-bc-chev" aria-hidden="true" />
                            </span>
                          </div>
                        </button>
                      )
                    })
                  )}

                  {remaining > 0 && (
                    <button
                      type="button"
                      className="crq-col-more"
                      onClick={() =>
                        setExpandedLimits((prev) => ({
                          ...prev,
                          [col.key]: limit + COLUMN_PAGE_SIZE,
                        }))
                      }
                    >
                      Load {Math.min(remaining, COLUMN_PAGE_SIZE)} more ({remaining} left)
                    </button>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
