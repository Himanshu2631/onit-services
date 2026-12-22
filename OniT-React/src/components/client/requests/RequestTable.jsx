import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flag,
  MoreVertical,
} from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import {
  REQUEST_FLOW_STEPS,
  buildPaginationItems,
  formatCompactSchedule,
  formatShortDate,
  getPersonInitials,
  getPriorityMeta,
  getRequestProgressIndex,
  getStatusMeta,
  groupRequestRows,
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

function PriorityFlag({ priority }) {
  const clean = priority || 'Medium'
  if (clean !== 'Urgent' && clean !== 'High') return null
  const label = clean === 'Urgent' ? 'Urgent priority' : 'High priority'
  return (
    <span
      className={'crq-flag-icon ' + (clean === 'Urgent' ? 'is-urgent' : 'is-high')}
      title={label}
      aria-label={label}
    >
      <Flag size={13} strokeWidth={2.3} aria-hidden="true" />
    </span>
  )
}

function InlineProgressTrack({ job }) {
  if (job.status === 'cancelled') {
    return (
      <div className="crq-inline-cancelled">
        <strong>Request cancelled</strong>
        {job.cancelReason && <span> — {job.cancelReason}</span>}
      </div>
    )
  }

  const reachedIdx = getRequestProgressIndex(job.status)
  const isCompleted = job.status === 'completed'

  return (
    <ol className="crq-inline-track" aria-label="Service request progress">
      {REQUEST_FLOW_STEPS.map((step, idx) => {
        const done = idx < reachedIdx || (isCompleted && idx === reachedIdx)
        const current = idx === reachedIdx && !isCompleted
        const label = idx === 0 && job.status === 'under_review' ? 'Under review' : step.label
        return (
          <li
            key={step.key}
            className={'crq-it-step' + (done ? ' is-done' : current ? ' is-current' : '')}
            aria-current={current ? 'step' : undefined}
          >
            <span className="crq-it-dot" aria-hidden="true">
              {done ? <Check size={11} strokeWidth={3} /> : current ? <span className="crq-it-core" /> : null}
            </span>
            <span className="crq-it-label">{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

function ExpandedDetailsPanel({ job, site, proName, linkedComplaint }) {
  const scheduleLabel = formatCompactSchedule(job.scheduledDate, job.scheduledSlot)
  const createdLabel = job.createdAt ? formatShortDate(job.createdAt) : '—'
  const fullAddress = [site?.address, site?.city].filter(Boolean).join(', ')

  return (
    <div className="crq-expand-panel">
      <div className="crq-expand-grid">
        <div>
          <span className="crq-exp-label">Service requirement</span>
          <strong className="crq-exp-val">{job.taskLabel || '—'}</strong>
          {job.description && job.description !== job.taskLabel && (
            <small className="crq-exp-note">{job.description}</small>
          )}
        </div>
        <div>
          <span className="crq-exp-label">Ticket ID</span>
          <strong className="crq-exp-val tabular-nums">#{job.ref}</strong>
        </div>
        <div>
          <span className="crq-exp-label">Customer / Site</span>
          <strong className="crq-exp-val">
            {[job.customerName, job.siteLabel].filter(Boolean).join(' · ') || '—'}
          </strong>
          {fullAddress && <small className="crq-exp-note">{fullAddress}</small>}
          {job.pincode && (
            <small className="crq-exp-note tabular-nums">PIN {job.pincode}</small>
          )}
        </div>
        <div>
          <span className="crq-exp-label">Scheduled</span>
          <strong className="crq-exp-val tabular-nums">{scheduleLabel}</strong>
          <small className="crq-exp-note tabular-nums">Created {createdLabel}</small>
        </div>
        <div>
          <span className="crq-exp-label">Priority</span>
          <RequestPriorityBadge priority={job.priority} />
        </div>
        <div>
          <span className="crq-exp-label">Assigned technician</span>
          <strong className="crq-exp-val">
            {proName && proName !== 'Unassigned' ? proName : 'Unassigned'}
          </strong>
        </div>
      </div>

      {linkedComplaint && (
        <div className="crq-exp-complaint">
          <strong>Complaint #{linkedComplaint.id} ({linkedComplaint.status})</strong>
          <span>{linkedComplaint.category}: {linkedComplaint.description}</span>
        </div>
      )}

      <div className="crq-exp-progress-wrap">
        <InlineProgressTrack job={job} />
      </div>
    </div>
  )
}

export default function RequestTable({
  rows = [],
  allFilteredRows = null,
  groupBy = 'none',
  totalFiltered = 0,
  page = 1,
  pageSize = 10,
  sites = [],
  complaints = [],
  invoices = [],
  getProviderName,
  onPageChange,
  onPageSizeChange,
  onSelectJob,
}) {
  const [openMenuId, setOpenMenuId] = useState('')
  const [expandedId, setExpandedId] = useState('')
  const [collapsedGroups, setCollapsedGroups] = useState({})
  const wrapRef = useRef(null)

  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize))
  const safePage = Math.min(page, totalPages)
  const startIdx = totalFiltered === 0 ? 0 : (safePage - 1) * pageSize + 1
  const endIdx = Math.min(totalFiltered, safePage * pageSize)
  const paginationItems = buildPaginationItems(safePage, totalPages)

  const invoiceByJob = useMemo(
    () =>
      new Map(
        (Array.isArray(invoices) ? invoices : [])
          .filter((inv) => inv && inv.status !== 'void')
          .map((inv) => [inv.jobId, inv]),
      ),
    [invoices],
  )

  const siteById = useMemo(
    () => new Map((Array.isArray(sites) ? sites : []).filter((s) => s?.id).map((s) => [s.id, s])),
    [sites],
  )

  const complaintByJob = useMemo(
    () =>
      new Map(
        (Array.isArray(complaints) ? complaints : [])
          .filter((c) => c && c.jobId)
          .map((c) => [c.jobId, c]),
      ),
    [complaints],
  )

  const groupedSections = useMemo(
    () => groupRequestRows(rows, groupBy, allFilteredRows || rows),
    [rows, groupBy, allFilteredRows],
  )

  useEffect(() => {
    setExpandedId('')
    setOpenMenuId('')
    setCollapsedGroups({})
  }, [groupBy, safePage, pageSize])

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

  function renderDesktopRow(job) {
    const svc = getServiceById(job.serviceId)
    const proName = job.assignedProviderId ? getProviderName(job.assignedProviderId) : ''
    const hasInvoice = invoiceByJob.has(job.id)
    const linkedComplaint = complaintByJob.get(job.id) || null
    const menuOpen = openMenuId === job.id
    const isExpanded = expandedId === job.id
    const isTrackable = ['in_progress', 'accepted', 'assigned'].includes(job.status)
    const scheduleLabel = formatCompactSchedule(job.scheduledDate, job.scheduledSlot)

    return (
      <Fragment key={job.id}>
        <tr
          className={'crq-table-row crq-row-compact' + (isExpanded ? ' is-expanded' : '')}
          onClick={() => setExpandedId((prev) => (prev === job.id ? '' : job.id))}
        >
          <td>
            <div className="crq-svc-cell">
              <button
                type="button"
                className="crq-expand-btn"
                aria-expanded={isExpanded}
                aria-label={`${isExpanded ? 'Collapse' : 'Expand'} details for ticket #${job.ref}`}
                onClick={(e) => {
                  e.stopPropagation()
                  setExpandedId((prev) => (prev === job.id ? '' : job.id))
                }}
              >
                <ChevronDown
                  size={15}
                  className={'crq-expand-chev' + (isExpanded ? ' is-open' : '')}
                  aria-hidden="true"
                />
              </button>
              <span className="crq-svc-thumb crq-svc-thumb-sm" aria-hidden="true">
                <ServiceThumbnail
                  serviceId={job.serviceId}
                  size={30}
                  className="crq-svc-img crq-svc-img-sm"
                  fallbackClassName="crq-svc-fallback"
                />
              </span>
              <div className="min-w-0">
                <div className="crq-svc-name-line">
                  <strong className="crq-svc-title truncate">{svc?.name || job.serviceId}</strong>
                  <PriorityFlag priority={job.priority} />
                </div>
                <small className="crq-svc-ref tabular-nums">#{job.ref}</small>
              </div>
            </div>
          </td>

          <td>
            <span className="crq-site-compact">{job.siteLabel || '—'}</span>
          </td>

          <td>
            <span className="crq-sched-compact tabular-nums">{scheduleLabel}</span>
          </td>

          <td>
            {proName && proName !== 'Unassigned' ? (
              <div className="crq-pro-cell">
                <span className="crq-pro-avatar crq-pro-avatar-compact" aria-hidden="true">
                  {getPersonInitials(proName)}
                </span>
                <span className="crq-pro-name truncate">{proName}</span>
              </div>
            ) : (
              <span className="crq-unassigned-compact">Unassigned</span>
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
                <span>{isTrackable ? 'Track' : 'Details'}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="crq-menu-btn"
                aria-label={`More actions for ticket #${job.ref}`}
                aria-expanded={menuOpen}
                onClick={() => setOpenMenuId((prev) => (prev === job.id ? '' : job.id))}
              >
                <MoreVertical size={15} aria-hidden="true" />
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

        {isExpanded && (
          <tr className="crq-expand-row">
            <td colSpan={6}>
              <ExpandedDetailsPanel
                job={job}
                site={siteById.get(job.siteId) || null}
                proName={proName}
                linkedComplaint={linkedComplaint}
              />
            </td>
          </tr>
        )}
      </Fragment>
    )
  }

  function renderMobileCard(job) {
    const svc = getServiceById(job.serviceId)
    const proName = job.assignedProviderId ? getProviderName(job.assignedProviderId) : ''
    const linkedComplaint = complaintByJob.get(job.id) || null
    const isExpanded = expandedId === job.id
    const isTrackable = ['in_progress', 'accepted', 'assigned'].includes(job.status)
    const scheduleLabel = formatCompactSchedule(job.scheduledDate, job.scheduledSlot)

    return (
      <div key={job.id} className={'crq-mob-card' + (isExpanded ? ' is-expanded' : '')}>
        <div className="crq-mob-top">
          <div className="crq-svc-cell min-w-0">
            <span className="crq-svc-thumb crq-svc-thumb-sm" aria-hidden="true">
              <ServiceThumbnail
                serviceId={job.serviceId}
                size={28}
                className="crq-svc-img crq-svc-img-sm"
                fallbackClassName="crq-svc-fallback"
              />
            </span>
            <div className="min-w-0">
              <div className="crq-svc-name-line">
                <strong className="crq-svc-title truncate">{svc?.name || job.serviceId}</strong>
                <PriorityFlag priority={job.priority} />
              </div>
              <small className="crq-svc-ref tabular-nums">#{job.ref}</small>
            </div>
          </div>
          <RequestStatusBadge status={job.status} />
        </div>

        <div className="crq-mob-mid">
          <span className="truncate">{job.siteLabel || '—'}</span>
          <span className="tabular-nums">{scheduleLabel}</span>
        </div>

        <div className="crq-mob-foot">
          <span className={proName && proName !== 'Unassigned' ? 'crq-pro-name' : 'crq-unassigned-compact'}>
            {proName && proName !== 'Unassigned' ? proName : 'Unassigned'}
          </span>

          <div className="crq-mob-actions">
            <button
              type="button"
              className="crq-mob-expand-btn"
              aria-expanded={isExpanded}
              onClick={() => setExpandedId((prev) => (prev === job.id ? '' : job.id))}
            >
              <span>{isExpanded ? 'Less' : 'More'}</span>
              <ChevronDown
                size={14}
                className={'crq-expand-chev' + (isExpanded ? ' is-open' : '')}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              className="crq-action-link crq-mob-cta"
              onClick={(e) => onSelectJob(job, e.currentTarget)}
            >
              <span>{isTrackable ? 'Track' : 'Details'}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>
        </div>

        {isExpanded && (
          <ExpandedDetailsPanel
            job={job}
            site={siteById.get(job.siteId) || null}
            proName={proName}
            linkedComplaint={linkedComplaint}
          />
        )}
      </div>
    )
  }

  return (
    <div className="crq-table-section" ref={wrapRef}>
      <div className="crq-table-card">
        {/* Desktop Compact 6-Column Table */}
        <table className="crq-table">
          <thead>
            <tr>
              <th scope="col">Service / Ticket</th>
              <th scope="col">Site</th>
              <th scope="col">Scheduled</th>
              <th scope="col">Technician</th>
              <th scope="col">Status</th>
              <th scope="col" className="is-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {groupBy !== 'none' && groupedSections.length > 0
              ? groupedSections.map((grp) => {
                  const collapsed = Boolean(collapsedGroups[grp.key])
                  return (
                    <Fragment key={grp.key}>
                      <tr className="crq-group-head-row">
                        <td colSpan={6}>
                          <button
                            type="button"
                            className="crq-group-toggle"
                            aria-expanded={!collapsed}
                            onClick={() =>
                              setCollapsedGroups((prev) => ({
                                ...prev,
                                [grp.key]: !prev[grp.key],
                              }))
                            }
                          >
                            <span className="crq-group-label">
                              {grp.label} <span className="tabular-nums">({grp.totalCount})</span>
                            </span>
                            <ChevronDown
                              size={15}
                              className={'crq-expand-chev' + (!collapsed ? ' is-open' : '')}
                              aria-hidden="true"
                            />
                          </button>
                        </td>
                      </tr>
                      {!collapsed && grp.items.map(renderDesktopRow)}
                    </Fragment>
                  )
                })
              : rows.map(renderDesktopRow)}
          </tbody>
        </table>

        {/* Mobile Compact Request Cards */}
        <div className="crq-mobile-list">
          {groupBy !== 'none' && groupedSections.length > 0
            ? groupedSections.map((grp) => {
                const collapsed = Boolean(collapsedGroups[grp.key])
                return (
                  <div key={grp.key} className="crq-mob-group">
                    <button
                      type="button"
                      className="crq-group-toggle"
                      aria-expanded={!collapsed}
                      onClick={() =>
                        setCollapsedGroups((prev) => ({
                          ...prev,
                          [grp.key]: !prev[grp.key],
                        }))
                      }
                    >
                      <span className="crq-group-label">
                        {grp.label} <span className="tabular-nums">({grp.totalCount})</span>
                      </span>
                      <ChevronDown
                        size={15}
                        className={'crq-expand-chev' + (!collapsed ? ' is-open' : '')}
                        aria-hidden="true"
                      />
                    </button>
                    {!collapsed && grp.items.map(renderMobileCard)}
                  </div>
                )
              })
            : rows.map(renderMobileCard)}
        </div>
      </div>

      {/* Pagination Bar */}
      <div className="crq-pagination">
        <div className="crq-pag-info">
          <span className="tabular-nums">
            Showing {startIdx}–{endIdx} of {totalFiltered} {totalFiltered === 1 ? 'request' : 'requests'}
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
              <span>Previous</span>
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
