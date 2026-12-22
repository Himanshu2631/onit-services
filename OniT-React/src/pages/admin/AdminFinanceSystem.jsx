import { useMemo, useState } from 'react'
import { Download, Printer, RotateCcw, ShieldCheck, X } from 'lucide-react'
import { usePlatform } from '../../context/AppContext'
import { getServiceById } from '../../data/catalog'
import { StatusBadge } from '../../components/common/DashboardUI'
import { isInvoiceOverdue, getInvoiceDisplayStatus } from '../../utils/clientAnalytics'
import { toCsv, triggerCsvDownload } from '../../utils/csv'
import {
  ADMIN_PERMISSION_KEYS,
  ADMIN_ROLE_PROFILES,
  computeAdminReports,
  computeRevenueBreakdown,
  formatInr,
  hasAdminPermission,
} from '../../utils/adminConfig'

// ---------- 16. Payments & Invoices ----------
export function AdminPayments() {
  const { state } = usePlatform()
  const [sourceFilter, setSourceFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [previewInvId, setPreviewInvId] = useState('')
  const canExport = hasAdminPermission(state.adminRoleProfile, 'export')
  const PAGE_SIZE = 15

  const revenue = useMemo(
    () => computeRevenueBreakdown(state.invoices, state.earnings),
    [state.invoices, state.earnings],
  )

  const invoices = useMemo(() => {
    return state.invoices
      .filter((inv) => inv.status !== 'void')
      .map((inv) => {
        const job = state.jobs.find((j) => j.id === inv.jobId)
        const displayStatus = getInvoiceDisplayStatus(inv)
        const overdue = isInvoiceOverdue(inv)
        return {
          ...inv,
          source: job?.ownerRole || 'customer',
          jobRef: job?.ref || inv.jobId,
          displayStatus,
          overdue,
        }
      })
      .filter((inv) => {
        if (sourceFilter !== 'all' && inv.source !== sourceFilter) return false
        if (statusFilter === 'overdue' && !inv.overdue) return false
        if (statusFilter === 'paid' && inv.status !== 'paid') return false
        if (statusFilter === 'unpaid' && inv.status === 'paid') return false
        return true
      })
      .sort((a, b) => (b.issuedAt || 0) - (a.issuedAt || 0))
  }, [state.invoices, state.jobs, sourceFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(invoices.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageInvoices = invoices.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const previewInv = invoices.find((i) => i.id === previewInvId) || null

  function exportInvoices() {
    const headers = ['Invoice ID', 'Ticket', 'Source', 'Total', 'Advance Paid', 'Balance Due', 'Status']
    const rows = invoices.map((i) => [
      i.id,
      i.jobRef,
      i.source,
      i.total || 0,
      i.advancePaid || 0,
      i.balanceDue || 0,
      i.displayStatus,
    ])
    triggerCsvDownload('onit-admin-invoices.csv', toCsv(headers, rows))
  }

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Payments &amp; Invoices</h1>
          <p>
            Unified financial overview distinguishing collected revenue, outstanding balances and
            provider payouts without double counting.
          </p>
        </div>
        <button
          type="button"
          className="outline-btn adm-btn-sm"
          disabled={!canExport || invoices.length === 0}
          onClick={exportInvoices}
        >
          <Download size={14} aria-hidden="true" />
          Export CSV
        </button>
      </header>

      <div className="adm-kpi-grid adm-kpi-4">
        <div className="adm-kpi-card">
          <span className="adm-kpi-top">Collected revenue</span>
          <strong className="adm-kpi-val tabular-nums">{formatInr(revenue.collected)}</strong>
          <small className="adm-kpi-sub">{revenue.paidCount} paid invoices</small>
        </div>
        <div className="adm-kpi-card">
          <span className="adm-kpi-top">Outstanding balance</span>
          <strong className="adm-kpi-val tabular-nums">{formatInr(revenue.outstanding)}</strong>
          <small className="adm-kpi-sub">{revenue.unpaidCount} unpaid invoices</small>
        </div>
        <div className="adm-kpi-card">
          <span className="adm-kpi-top">Overdue amount</span>
          <strong className="adm-kpi-val tabular-nums text-error-fg">{formatInr(revenue.overdue)}</strong>
          <small className="adm-kpi-sub">{revenue.overdueCount} overdue</small>
        </div>
        <div className="adm-kpi-card">
          <span className="adm-kpi-top">Provider payouts</span>
          <strong className="adm-kpi-val tabular-nums">{formatInr(revenue.providerEarningsTotal)}</strong>
          <small className="adm-kpi-sub">{formatInr(revenue.pendingSettlements)} pending settlement</small>
        </div>
      </div>

      <div className="adm-card adm-toolbar-card">
        <div className="adm-filters-inline">
          <select
            className="adm-select"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All sources</option>
            <option value="customer">Customer charges</option>
            <option value="client">Corporate invoices</option>
            <option value="oem">OEM invoices</option>
          </select>
          <select
            className="adm-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All statuses</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
      </div>

      <div className="adm-card adm-table-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Invoice ID</th>
                <th>Ticket</th>
                <th>Source</th>
                <th>Total</th>
                <th>Advance</th>
                <th>Balance Due</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pageInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="adm-empty-cell">No invoices match your filters.</td>
                </tr>
              ) : (
                pageInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="tabular-nums font-bold">{inv.id}</td>
                    <td className="tabular-nums">#{inv.jobRef}</td>
                    <td><span className="adm-source-pill">{inv.source}</span></td>
                    <td className="tabular-nums">{formatInr(inv.total)}</td>
                    <td className="tabular-nums">{formatInr(inv.advancePaid)}</td>
                    <td className="tabular-nums">{formatInr(inv.balanceDue)}</td>
                    <td><StatusBadge status={inv.overdue ? 'overdue' : inv.status} /></td>
                    <td>
                      <button type="button" className="action text-xs" onClick={() => setPreviewInvId(inv.id)}>
                        Preview
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="adm-pagination">
          <span className="text-xs text-muted tabular-nums">
            Page {safePage} of {totalPages} ({invoices.length} invoices)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="outline-btn adm-btn-xs"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="outline-btn adm-btn-xs"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {previewInv && (
        <div className="adm-drawer-layer" role="dialog" aria-modal="true" aria-label={`Invoice ${previewInv.id}`}>
          <button type="button" className="adm-drawer-backdrop" onClick={() => setPreviewInvId('')} aria-label="Close" />
          <aside className="adm-drawer-panel">
            <header className="adm-drawer-head">
              <div>
                <h2>Demo Invoice {previewInv.id}</h2>
                <small className="text-xs text-muted">Ticket #{previewInv.jobRef} · {previewInv.source}</small>
              </div>
              <button type="button" className="close" onClick={() => setPreviewInvId('')} aria-label="Close">
                <X size={18} />
              </button>
            </header>
            <div className="adm-drawer-body adm-print-area">
              <dl className="adm-dl">
                <div><dt>Invoice ID</dt><dd className="tabular-nums">{previewInv.id}</dd></div>
                <div><dt>Booking Ref</dt><dd className="tabular-nums">#{previewInv.jobRef}</dd></div>
                <div><dt>Status</dt><dd><StatusBadge status={previewInv.overdue ? 'overdue' : previewInv.status} /></dd></div>
                <div><dt>Total</dt><dd className="tabular-nums font-bold">{formatInr(previewInv.total)}</dd></div>
                <div><dt>Advance Paid</dt><dd className="tabular-nums">{formatInr(previewInv.advancePaid)}</dd></div>
                <div><dt>Balance Due</dt><dd className="tabular-nums">{formatInr(previewInv.balanceDue)}</dd></div>
              </dl>
              <p className="adm-note-box">
                Demonstration billing record only — no real payment gateway transactions are
                processed in Stage 11.3.
              </p>
            </div>
            <footer className="adm-drawer-foot">
              <button type="button" className="btn adm-btn-sm" onClick={() => window.print()}>
                <Printer size={14} aria-hidden="true" />
                Print invoice
              </button>
            </footer>
          </aside>
        </div>
      )}
    </div>
  )
}

// ---------- 17. Business Reports ----------
export function AdminReports() {
  const { state } = usePlatform()
  const report = useMemo(() => computeAdminReports(state), [state])
  const canExport = hasAdminPermission(state.adminRoleProfile, 'export')

  function exportSummaryCsv() {
    const rows = [
      ['Total bookings', report.totalJobs],
      ['Completion rate', report.completionRate !== null ? `${report.completionRate}%` : 'N/A'],
      ['Cancellation rate', report.cancellationRate !== null ? `${report.cancellationRate}%` : 'N/A'],
      ['Avg resolution time (hours)', report.avgResolutionHours ?? 'N/A'],
      ['Complaints resolved', `${report.resolvedComplaints}/${report.totalComplaints}`],
      ['Collected revenue (INR)', report.financial.collected],
      ['Outstanding balance (INR)', report.financial.outstanding],
      ['Overdue amount (INR)', report.financial.overdue],
      ['Provider payouts (INR)', report.financial.providerEarningsTotal],
    ]
    triggerCsvDownload('onit-admin-report.csv', toCsv(['Metric', 'Value'], rows))
  }

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Business Reports</h1>
          <p>Live operational, quality and financial metrics derived from shared records.</p>
        </div>
        <button
          type="button"
          className="outline-btn adm-btn-sm"
          disabled={!canExport}
          onClick={exportSummaryCsv}
        >
          <Download size={14} aria-hidden="true" />
          Export CSV
        </button>
      </header>

      <div className="adm-kpi-grid adm-kpi-4">
        <div className="adm-kpi-card">
          <span className="adm-kpi-top">Completion rate</span>
          <strong className="adm-kpi-val tabular-nums">
            {report.completionRate !== null ? `${report.completionRate}%` : '—'}
          </strong>
          <small className="adm-kpi-sub">{report.totalJobs} total bookings</small>
        </div>
        <div className="adm-kpi-card">
          <span className="adm-kpi-top">Cancellation rate</span>
          <strong className="adm-kpi-val tabular-nums">
            {report.cancellationRate !== null ? `${report.cancellationRate}%` : '—'}
          </strong>
          <small className="adm-kpi-sub">Shared dataset</small>
        </div>
        <div className="adm-kpi-card">
          <span className="adm-kpi-top">Avg resolution</span>
          <strong className="adm-kpi-val tabular-nums">
            {report.avgResolutionHours !== null ? `${report.avgResolutionHours}h` : '—'}
          </strong>
          <small className="adm-kpi-sub">Created → completed</small>
        </div>
        <div className="adm-kpi-card">
          <span className="adm-kpi-top">Complaint resolution</span>
          <strong className="adm-kpi-val tabular-nums">
            {report.complaintResolutionRate !== null ? `${report.complaintResolutionRate}%` : '—'}
          </strong>
          <small className="adm-kpi-sub">
            {report.resolvedComplaints} of {report.totalComplaints} resolved
          </small>
        </div>
      </div>

      <div className="adm-chart-row">
        <section className="adm-card">
          <div className="adm-card-head"><h2>Bookings by service</h2></div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Service</th><th>Total</th><th>Completed</th></tr>
              </thead>
              <tbody>
                {report.byService.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td className="tabular-nums">{s.bookings}</td>
                    <td className="tabular-nums">{s.completed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head"><h2>Review rating distribution</h2></div>
          <ul className="adm-mini-rows">
            {report.ratingCounts.map((r) => (
              <li key={r.stars}>
                <span>{r.stars} stars</span>
                <strong className="tabular-nums">{r.count} review{r.count === 1 ? '' : 's'}</strong>
              </li>
            ))}
          </ul>
          <div className="adm-card-head mt-5"><h2>Bookings by source</h2></div>
          <ul className="adm-mini-rows">
            {report.bySource.map((s) => (
              <li key={s.key}>
                <span>{s.name}</span>
                <strong className="tabular-nums">{s.value}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

// ---------- 18. Administrative Activity Log ----------
export function AdminActivityLog() {
  const { state } = usePlatform()
  const [query, setQuery] = useState('')
  const [entityFilter, setEntityFilter] = useState('all')

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (state.adminActivityLog || []).filter((e) => {
      if (entityFilter !== 'all' && e.entityType !== entityFilter) return false
      if (!q) return true
      return (
        (e.action || '').toLowerCase().includes(q) ||
        (e.entityId || '').toLowerCase().includes(q) ||
        (e.actor || '').toLowerCase().includes(q) ||
        (e.newValue || '').toLowerCase().includes(q)
      )
    })
  }, [state.adminActivityLog, query, entityFilter])

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Activity Log</h1>
          <p>Local demonstration log recording administrative assignments, moderations and edits.</p>
        </div>
      </header>

      <div className="adm-card adm-toolbar-card">
        <div className="adm-filters-inline">
          <input
            type="search"
            className="adm-input"
            placeholder="Search action, entity ID or admin…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className="adm-select" value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)}>
            <option value="all">All categories</option>
            <option value="booking">Bookings</option>
            <option value="provider">Providers</option>
            <option value="customer">Customers</option>
            <option value="service">Services</option>
            <option value="complaint">Complaints</option>
            <option value="review">Reviews</option>
            <option value="settings">Settings</option>
          </select>
        </div>
      </div>

      <div className="adm-card adm-table-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Event ID</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Previous → New</th>
                <th>Admin</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="adm-empty-cell">
                    No administrative actions recorded yet. Try assigning a technician, moderating a
                    review, or updating a service price.
                  </td>
                </tr>
              ) : (
                entries.map((ev) => (
                  <tr key={ev.id}>
                    <td className="tabular-nums font-bold">{ev.id}</td>
                    <td>{ev.action}</td>
                    <td className="tabular-nums">{ev.entityId}</td>
                    <td className="text-xs text-muted">
                      {ev.previousValue ? `${ev.previousValue} → ` : ''}
                      <strong className="text-ink">{ev.newValue || '—'}</strong>
                    </td>
                    <td>{ev.actor}</td>
                    <td className="tabular-nums whitespace-nowrap text-xs text-muted">
                      {new Date(ev.timestamp).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ---------- 19. Settings & Simulated Permission Matrix ----------
export function AdminSettings() {
  const { state, actions, open } = usePlatform()
  const activeProfileId = state.adminRoleProfile || 'super_admin'

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Settings &amp; Permissions</h1>
          <p>
            Simulated role permission matrix for prototype preview. Frontend checks are not secure
            backend authorization.
          </p>
        </div>
      </header>

      <section className="adm-card">
        <div className="adm-card-head">
          <h2>Active permission preview</h2>
          <span className="adm-sim-pill">Simulation Mode</span>
        </div>
        <div className="adm-seg-group mb-4">
          {ADMIN_ROLE_PROFILES.map((p) => (
            <button
              key={p.id}
              type="button"
              className={'adm-seg-btn' + (activeProfileId === p.id ? ' is-active' : '')}
              onClick={() => actions.adminSetRoleProfile(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Role profile</th>
                {ADMIN_PERMISSION_KEYS.map((k) => (
                  <th key={k} className="capitalize">{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ADMIN_ROLE_PROFILES.map((p) => (
                <tr key={p.id} className={activeProfileId === p.id ? 'adm-row-selected' : ''}>
                  <td>
                    <strong>{p.label}</strong>
                    <small className="block text-xs text-muted">{p.description}</small>
                  </td>
                  {ADMIN_PERMISSION_KEYS.map((k) => (
                    <td key={k}>
                      <span className={'adm-pill ' + (p.permissions[k] ? 'is-ok' : 'is-off')}>
                        {p.permissions[k] ? 'Allowed' : 'Blocked'}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="adm-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="inline-flex items-center gap-2">
              <ShieldCheck size={18} className="text-brand" aria-hidden="true" />
              Demonstration data reset
            </h2>
            <p className="text-sm text-muted mt-1">
              Restore the initial curated bookings, reviews, services and activity log in this browser.
            </p>
          </div>
          <button
            type="button"
            className="danger-btn adm-btn-sm"
            onClick={() => open('reset')}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset demo data
          </button>
        </div>
      </section>
    </div>
  )
}
