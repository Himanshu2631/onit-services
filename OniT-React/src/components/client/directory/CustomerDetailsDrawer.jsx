import { useEffect, useId, useRef } from 'react'
import { Building2, Mail, MapPin, Phone, Plus, X } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import {
  computeCustomerJobStats,
  formatShortDate,
  getPersonInitials,
} from '../../../utils/corporateDirectory'
import { StatusBadge } from '../../common/DashboardUI'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function CustomerDetailsDrawer({
  customer,
  sites = [],
  jobs = [],
  onClose,
  onEditCustomer,
  onNewRequest,
}) {
  const titleId = useId()
  const closeBtnRef = useRef(null)

  useEffect(() => {
    if (!customer) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeBtnRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [customer, onClose])

  if (!customer) return null

  const site = customer.siteId ? sites.find((s) => s.id === customer.siteId) : null
  const stats = computeCustomerJobStats(customer, jobs)

  return (
    <div className="cd-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="cd-drawer-backdrop" aria-label="Close customer details" onClick={onClose} />
      <aside className="cd-drawer-panel">
        <header className="cd-drawer-head">
          <div className="cd-cust-head">
            <span className="cd-avatar is-lg" aria-hidden="true">
              {getPersonInitials(customer.name)}
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="cd-drawer-title">{customer.name}</h2>
              {customer.archived && <span className="cd-archived-badge mt-1">Archived</span>}
            </div>
          </div>
          <button ref={closeBtnRef} type="button" className="cd-drawer-close" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="cd-drawer-body">
          <section className="cd-drawer-sec">
            <h3 className="cd-sec-label">Contact &amp; address</h3>
            <div className="cd-info-stack">
              {customer.phone && (
                <span className="cd-info-row tabular-nums">
                  <Phone size={15} aria-hidden="true" />
                  {customer.phone}
                </span>
              )}
              {customer.email && (
                <span className="cd-info-row">
                  <Mail size={15} aria-hidden="true" />
                  {customer.email}
                </span>
              )}
              <span className="cd-info-row">
                <MapPin size={15} aria-hidden="true" />
                <span>
                  {customer.address} ({[customer.city, customer.pincode].filter(Boolean).join(' · ')})
                </span>
              </span>
              {site && (
                <span className="cd-info-row">
                  <Building2 size={15} aria-hidden="true" />
                  <span>Associated site: <strong>{site.name}</strong></span>
                </span>
              )}
            </div>
          </section>

          <section className="cd-drawer-sec">
            <h3 className="cd-sec-label">Service activity</h3>
            <div className="cd-activity-grid">
              <div>
                <strong className="tabular-nums">{stats.active}</strong>
                <span>Active</span>
              </div>
              <div>
                <strong className="tabular-nums">{stats.completed}</strong>
                <span>Completed</span>
              </div>
              <div>
                <strong className="tabular-nums">{stats.total}</strong>
                <span>Total</span>
              </div>
            </div>
          </section>

          <section className="cd-drawer-sec">
            <h3 className="cd-sec-label">Recent service history</h3>
            {stats.linkedJobs.length === 0 ? (
              <p className="cd-muted-note">No service requests linked to this customer yet.</p>
            ) : (
              <div className="cd-recent-list">
                {stats.linkedJobs.slice(0, 4).map((job) => (
                  <div key={job.id} className="cd-recent-row">
                    <span className="cd-svc-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={job.serviceId}
                        size={26}
                        className="cd-svc-img"
                        fallbackClassName="cd-svc-fallback"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <strong>{job.taskLabel || getServiceById(job.serviceId)?.name}</strong>
                      <small className="tabular-nums">
                        #{job.ref} · {formatShortDate(job.createdAt)}
                      </small>
                    </div>
                    <StatusBadge status={job.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <footer className="cd-drawer-foot">
          <button
            type="button"
            className="cd-btn-outline"
            onClick={() => {
              onClose()
              onEditCustomer(customer)
            }}
          >
            Edit customer
          </button>
          {!customer.archived && (
            <button
              type="button"
              className="cd-btn-primary"
              onClick={() => {
                onClose()
                onNewRequest(customer)
              }}
            >
              <Plus size={15} aria-hidden="true" />
              <span>New request</span>
            </button>
          )}
        </footer>
      </aside>
    </div>
  )
}
