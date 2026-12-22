import { useMemo, useState } from 'react'
import { Archive, Building2, Check, Download, MapPin, Printer, RotateCcw } from 'lucide-react'
import { areas, getServiceById, pins, serviceCatalog } from '../../data/catalog'
import { searchPublicTechnicians } from '../../utils/dispatch'
import {
  computeReportSummary,
  getInvoiceDisplayStatus,
} from '../../utils/clientAnalytics'
import { toCsv, triggerCsvDownload } from '../../utils/csv'
import { usePlatform } from '../../context/AppContext'
import { DataTable, EmptyState, KpiCard, SearchInput, StatusBadge } from '../../components/common/DashboardUI'

export function ClientSitesView({ clientId, sites, jobs, onSelectSiteFilter }) {
  const { state, actions } = usePlatform()
  const [search, setSearch] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [name, setName] = useState('')
  const [city, setCity] = useState('Noida')
  const [address, setAddress] = useState('')
  const [pincode, setPincode] = useState('201309')
  const [contactName, setContactName] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [error, setError] = useState('')

  const visible = sites.filter((s) => {
    if (!showArchived && s.archived) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      s.name.toLowerCase().includes(q) ||
      s.city.toLowerCase().includes(q) ||
      s.pincode.includes(q)
    )
  })

  function startEdit(site) {
    setEditingId(site.id)
    setName(site.name)
    setCity(site.city)
    setAddress(site.address)
    setPincode(site.pincode)
    setContactName(site.contactName || '')
    setContactPhone(site.contactPhone || '')
    setError('')
  }

  function handleSave(e) {
    e.preventDefault()
    if (!name.trim() || !address.trim() || !/^\d{6}$/.test(pincode)) {
      setError('Enter site name, address and a valid 6-digit PIN code.')
      return
    }
    const areaIndex = Math.max(0, pins.indexOf(pincode))
    if (editingId) {
      actions.updateClientSite({
        id: editingId,
        name,
        city,
        address,
        pincode,
        areaIndex,
        contactName,
        contactPhone,
      })
    } else {
      actions.addClientSite({
        clientId,
        name,
        city,
        address,
        pincode,
        areaIndex,
        contactName,
        contactPhone,
      })
    }
    setEditingId('')
    setName('')
    setAddress('')
    setContactName('')
    setContactPhone('')
    setError('')
  }

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Sites &amp; Customers</h1>
          <small>
            Archiving or editing a site never deletes or alters historical booking snapshots.
          </small>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search site, city or PIN…" />
          <label className="inline-flex items-center gap-2 text-xs font-bold text-muted">
            <input
              type="checkbox"
              className="size-4 accent-brand"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />
            Show archived
          </label>
        </div>
      </div>

      <form className="box" onSubmit={handleSave} noValidate>
        <h3>{editingId ? 'Edit site' : 'Add business location'}</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-sm font-bold">
            Site name
            <input className="ds-select" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Vaishali Block C" />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            City
            <input className="ds-select" value={city} onChange={(e) => setCity(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            PIN code
            <input
              className="ds-select tabular-nums"
              inputMode="numeric"
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </label>
          <label className="grid gap-1 text-sm font-bold sm:col-span-2">
            Address
            <input className="ds-select" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Building, floor, street" />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Site contact (fictional)
            <input className="ds-select" value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Name" />
          </label>
        </div>
        {error && (
          <p className="text-xs font-bold text-error-fg" role="alert">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button type="submit" className="btn b2b-action-btn">
            {editingId ? 'Update site' : 'Add site'}
          </button>
          {editingId && (
            <button
              type="button"
              className="outline-btn b2b-action-btn"
              onClick={() => {
                setEditingId('')
                setName('')
                setAddress('')
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="grid gap-3 md:grid-cols-2">
        {visible.map((site) => {
          const siteJobs = jobs.filter((j) => j.siteId === site.id)
          const activeCount = siteJobs.filter((j) => !['completed', 'cancelled'].includes(j.status)).length
          const completedCount = siteJobs.filter((j) => j.status === 'completed').length
          const covered = Boolean(state.pincodeCoverage.find((p) => p.pincode === site.pincode && p.active))
          return (
            <article key={site.id} className={'box' + (site.archived ? ' opacity-70' : '')}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <strong className="inline-flex items-center gap-1.5">
                    <Building2 size={15} className="text-brand" aria-hidden="true" />
                    {site.name}
                  </strong>
                  <small>
                    {site.city} · {site.pincode}
                  </small>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {site.isDefault && <span className="badge badge-completed">Default</span>}
                  {site.archived ? (
                    <span className="badge badge-cancelled">Archived</span>
                  ) : (
                    <StatusBadge status={covered ? 'active' : 'pending'} />
                  )}
                </div>
              </div>
              <p className="text-sm text-ink-secondary">{site.address}</p>
              <div className="flex flex-wrap gap-4 text-xs font-bold text-muted tabular-nums">
                <span>Active: {activeCount}</span>
                <span>Completed: {completedCount}</span>
                {site.contactName && <span>Contact: {site.contactName}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-line text-xs">
                <button
                  type="button"
                  className="action"
                  onClick={() => onSelectSiteFilter(site.id)}
                >
                  View requests
                </button>
                {!site.archived && !site.isDefault && (
                  <button
                    type="button"
                    className="action"
                    onClick={() => actions.setDefaultClientSite(site.id, clientId)}
                  >
                    Set default
                  </button>
                )}
                {!site.archived && (
                  <button type="button" className="action" onClick={() => startEdit(site)}>
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  className="inline-flex items-center gap-1 font-bold text-muted hover:text-ink ml-auto"
                  onClick={() => actions.archiveClientSite(site.id, clientId, !site.archived)}
                >
                  {site.archived ? (
                    <>
                      <RotateCcw size={13} aria-hidden="true" />
                      Restore
                    </>
                  ) : (
                    <>
                      <Archive size={13} aria-hidden="true" />
                      Archive
                    </>
                  )}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

export function ClientCoverageView({ onNewRequest }) {
  const { state } = usePlatform()
  const [pinQuery, setPinQuery] = useState('')

  const filtered = state.pincodeCoverage.filter((entry) => {
    const q = pinQuery.trim().toLowerCase()
    if (!q) return true
    return entry.pincode.includes(q) || entry.areaName.toLowerCase().includes(q)
  })

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Service Coverage</h1>
          <small>Technician counts exclude personal contact details.</small>
        </div>
        <SearchInput value={pinQuery} onChange={setPinQuery} placeholder="Search PIN or area…" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching PIN coverage"
          body="Try 201014 (Indirapuram), 201309 (Noida Sector 62) or 201010 (Vaishali)."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((entry) => {
            const pros = entry.active
              ? searchPublicTechnicians(state.serviceProviders, {
                  pincode: entry.pincode,
                  availability: 'available',
                })
              : []
            return (
              <article key={entry.pincode} className="box justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="inline-flex items-center gap-1.5 tabular-nums">
                      <MapPin size={15} className="text-brand" aria-hidden="true" />
                      {entry.areaName} ({entry.pincode})
                    </strong>
                    <StatusBadge status={entry.active ? 'active' : 'pending'} />
                  </div>
                  <small className="mt-1">{entry.city}</small>
                  <p className="text-sm text-ink-secondary mt-3 tabular-nums">
                    {entry.active
                      ? `${pros.length} eligible professionals · ${entry.serviceIds.length} mapped categories`
                      : 'Planned expansion area — not active in demo coverage.'}
                  </p>
                </div>
                {entry.active && (
                  <button
                    type="button"
                    className="outline-btn b2b-action-btn mt-3"
                    onClick={onNewRequest}
                  >
                    Create request
                  </button>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function ClientInvoicesView({ invoices, jobs }) {
  const [filter, setFilter] = useState('all')
  const [previewInv, setPreviewInv] = useState(null)

  const enriched = useMemo(
    () =>
      invoices.map((inv) => {
        const job = jobs.find((j) => j.id === inv.jobId)
        const displayStatus = getInvoiceDisplayStatus(inv)
        return { ...inv, jobRef: job?.ref || inv.jobId, siteLabel: job?.siteLabel || '—', displayStatus }
      }),
    [invoices, jobs],
  )

  const visible = enriched.filter((inv) => filter === 'all' || inv.displayStatus === filter)
  const outstanding = enriched
    .filter((inv) => inv.displayStatus === 'unpaid' || inv.displayStatus === 'overdue')
    .reduce((sum, inv) => sum + inv.balanceDue, 0)

  function exportCsv() {
    const headers = ['Invoice ID', 'Ticket', 'Site', 'Issued', 'Due', 'Amount (INR)', 'Status']
    const rows = visible.map((inv) => [
      inv.id,
      inv.jobRef,
      inv.siteLabel,
      inv.issuedAt ? new Date(inv.issuedAt).toLocaleDateString('en-IN') : '',
      inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('en-IN') : '',
      inv.total,
      inv.displayStatus,
    ])
    triggerCsvDownload('onit-corporate-invoices.csv', toCsv(headers, rows))
  }

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Invoices &amp; Payments</h1>
          <small>Sample INR invoices — no real payments are processed.</small>
        </div>
        <button
          type="button"
          className="outline-btn b2b-action-btn"
          disabled={!visible.length}
          onClick={exportCsv}
        >
          <Download size={14} aria-hidden="true" />
          Export CSV
        </button>
      </div>

      <div className="kpi-grid">
        <KpiCard label="Total invoices" value={enriched.length} />
        <KpiCard label="Outstanding amount" value={`₹${outstanding}`} hint="Unpaid + overdue (sample)" />
        <KpiCard label="Paid" value={enriched.filter((i) => i.displayStatus === 'paid').length} />
        <KpiCard label="Overdue" value={enriched.filter((i) => i.displayStatus === 'overdue').length} />
      </div>

      <div className="ds-filters" role="group" aria-label="Filter invoices">
        {[
          ['all', 'All'],
          ['paid', 'Paid'],
          ['unpaid', 'Unpaid'],
          ['overdue', 'Overdue'],
        ].map(([val, label]) => (
          <button
            key={val}
            type="button"
            className={'ds-filter-btn' + (filter === val ? ' is-active' : '')}
            onClick={() => setFilter(val)}
          >
            {label}
          </button>
        ))}
      </div>

      <DataTable
        caption="Corporate invoices"
        rows={visible}
        columns={[
          { key: 'id', label: 'Invoice #' },
          { key: 'jobRef', label: 'Ticket' },
          { key: 'siteLabel', label: 'Site' },
          {
            key: 'issuedAt',
            label: 'Issued',
            render: (r) => (r.issuedAt ? new Date(r.issuedAt).toLocaleDateString('en-IN') : '—'),
          },
          {
            key: 'dueDate',
            label: 'Due',
            render: (r) => (r.dueDate ? new Date(r.dueDate).toLocaleDateString('en-IN') : '—'),
          },
          { key: 'total', label: 'Amount', render: (r) => `₹${r.total}` },
          {
            key: 'displayStatus',
            label: 'Status',
            render: (r) => (
              <span
                className={
                  'badge ' +
                  (r.displayStatus === 'paid'
                    ? 'badge-completed'
                    : r.displayStatus === 'overdue'
                      ? 'badge-cancelled'
                      : 'badge-pending')
                }
              >
                {r.displayStatus}
              </span>
            ),
          },
          {
            key: 'actions',
            label: 'Preview',
            render: (r) => (
              <button type="button" className="action text-xs" onClick={() => setPreviewInv(r)}>
                Preview
              </button>
            ),
          },
        ]}
      />

      {previewInv && (
        <div className="box b2b-print-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>Sample Invoice · {previewInv.id}</strong>
              <small>Ticket #{previewInv.jobRef} · {previewInv.siteLabel}</small>
            </div>
            <div className="flex gap-2">
              <button type="button" className="outline-btn b2b-action-btn" onClick={() => window.print()}>
                <Printer size={14} aria-hidden="true" />
                Print
              </button>
              <button type="button" className="outline-btn b2b-action-btn" onClick={() => setPreviewInv(null)}>
                Close
              </button>
            </div>
          </div>
          <div className="flex justify-between text-sm pt-2 border-t border-line tabular-nums">
            <span>Sample document — not a tax invoice</span>
            <strong>₹{previewInv.total} (Balance: ₹{previewInv.balanceDue})</strong>
          </div>
        </div>
      )}
    </div>
  )
}

export function ClientReportsView({ jobs, invoices, sites }) {
  const [rangeDays, setRangeDays] = useState(90)
  const [siteId, setSiteId] = useState('all')
  const [serviceId, setServiceId] = useState('all')

  const filtered = useMemo(() => {
    const cutoff = Date.now() - rangeDays * 86400000
    return jobs.filter((j) => {
      if (typeof j.createdAt === 'number' && j.createdAt < cutoff) return false
      if (siteId !== 'all' && j.siteId !== siteId) return false
      if (serviceId !== 'all' && j.serviceId !== serviceId) return false
      return true
    })
  }, [jobs, rangeDays, siteId, serviceId])

  const summary = useMemo(() => computeReportSummary(filtered, invoices), [filtered, invoices])

  function exportReport() {
    const headers = ['Service', 'Total', 'Completed', 'Active']
    const rows = summary.byCategory.map((c) => [c.name, c.total, c.completed, c.active])
    triggerCsvDownload('onit-corporate-report.csv', toCsv(headers, rows))
  }

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Reports</h1>
          <small>Resolution times use genuine sample timestamps only.</small>
        </div>
        <button
          type="button"
          className="outline-btn b2b-action-btn"
          disabled={!summary.byCategory.length}
          onClick={exportReport}
        >
          <Download size={14} aria-hidden="true" />
          Export CSV
        </button>
      </div>

      <div className="b2b-toolbar">
        <select
          className="ds-select min-h-[42px]"
          aria-label="Date range"
          value={rangeDays}
          onChange={(e) => setRangeDays(Number(e.target.value))}
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
        <select
          className="ds-select min-h-[42px]"
          aria-label="Filter report by site"
          value={siteId}
          onChange={(e) => setSiteId(e.target.value)}
        >
          <option value="all">All Sites</option>
          {sites.filter((s) => !s.archived).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          className="ds-select min-h-[42px]"
          aria-label="Filter report by service"
          value={serviceId}
          onChange={(e) => setServiceId(e.target.value)}
        >
          <option value="all">All Services</option>
          {serviceCatalog.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="kpi-grid">
        <KpiCard label="Total requests" value={summary.total} />
        <KpiCard
          label="Completion rate"
          value={summary.completionRate !== null ? `${summary.completionRate}%` : '—'}
        />
        <KpiCard
          label="Avg resolution time"
          value={summary.avgResolutionHours !== null ? `${summary.avgResolutionHours} hrs` : '—'}
          hint={`${summary.resolutionSampleCount} completed sample(s)`}
        />
        <KpiCard label="Outstanding invoices" value={`₹${summary.outstandingAmount}`} />
      </div>

      <DataTable
        caption="Service category breakdown"
        rows={summary.byCategory.map((c) => ({ ...c, id: c.serviceId }))}
        columns={[
          { key: 'name', label: 'Service Category' },
          { key: 'total', label: 'Total' },
          { key: 'completed', label: 'Completed' },
          { key: 'active', label: 'Active' },
        ]}
        emptyTitle="No report data for this filter"
        emptyBody="Expand the date range or switch back to All Sites."
      />
    </div>
  )
}

export function ClientProfileView({ client, sites }) {
  const { actions } = usePlatform()
  const activeSites = sites.filter((s) => !s.archived)
  const [companyName, setCompanyName] = useState(client?.companyName || '')
  const [contactName, setContactName] = useState(client?.contactName || '')
  const [email, setEmail] = useState(client?.email || '')
  const [phone, setPhone] = useState(client?.phone || '')
  const [registeredAddress, setRegisteredAddress] = useState(client?.registeredAddress || '')
  const [defaultSiteId, setDefaultSiteId] = useState(client?.defaultSiteId || activeSites[0]?.id || '')
  const [saved, setSaved] = useState(false)

  function handleSave(e) {
    e.preventDefault()
    actions.updateClientProfile({
      clientId: client.id,
      companyName,
      contactName,
      email,
      phone,
      registeredAddress,
      defaultSiteId,
    })
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="b2b-stack max-w-2xl">
      <div>
        <h1 className="b2b-h1">Company Profile</h1>
        <small>Fictional demo profile persisted locally in this browser.</small>
      </div>
      <form className="box" onSubmit={handleSave}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold">
            Company name
            <input className="ds-select" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Contact person
            <input className="ds-select" value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Business email
            <input type="email" className="ds-select" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Contact number
            <input className="ds-select tabular-nums" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-bold">
          Registered address
          <input className="ds-select" value={registeredAddress} onChange={(e) => setRegisteredAddress(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Default business site
          <select className="ds-select" value={defaultSiteId} onChange={(e) => setDefaultSiteId(e.target.value)}>
            {activeSites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.pincode})
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn b2b-action-btn">
            Save company profile
          </button>
          {saved && (
            <span className="text-sm font-bold text-success-fg inline-flex items-center gap-1" role="status">
              <Check size={15} aria-hidden="true" />
              Saved locally
            </span>
          )}
        </div>
      </form>
    </div>
  )
}
