import { useEffect, useRef, useState } from 'react'
import { MoreVertical, Plus, Users } from 'lucide-react'
import {
  computeCustomerJobStats,
  formatShortDate,
  getPersonInitials,
} from '../../../utils/corporateDirectory'

export default function CustomerTable({
  customers = [],
  sites = [],
  jobs = [],
  totalCustomers = 0,
  onAddCustomer,
  onSelectCustomer,
  onEditCustomer,
  onArchiveCustomer,
  onRestoreCustomer,
  onNewRequest,
}) {
  const [openMenuId, setOpenMenuId] = useState('')
  const wrapRef = useRef(null)
  const siteMap = new Map((Array.isArray(sites) ? sites : []).map((s) => [s.id, s]))

  useEffect(() => {
    if (!openMenuId) return undefined
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpenMenuId('')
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

  if (totalCustomers === 0) {
    return (
      <section className="cd-empty-state">
        <span className="cd-empty-icon" aria-hidden="true">
          <Users size={26} strokeWidth={1.8} />
        </span>
        <h2>No customers added yet.</h2>
        <p>Add customers to manage service requests on their behalf.</p>
        <button type="button" className="cd-btn-primary" onClick={onAddCustomer}>
          <Plus size={16} aria-hidden="true" />
          <span>Add customer</span>
        </button>
      </section>
    )
  }

  if (customers.length === 0) {
    return (
      <section className="cd-empty-state" role="status">
        <h2>No matching customers found.</h2>
        <p>Try adjusting your search or filter selections.</p>
      </section>
    )
  }

  return (
    <div className="cd-table-card" ref={wrapRef}>
      <table className="cd-table">
        <thead>
          <tr>
            <th scope="col">Customer</th>
            <th scope="col">Location</th>
            <th scope="col">Associated site</th>
            <th scope="col" className="is-num">Service requests</th>
            <th scope="col">Last service</th>
            <th scope="col" className="is-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => {
            const site = customer.siteId ? siteMap.get(customer.siteId) : null
            const stats = computeCustomerJobStats(customer, jobs)
            const menuOpen = openMenuId === customer.id

            return (
              <tr
                key={customer.id}
                className="cd-table-row"
                onClick={(e) => onSelectCustomer(customer, e.currentTarget)}
              >
                <td>
                  <div className="cd-tbl-primary">
                    <span className="cd-avatar" aria-hidden="true">
                      {getPersonInitials(customer.name)}
                    </span>
                    <div className="min-w-0">
                      <strong>{customer.name}</strong>
                      <small className="tabular-nums block text-muted">
                        {customer.phone || customer.email || '—'}
                      </small>
                    </div>
                  </div>
                </td>
                <td className="tabular-nums">
                  {[customer.city, customer.pincode].filter(Boolean).join(' · ')}
                </td>
                <td>{site?.name || '—'}</td>
                <td className="is-num tabular-nums font-semibold">{stats.total}</td>
                <td className="tabular-nums">{formatShortDate(stats.lastServiceAt)}</td>
                <td className="is-right" onClick={(e) => e.stopPropagation()}>
                  <div className="cd-row-actions">
                    <button
                      type="button"
                      className="cd-foot-link"
                      onClick={() => onSelectCustomer(customer)}
                    >
                      View details
                    </button>
                    {!customer.archived && (
                      <button
                        type="button"
                        className="cd-foot-btn is-compact"
                        onClick={() => onNewRequest(customer)}
                      >
                        New request
                      </button>
                    )}
                    <div className="cd-menu-wrap is-inline">
                      <button
                        type="button"
                        className="cd-menu-btn"
                        aria-label={`More actions for ${customer.name}`}
                        aria-expanded={menuOpen}
                        onClick={() => setOpenMenuId((prev) => (prev === customer.id ? '' : customer.id))}
                      >
                        <MoreVertical size={16} aria-hidden="true" />
                      </button>
                      {menuOpen && (
                        <div className="cd-menu-popover" role="menu">
                          <button type="button" role="menuitem" onClick={() => { setOpenMenuId(''); onEditCustomer(customer) }}>
                            Edit customer
                          </button>
                          {customer.archived ? (
                            <button type="button" role="menuitem" onClick={() => { setOpenMenuId(''); onRestoreCustomer(customer) }}>
                              Restore customer
                            </button>
                          ) : (
                            <button type="button" role="menuitem" className="is-danger" onClick={() => { setOpenMenuId(''); onArchiveCustomer(customer) }}>
                              Archive customer
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {/* Mobile Stacked Rows */}
      <div className="cd-mobile-list">
        {customers.map((customer) => {
          const site = customer.siteId ? siteMap.get(customer.siteId) : null
          const stats = computeCustomerJobStats(customer, jobs)
          return (
            <button
              key={customer.id}
              type="button"
              className="cd-mob-row"
              onClick={(e) => onSelectCustomer(customer, e.currentTarget)}
            >
              <div className="cd-mob-top">
                <strong>{customer.name}</strong>
                {customer.archived && <span className="cd-archived-badge">Archived</span>}
              </div>
              <span className="cd-mob-sub tabular-nums">
                {[customer.city, customer.pincode].filter(Boolean).join(' · ')}
                {site ? ` · ${site.name}` : ''}
              </span>
              <span className="cd-mob-stats tabular-nums">
                <span>Requests: <b>{stats.total}</b></span>
                <span>Last: <b>{formatShortDate(stats.lastServiceAt)}</b></span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
