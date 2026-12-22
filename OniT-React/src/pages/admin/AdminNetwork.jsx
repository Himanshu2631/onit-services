import { useMemo, useState } from 'react'
import { CheckCircle2, Download, Star, X } from 'lucide-react'
import { usePlatform } from '../../context/AppContext'
import { getServiceById, serviceCatalog } from '../../data/catalog'
import { StatusBadge } from '../../components/common/DashboardUI'
import { toCsv, triggerCsvDownload } from '../../utils/csv'
import { countOpenJobsForProvider } from '../../utils/dispatch'
import { isInvoiceOverdue } from '../../utils/clientAnalytics'
import { classifyOemWarranty, computeTicketTat } from '../../utils/oemAnalytics'
import { computeProviderReviews, KYC_DOC_SLOTS } from '../../utils/providerAnalytics'
import { formatInr, hasAdminPermission, maskEmail, maskPhone } from '../../utils/adminConfig'

// ---------- 9. Customers ----------
export function AdminCustomers() {
  const { state, actions } = usePlatform()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedId, setSelectedId] = useState('')
  const canEdit = hasAdminPermission(state.adminRoleProfile, 'edit')

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.customers
      .map((c) => {
        const jobs = state.jobs.filter((j) => j.ownerRole === 'customer' && j.ownerId === c.id)
        const completed = jobs.filter((j) => j.status === 'completed').length
        const openComplaints = state.complaints.filter(
          (cm) => cm.raisedById === c.id && !['resolved', 'closed'].includes(cm.status),
        ).length
        const lastTs = jobs.reduce((m, j) => Math.max(m, j.updatedAt || j.createdAt || 0), 0)
        return {
          ...c,
          status: c.accountStatus || 'active',
          totalBookings: jobs.length,
          completed,
          openComplaints,
          lastTs,
        }
      })
      .filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false
        if (!q) return true
        return c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)
      })
  }, [state.customers, state.jobs, state.complaints, query, statusFilter])

  const selected = rows.find((r) => r.id === selectedId) || null

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Customers</h1>
          <p>View customer records, booking history and simulated account statuses.</p>
        </div>
      </header>

      <div className="adm-card adm-toolbar-card">
        <div className="adm-filters-inline">
          <input
            type="search"
            className="adm-input"
            placeholder="Search customer name or ID…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All accounts</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="adm-card adm-table-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Customer ID</th>
                <th>Name</th>
                <th>Masked Contact</th>
                <th>Total</th>
                <th>Completed</th>
                <th>Open Complaints</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="tabular-nums font-bold">{c.id}</td>
                  <td>{c.name}</td>
                  <td className="tabular-nums text-xs text-muted">
                    {maskPhone(c.phone)} · {maskEmail(c.email)}
                  </td>
                  <td className="tabular-nums">{c.totalBookings}</td>
                  <td className="tabular-nums">{c.completed}</td>
                  <td className="tabular-nums">{c.openComplaints}</td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td>
                    <button type="button" className="action text-xs" onClick={() => setSelectedId(c.id)}>
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="adm-drawer-layer" role="dialog" aria-modal="true" aria-label={selected.name}>
          <button type="button" className="adm-drawer-backdrop" onClick={() => setSelectedId('')} aria-label="Close" />
          <aside className="adm-drawer-panel">
            <header className="adm-drawer-head">
              <div>
                <h2>{selected.name}</h2>
                <small className="text-xs text-muted">{selected.id} · {maskPhone(selected.phone)}</small>
              </div>
              <button type="button" className="close" onClick={() => setSelectedId('')} aria-label="Close">
                <X size={18} />
              </button>
            </header>
            <div className="adm-drawer-body">
              <section className="adm-drawer-sec">
                <h3>Summary</h3>
                <p className="text-xs text-muted tabular-nums">
                  Bookings: {selected.totalBookings} · Completed: {selected.completed} · Reviews:{' '}
                  {state.reviews.filter((r) => r.customerId === selected.id).length} · Saved addresses:{' '}
                  {state.savedAddresses.filter((a) => a.ownerId === selected.id).length}
                </p>
              </section>
              <section className="adm-drawer-sec">
                <h3>Recent bookings</h3>
                <ul className="adm-mini-rows">
                  {state.jobs
                    .filter((j) => j.ownerRole === 'customer' && j.ownerId === selected.id)
                    .slice(0, 6)
                    .map((j) => (
                      <li key={j.id}>
                        <span>#{j.ref} · {getServiceById(j.serviceId)?.name}</span>
                        <StatusBadge status={j.status} />
                      </li>
                    ))}
                </ul>
              </section>
            </div>
            {canEdit && (
              <footer className="adm-drawer-foot">
                <button
                  type="button"
                  className={selected.status === 'active' ? 'danger-btn adm-btn-sm' : 'btn adm-btn-sm'}
                  onClick={() =>
                    actions.adminUpdateCustomerStatus(
                      selected.id,
                      selected.status === 'active' ? 'inactive' : 'active',
                    )
                  }
                >
                  {selected.status === 'active' ? 'Deactivate account (demo)' : 'Activate account (demo)'}
                </button>
              </footer>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}

// ---------- 10. Corporate Clients ----------
export function AdminClients() {
  const { state } = usePlatform()
  const [selectedId, setSelectedId] = useState('')
  const canExport = hasAdminPermission(state.adminRoleProfile, 'export')

  const rows = useMemo(
    () =>
      state.corporateClients.map((cl) => {
        const sites = state.clientSites.filter((s) => s.clientId === cl.id && !s.archived)
        const jobs = state.jobs.filter((j) => j.ownerRole === 'client' && j.ownerId === cl.id)
        const active = jobs.filter((j) => !['completed', 'cancelled'].includes(j.status)).length
        const invs = state.invoices.filter((i) => i.billedToId === cl.id && i.status !== 'void')
        const outstanding = invs
          .filter((i) => i.status !== 'paid')
          .reduce((s, i) => s + (i.balanceDue || 0), 0)
        const openCmp = state.complaints.filter(
          (c) => c.raisedById === cl.id && !['resolved', 'closed'].includes(c.status),
        ).length
        return { ...cl, sitesCount: sites.length, sites, totalJobs: jobs.length, active, outstanding, openCmp, jobs, invs }
      }),
    [state],
  )

  const selected = rows.find((r) => r.id === selectedId) || null

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Corporate Clients</h1>
          <p>Overview of business accounts, managed sites, tickets and outstanding balances.</p>
        </div>
        <button
          type="button"
          className="outline-btn adm-btn-sm"
          disabled={!canExport}
          onClick={() =>
            triggerCsvDownload(
              'onit-corporate-clients.csv',
              toCsv(
                ['Organization', 'Sites', 'Total Requests', 'Active Tickets', 'Outstanding', 'Open Complaints'],
                rows.map((r) => [r.companyName, r.sitesCount, r.totalJobs, r.active, r.outstanding, r.openCmp]),
              ),
            )
          }
        >
          <Download size={14} aria-hidden="true" />
          Export CSV
        </button>
      </header>

      <div className="adm-card adm-table-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Organization</th>
                <th>Sites</th>
                <th>Total Requests</th>
                <th>Active Tickets</th>
                <th>Outstanding</th>
                <th>Open Complaints</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.companyName}</strong></td>
                  <td className="tabular-nums">{r.sitesCount}</td>
                  <td className="tabular-nums">{r.totalJobs}</td>
                  <td className="tabular-nums">{r.active}</td>
                  <td className="tabular-nums">{formatInr(r.outstanding)}</td>
                  <td className="tabular-nums">{r.openCmp}</td>
                  <td><StatusBadge status="active" /></td>
                  <td>
                    <button type="button" className="action text-xs" onClick={() => setSelectedId(r.id)}>
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="adm-drawer-layer" role="dialog" aria-modal="true" aria-label={selected.companyName}>
          <button type="button" className="adm-drawer-backdrop" onClick={() => setSelectedId('')} aria-label="Close" />
          <aside className="adm-drawer-panel">
            <header className="adm-drawer-head">
              <div>
                <h2>{selected.companyName}</h2>
                <small className="text-xs text-muted">{selected.sitesCount} managed sites</small>
              </div>
              <button type="button" className="close" onClick={() => setSelectedId('')} aria-label="Close">
                <X size={18} />
              </button>
            </header>
            <div className="adm-drawer-body">
              <section className="adm-drawer-sec">
                <h3>Managed sites</h3>
                <ul className="adm-mini-rows">
                  {selected.sites.map((s) => (
                    <li key={s.id}>
                      <span>{s.name}</span>
                      <small className="tabular-nums text-muted">{s.pincode}</small>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="adm-drawer-sec">
                <h3>Recent requests</h3>
                <ul className="adm-mini-rows">
                  {selected.jobs.slice(0, 6).map((j) => (
                    <li key={j.id}>
                      <span>#{j.ref} · {getServiceById(j.serviceId)?.name}</span>
                      <StatusBadge status={j.status} />
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

// ---------- 11. OEMs & Manufacturers ----------
export function AdminOems() {
  const { state } = usePlatform()
  const [selectedId, setSelectedId] = useState('')

  const rows = useMemo(
    () =>
      state.oemCompanies.map((oem) => {
        const jobs = state.jobs.filter((j) => j.ownerRole === 'oem' && j.ownerId === oem.id)
        const activeWarranty = jobs.filter(
          (j) => classifyOemWarranty(j) === 'in_warranty' && !['completed', 'cancelled'].includes(j.status),
        ).length
        const overdue = jobs.filter(
          (j) => !['completed', 'cancelled'].includes(j.status) && computeTicketTat(j).status === 'overdue',
        ).length
        const resolvedDurs = jobs
          .filter((j) => j.status === 'completed' && j.completedAt && j.createdAt)
          .map((j) => (j.completedAt - j.createdAt) / 3600000)
        const avgTat =
          resolvedDurs.length > 0
            ? `${(resolvedDurs.reduce((a, b) => a + b, 0) / resolvedDurs.length).toFixed(1)}h`
            : '—'
        const invs = state.invoices.filter((i) => i.billedToId === oem.id && i.status !== 'void')
        const outstanding = invs
          .filter((i) => i.status !== 'paid')
          .reduce((s, i) => s + (i.balanceDue || 0), 0)
        const prodList = state.products.filter((p) => p.oemId === oem.id)
        return { ...oem, totalJobs: jobs.length, activeWarranty, overdue, avgTat, outstanding, jobs, prodList }
      }),
    [state],
  )

  const selected = rows.find((r) => r.id === selectedId) || null

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>OEMs &amp; Manufacturers</h1>
          <p>After-sales warranty calls, turnaround times and registered product portfolios.</p>
        </div>
      </header>

      <div className="adm-card adm-table-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Manufacturer</th>
                <th>Products</th>
                <th>Total Tickets</th>
                <th>Active Warranty</th>
                <th>Avg TAT</th>
                <th>Overdue</th>
                <th>Outstanding</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.companyName}</strong></td>
                  <td className="tabular-nums">{r.prodList.length}</td>
                  <td className="tabular-nums">{r.totalJobs}</td>
                  <td className="tabular-nums">{r.activeWarranty}</td>
                  <td className="tabular-nums">{r.avgTat}</td>
                  <td className="tabular-nums">{r.overdue}</td>
                  <td className="tabular-nums">{formatInr(r.outstanding)}</td>
                  <td>
                    <button type="button" className="action text-xs" onClick={() => setSelectedId(r.id)}>
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="adm-drawer-layer" role="dialog" aria-modal="true" aria-label={selected.companyName}>
          <button type="button" className="adm-drawer-backdrop" onClick={() => setSelectedId('')} aria-label="Close" />
          <aside className="adm-drawer-panel">
            <header className="adm-drawer-head">
              <div>
                <h2>{selected.companyName}</h2>
                <small className="text-xs text-muted">{selected.prodList.length} products · {selected.totalJobs} tickets</small>
              </div>
              <button type="button" className="close" onClick={() => setSelectedId('')} aria-label="Close">
                <X size={18} />
              </button>
            </header>
            <div className="adm-drawer-body">
              <section className="adm-drawer-sec">
                <h3>Registered products</h3>
                <ul className="adm-mini-rows">
                  {selected.prodList.map((p) => (
                    <li key={p.id}>
                      <span>{p.name} ({p.sku})</span>
                      <small className="text-muted">{p.archived ? 'Archived' : 'Active'}</small>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="adm-drawer-sec">
                <h3>Recent tickets</h3>
                <ul className="adm-mini-rows">
                  {selected.jobs.slice(0, 6).map((j) => (
                    <li key={j.id}>
                      <span>#{j.ref} · {j.taskLabel}</span>
                      <StatusBadge status={j.status} />
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

// ---------- 12. Service Providers (Technicians) ----------
export function AdminProviders() {
  const { state, actions } = usePlatform()
  const [query, setQuery] = useState('')
  const [skillFilter, setSkillFilter] = useState('all')
  const [availFilter, setAvailFilter] = useState('all')
  const [selectedId, setSelectedId] = useState('')
  const [toast, setToast] = useState('')
  const canEdit = hasAdminPermission(state.adminRoleProfile, 'edit')
  const canApprove = hasAdminPermission(state.adminRoleProfile, 'approve')

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.serviceProviders
      .map((p) => {
        const openJobs = countOpenJobsForProvider(p, state.jobs)
        const completed = state.jobs.filter(
          (j) => j.assignedProviderId === p.id && j.status === 'completed',
        ).length
        const earned = state.earnings
          .filter((e) => e.providerId === p.id)
          .reduce((s, e) => s + (e.payoutAmount || 0), 0)
        const reviewStats = computeProviderReviews(state.reviews, p.id)
        const kycDocs = state.providerKyc?.[p.id]?.docs || {}
        const pendingDocs = Object.values(kycDocs).filter((d) => d?.status === 'pending' || d?.status === 'submitted').length
        return {
          ...p,
          accountStatus: p.accountStatus || 'active',
          openJobs,
          completed,
          earned,
          rating: reviewStats.average ?? p.sampleRating,
          pendingDocs,
          kycDocs,
        }
      })
      .filter((p) => {
        if (skillFilter !== 'all' && !p.skills?.includes(skillFilter)) return false
        if (availFilter === 'available' && p.availability !== 'available') return false
        if (availFilter === 'offline' && p.availability !== 'offline') return false
        if (!q) return true
        return p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)
      })
  }, [state, query, skillFilter, availFilter])

  const selected = rows.find((r) => r.id === selectedId) || null

  function notify(msg) {
    setToast(msg)
    window.setTimeout(() => setToast(''), 3000)
  }

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Technician Management</h1>
          <p>Monitor workload, KYC verification, skills, coverage and availability across all portals.</p>
        </div>
      </header>

      {toast && (
        <div className="prof-saved-banner" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      <div className="adm-card adm-toolbar-card">
        <div className="adm-filters-inline">
          <input
            type="search"
            className="adm-input"
            placeholder="Search technician name…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className="adm-select" value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)}>
            <option value="all">All skills</option>
            {serviceCatalog.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <select className="adm-select" value={availFilter} onChange={(e) => setAvailFilter(e.target.value)}>
            <option value="all">All availability</option>
            <option value="available">Online</option>
            <option value="offline">Offline</option>
          </select>
        </div>
      </div>

      <div className="adm-card adm-table-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Provider</th>
                <th>Skills</th>
                <th>Availability</th>
                <th>Workload</th>
                <th>Completed</th>
                <th>Rating</th>
                <th>Earnings</th>
                <th>KYC</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    {p.accountStatus === 'inactive' && (
                      <small className="block text-[11px] text-error-fg">Deactivated</small>
                    )}
                  </td>
                  <td className="text-xs">
                    {(p.skills || []).slice(0, 2).map((s) => getServiceById(s)?.name || s).join(', ')}
                    {p.skills?.length > 2 ? ` +${p.skills.length - 2}` : ''}
                  </td>
                  <td><StatusBadge status={p.availability} /></td>
                  <td className="tabular-nums">{p.openJobs} / {p.maxOpenJobs ?? 4}</td>
                  <td className="tabular-nums">{p.completed}</td>
                  <td className="tabular-nums">
                    {p.rating ? (
                      <span className="inline-flex items-center gap-1">
                        <Star size={12} fill="#f5b233" stroke="#d99316" /> {p.rating}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="tabular-nums">{formatInr(p.earned)}</td>
                  <td>
                    <span className={'adm-pill ' + (p.pendingDocs > 0 ? 'is-warn' : 'is-ok')}>
                      {p.pendingDocs > 0 ? `${p.pendingDocs} pending` : 'Verified'}
                    </span>
                  </td>
                  <td>
                    <button type="button" className="action text-xs" onClick={() => setSelectedId(p.id)}>
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="adm-drawer-layer" role="dialog" aria-modal="true" aria-label={selected.name}>
          <button type="button" className="adm-drawer-backdrop" onClick={() => setSelectedId('')} aria-label="Close" />
          <aside className="adm-drawer-panel">
            <header className="adm-drawer-head">
              <div>
                <h2>{selected.name}</h2>
                <small className="text-xs text-muted">{selected.openJobs} / {selected.maxOpenJobs ?? 4} active jobs</small>
              </div>
              <button type="button" className="close" onClick={() => setSelectedId('')} aria-label="Close">
                <X size={18} />
              </button>
            </header>
            <div className="adm-drawer-body">
              {selected.openJobs > 0 && selected.accountStatus === 'active' && (
                <div className="adm-note-box">
                  This provider currently has {selected.openJobs} active job(s). Deactivating blocks
                  new assignments without deleting ongoing work.
                </div>
              )}

              {canEdit && (
                <section className="adm-drawer-sec">
                  <h3>Availability &amp; account status</h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="outline-btn adm-btn-xs"
                      disabled={selected.accountStatus === 'inactive'}
                      onClick={() => {
                        const next = selected.availability === 'available' ? 'offline' : 'available'
                        actions.setProviderAvailability(selected.id, next)
                        notify(`${selected.name} is now ${next}.`)
                      }}
                    >
                      Set {selected.availability === 'available' ? 'Offline' : 'Online'}
                    </button>
                    <button
                      type="button"
                      className={selected.accountStatus === 'active' ? 'danger-btn adm-btn-xs' : 'btn adm-btn-xs'}
                      onClick={() => {
                        const next = selected.accountStatus === 'active' ? 'inactive' : 'active'
                        actions.adminSetProviderStatus(selected.id, next)
                        notify(`${selected.name} marked ${next}.`)
                      }}
                    >
                      {selected.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </section>
              )}

              <section className="adm-drawer-sec">
                <h3>KYC documents (demo)</h3>
                <ul className="adm-mini-rows">
                  {KYC_DOC_SLOTS.map((slot) => {
                    const doc = selected.kycDocs?.[slot.key]
                    const status = doc?.status || 'missing'
                    return (
                      <li key={slot.key}>
                        <span>{slot.label}</span>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={status === 'missing' ? 'pending' : status} />
                          {canApprove && (
                            <button
                              type="button"
                              className="action text-xs"
                              onClick={() => {
                                actions.adminReviewKyc(selected.id, slot.key, status === 'approved' ? 'rejected' : 'approved')
                                notify(`Updated ${slot.label} for ${selected.name}.`)
                              }}
                            >
                              {status === 'approved' ? 'Reject' : 'Approve'}
                            </button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
