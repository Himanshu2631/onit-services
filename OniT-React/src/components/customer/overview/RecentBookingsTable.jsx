import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MoreVertical } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import { selectHistoryBookings } from '../../../utils/customerOverview'
import { StatusBadge } from '../../common/DashboardUI'
import ServiceThumbnail from '../../common/ServiceThumbnail'

const HISTORY_TABS = [
  { id: 'all', label: 'All' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
]

export default function RecentBookingsTable({
  jobs = [],
  excludeIds = new Set(),
  pendingReviewIds = new Set(),
  onRebook,
  onSelectJob,
}) {
  const [filter, setFilter] = useState('all')
  const [openMenuId, setOpenMenuId] = useState('')
  const wrapRef = useRef(null)

  const bookings = useMemo(
    () => selectHistoryBookings({ jobs, excludeIds, filter, limit: 4 }),
    [jobs, excludeIds, filter],
  )

  const totalHistoryCount = useMemo(
    () => selectHistoryBookings({ jobs, excludeIds, filter: 'all', limit: 999 }).length,
    [jobs, excludeIds],
  )

  useEffect(() => {
    if (!openMenuId) return undefined
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpenMenuId('')
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenMenuId('')
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [openMenuId])

  if (totalHistoryCount === 0) return null

  return (
    <section aria-labelledby="co-recent-heading" ref={wrapRef}>
      <div className="co-sec-head">
        <h2 id="co-recent-heading">Recent bookings</h2>
        <Link to="/customer/bookings" className="co-sec-link">
          <span>View all</span>
          <ArrowRight size={14} className="co-cta-arrow" aria-hidden="true" />
        </Link>
      </div>

      {/* Compact Instant Filter Pills */}
      <div className="co-hist-filters" role="tablist" aria-label="Filter recent bookings">
        {HISTORY_TABS.map((tab) => {
          const active = filter === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={'co-hist-pill' + (active ? ' is-active' : '')}
              onClick={() => {
                setFilter(tab.id)
                setOpenMenuId('')
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      <div className="customer-recent-bookings">
        {bookings.length === 0 ? (
          <p className="co-hist-empty">
            No {filter === 'all' ? 'past' : filter} bookings to display here.
          </p>
        ) : (
          <>
            {/* Desktop Compact Table */}
            <table className="co-table">
              <thead>
                <tr>
                  <th scope="col">Service</th>
                  <th scope="col">Booking ID</th>
                  <th scope="col">Date</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((job) => {
                  const svc = getServiceById(job.serviceId)
                  const isCompleted = job.status === 'completed'
                  const needsReview = isCompleted && pendingReviewIds.has(job.id)
                  const menuOpen = openMenuId === job.id

                  return (
                    <tr
                      key={job.id}
                      className="co-table-row"
                      onClick={() => onSelectJob?.(job)}
                    >
                      <td>
                        <div className="co-tbl-svc">
                          <span className="co-svc-thumb-sm" aria-hidden="true">
                            <ServiceThumbnail
                              serviceId={job.serviceId}
                              size={34}
                              className="co-svc-img-sm"
                              fallbackClassName="co-svc-fallback"
                            />
                          </span>
                          <div className="min-w-0">
                            <strong>{svc?.name || job.serviceId}</strong>
                            <small>{job.taskLabel}</small>
                          </div>
                        </div>
                      </td>
                      <td className="tabular-nums co-tbl-ref">#{job.ref}</td>
                      <td className="tabular-nums text-muted">{job.scheduledDate}</td>
                      <td>
                        <StatusBadge status={job.status} />
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="co-tbl-actions">
                          {isCompleted ? (
                            <button
                              type="button"
                              className="co-row-outline-btn"
                              onClick={(e) => {
                                e.stopPropagation()
                                onRebook?.(job)
                              }}
                            >
                              Book again
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="co-row-cta"
                              onClick={(e) => {
                                e.stopPropagation()
                                onSelectJob?.(job)
                              }}
                            >
                              View details
                            </button>
                          )}
                          <button
                            type="button"
                            className="co-menu-btn"
                            aria-label={`More actions for booking #${job.ref}`}
                            aria-expanded={menuOpen}
                            onClick={(e) => {
                              e.stopPropagation()
                              setOpenMenuId((prev) => (prev === job.id ? '' : job.id))
                            }}
                          >
                            <MoreVertical size={16} aria-hidden="true" />
                          </button>
                          {menuOpen && (
                            <div className="co-row-menu" role="menu">
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuId('')
                                  onSelectJob?.(job)
                                }}
                              >
                                View details
                              </button>
                              {needsReview && (
                                <Link
                                  role="menuitem"
                                  to={`/customer/reviews?jobId=${encodeURIComponent(job.id)}`}
                                  onClick={() => setOpenMenuId('')}
                                >
                                  Write review
                                </Link>
                              )}
                              <Link
                                role="menuitem"
                                to={`/customer/support?jobId=${encodeURIComponent(job.id)}`}
                                onClick={() => setOpenMenuId('')}
                              >
                                Get help
                              </Link>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {/* Mobile Stacked Rows (no horizontal scrolling) */}
            <div className="co-mobile-history">
              {bookings.map((job) => {
                const svc = getServiceById(job.serviceId)
                const isCompleted = job.status === 'completed'
                return (
                  <div
                    key={job.id}
                    className="co-mob-hist-row"
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectJob?.(job)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelectJob?.(job)
                      }
                    }}
                  >
                    <div className="co-mob-hist-top">
                      <div className="co-tbl-svc">
                        <span className="co-svc-thumb-sm" aria-hidden="true">
                          <ServiceThumbnail
                            serviceId={job.serviceId}
                            size={32}
                            className="co-svc-img-sm"
                            fallbackClassName="co-svc-fallback"
                          />
                        </span>
                        <div className="min-w-0">
                          <strong>{svc?.name || job.serviceId}</strong>
                          <small>{job.taskLabel}</small>
                        </div>
                      </div>
                      <StatusBadge status={job.status} />
                    </div>
                    <div
                      className="co-mob-hist-foot"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="tabular-nums">
                        #{job.ref} · {job.scheduledDate}
                      </span>
                      {isCompleted ? (
                        <button
                          type="button"
                          className="co-row-outline-btn"
                          onClick={(e) => {
                            e.stopPropagation()
                            onRebook?.(job)
                          }}
                        >
                          Book again
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="co-row-cta"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectJob?.(job)
                          }}
                        >
                          View details
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
