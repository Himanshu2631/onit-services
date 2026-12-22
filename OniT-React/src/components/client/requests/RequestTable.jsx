import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  MoreVertical,
} from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import {
  buildPaginationItems,
  formatCompactDate,
  getPersonInitials,
  getPriorityMeta,
  getStatusMeta,
} from '../../../utils/corporateRequests'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export function RequestPriorityBadge({ priority }) {
  const meta = getPriorityMeta(priority)
  return (
    <span className={`crq-prio-badge is-${meta.tone}`}>
      {meta.tone === 'urgent' && <AlertCircle size={12} strokeWidth={2.5} aria-hidden="true" />}
      <span>{meta.label}</span>
    </span>
  )
}

export function RequestStatusBadge({ status }) {
  const meta = getStatusMeta(status)
  return (
    <span className={`crq-status-badge is-${meta.tone}`}>
      <span className="crq-status-dot" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  )
}

export default function RequestTable({
  rows = [],
  totalFiltered = 0,
  page = 1,
  pageSize = 10,
  invoices = [],
  getProviderName,
  onPageChange,
  onPageSizeChange,
  onSelectJob,
}) {
  const [openMenuId, setOpenMenuId] = useState('')
  const wrapRef = useRef(null)

  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize))
  const safePage = Math.min(page, totalPages)
  const startIdx = totalFiltered === 0 ? 0 : (safePage - 1) * pageSize + 1
  const endIdx = Math.min(totalFiltered, safePage * pageSize)
  const paginationItems = buildPaginationItems(safePage, totalPages)

  const invoiceByJob = new Map(
    (Array.isArray(invoices) ? invoices : [])
      .filter((inv) => inv && inv.status !== 'void')
      .map((inv) => [inv.jobId, inv]),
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

  return (
    <div className="crq-table-section" ref={wrapRef}>
      <div className="crq-table-card">
        {/* Desktop 7-Column Table */}
        <table className="crq-table">
          <thead>
            <tr>
              <th scope="col">Service / Ticket</th>
              <th scope="col">Customer / Site</th>
              <th scope="col">Scheduled / Created</th>
              <th scope="col">Priority</th>
              <th scope="col">Assigned professional</th>
              <th scope="col">Status</th>
              <th scope="col" className="is-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((job) => {
              const svc = getServiceById(job.serviceId)
              const proName = job.assignedProviderId ? getProviderName(job.assignedProviderId) : ''
              const hasInvoice = invoiceByJob.has(job.id)
              const menuOpen = openMenuId === job.id

              return (
                <tr
                  key={job.id}
                  className="crq-table-row"
                  onClick={(e) => onSelectJob(job, e.currentTarget)}
                >
                  <td>
                    <div className="crq-svc-cell">
                      <span className="crq-svc-thumb" aria-hidden="true">
                        <ServiceThumbnail
                          serviceId={job.serviceId}
                          size={32}
                          className="crq-svc-img"
                          fallbackClassName="crq-svc-fallback"
                        />
                      </span>
                      <div className="min-w-0">
                        <strong className="crq-svc-title">{svc?.name || job.serviceId}</strong>
                        <span className="crq-svc-task">{job.taskLabel}</span>
                        <small className="crq-svc-ref tabular-nums">#{job.ref}</small>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className="crq-loc-cell">
                      {job.customerName && (
                        <strong className="crq-cust-name">{job.customerName}</strong>
                      )}
                      <span className="crq-site-name">{job.siteLabel || '—'}</span>
                      {job.pincode && (
                        <small className="tabular-nums crq-pin">{job.pincode}</small>
                      )}
                    </div>
                  </td>

                  <td>
                    <div className="crq-date-cell">
                      {job.scheduledDate ? (
                        <strong className="tabular-nums">
                          {job.scheduledDate}
                          {job.scheduledSlot ? ` · ${job.scheduledSlot}` : ''}
                        </strong>
                      ) : (
                        <span className="text-muted">Not scheduled</span>
                      )}
                      {job.createdAt && (
                        <small className="tabular-nums">
                          Created {formatCompactDate(job.createdAt)}
                        </small>
                      )}
                    </div>
                  </td>

                  <td>
                    <RequestPriorityBadge priority={job.priority} />
                  </td>

                  <td>
                    {proName && proName !== 'Unassigned' ? (
                      <div className="crq-pro-cell">
                        <span className="crq-pro-avatar" aria-hidden="true">
                          {getPersonInitials(proName)}
                        </span>
                        <span className="crq-pro-name">{proName}</span>
                      </div>
                    ) : (
                      <span className="crq-unassigned">
                        <Clock size={13} aria-hidden="true" />
                        <span>Awaiting assignment</span>
                      </span>
                    )}
                  </td>

                  <td>
                    <RequestStatusBadge status={job.status} />
                  </td>

                  <td className="is-right" onClick={(e) => e.stopPropagation()}>
                    <div className="crq-row-actions">
                      <button
                        type="button"
                        className="crq-action-link"
                        onClick={(e) => onSelectJob(job, e.currentTarget)}
                      >
                        <span>
                          {['in_progress', 'accepted', 'assigned'].includes(job.status)
                            ? 'Track job'
                            : 'View details'}
                        </span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        className="crq-menu-btn"
                        aria-label={`More actions for ticket #${job.ref}`}
                        aria-expanded={menuOpen}
                        onClick={() => setOpenMenuId((prev) => (prev === job.id ? '' : job.id))}
                      >
                        <MoreVertical size={16} aria-hidden="true" />
                      </button>

                      {menuOpen && (
                        <div className="crq-row-menu" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId('')
                              onSelectJob(job)
                            }}
                          >
                            View details
                          </button>
                          {hasInvoice && (
                            <Link
                              role="menuitem"
                              to="/client/invoices"
                              onClick={() => setOpenMenuId('')}
                            >
                              View invoice
                            </Link>
                          )}
                          <Link
                            role="menuitem"
                            to="/client/complaints"
                            onClick={() => setOpenMenuId('')}
                          >
                            Complaints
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

        {/* Mobile Stacked Cards */}
        <div className="crq-mobile-list">
          {rows.map((job) => {
            const svc = getServiceById(job.serviceId)
            const proName = job.assignedProviderId ? getProviderName(job.assignedProviderId) : ''
            return (
              <button
                key={job.id}
                type="button"
                className="crq-mob-card"
                onClick={(e) => onSelectJob(job, e.currentTarget)}
              >
                <div className="crq-mob-top">
                  <div className="crq-svc-cell">
                    <span className="crq-svc-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={job.serviceId}
                        size={30}
                        className="crq-svc-img"
                        fallbackClassName="crq-svc-fallback"
                      />
                    </span>
                    <div className="min-w-0">
                      <strong className="crq-svc-title">{svc?.name || job.serviceId}</strong>
                      <small className="crq-svc-ref tabular-nums">#{job.ref} · {job.taskLabel}</small>
                    </div>
                  </div>
                  <RequestStatusBadge status={job.status} />
                </div>

                <div className="crq-mob-mid">
                  <span>{job.customerName ? `${job.customerName} · ` : ''}{job.siteLabel || '—'}</span>
                  {job.scheduledDate && (
                    <span className="tabular-nums">{job.scheduledDate}</span>
                  )}
                </div>

                <div className="crq-mob-foot">
                  <RequestPriorityBadge priority={job.priority} />
                  {proName && proName !== 'Unassigned' ? (
                    <span className="crq-pro-name">{proName}</span>
                  ) : (
                    <span className="crq-unassigned">Awaiting assignment</span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Pagination Bar */}
      <div className="crq-pagination">
        <div className="crq-pag-info">
          <span className="tabular-nums">
            Showing {startIdx}–{endIdx} of {totalFiltered}
          </span>
          <label className="crq-pag-size">
            <span>Rows</span>
            <select
              className="crq-select is-sm"
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>

        {totalPages > 1 && (
          <nav className="crq-pag-controls" aria-label="Pagination">
            <button
              type="button"
              className="crq-pag-btn"
              disabled={safePage <= 1}
              aria-label="Previous page"
              onClick={() => onPageChange(safePage - 1)}
            >
              <ChevronLeft size={15} aria-hidden="true" />
              <span>Prev</span>
            </button>

            <div className="crq-pag-pages">
              {paginationItems.map((item) =>
                typeof item === 'number' ? (
                  <button
                    key={item}
                    type="button"
                    aria-current={item === safePage ? 'page' : undefined}
                    className={'crq-page-num tabular-nums' + (item === safePage ? ' is-active' : '')}
                    onClick={() => onPageChange(item)}
                  >
                    {item}
                  </button>
                ) : (
                  <span key={item} className="crq-page-ellipsis" aria-hidden="true">
                    …
                  </span>
                ),
              )}
            </div>

            <button
              type="button"
              className="crq-pag-btn"
              disabled={safePage >= totalPages}
              aria-label="Next page"
              onClick={() => onPageChange(safePage + 1)}
            >
              <span>Next</span>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>
    </div>
  )
}
