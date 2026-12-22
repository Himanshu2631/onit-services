import { useMemo, useState } from 'react'
import { Check, Download, MapPin, Printer } from 'lucide-react'
import { getServiceById, serviceCatalog } from '../../data/catalog'
import { searchPublicTechnicians } from '../../utils/dispatch'
import { computeOemInvoiceBreakdown, computeOemMisReport, VALID_OEM_SERVICE_TYPES } from '../../utils/oemAnalytics'
import { getInvoiceDisplayStatus } from '../../utils/clientAnalytics'
import { toCsv, triggerCsvDownload } from '../../utils/csv'
import { usePlatform } from '../../context/AppContext'
import { DataTable, KpiCard, StatusBadge } from '../../components/common/DashboardUI'

export function OemCoverageView({ oemCategories, onCreateTicket }) {
  const { state } = usePlatform()
  return (
    <div className="b2b-stack">
      <div>
        <h1 className="b2b-h1">Service Coverage</h1>
        <small>Manufacturer product categories across active demo PIN codes.</small>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {state.pincodeCoverage.map((pin) => {
          const matchingCats = oemCategories.filter((c) => pin.serviceIds.includes(c))
          const pros = pin.active
            ? searchPublicTechnicians(state.serviceProviders, { pincode: pin.pincode, availability: 'available' })
                .filter((p) => p.skills.some((s) => oemCategories.includes(s)))
            : []
          return (
            <article key={pin.pincode} className="box justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <strong className="inline-flex items-center gap-1.5 tabular-nums">
                    <MapPin size={15} className="text-brand" /> {pin.areaName} ({pin.pincode})
                  </strong>
                  <StatusBadge status={pin.active ? 'active' : 'pending'} />
                </div>
                <small className="mt-1">{pin.city}</small>
                <p className="text-sm text-ink-secondary mt-3 tabular-nums">
                  {pin.active
                    ? `${pros.length} eligible pros · ${matchingCats.length} OEM categories`
                    : 'Planned expansion area.'}
                </p>
              </div>
              {pin.active && (
                <button type="button" className="outline-btn b2b-action-btn mt-3" onClick={onCreateTicket}>
                  Create ticket
                </button>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}

export function OemInvoicesView({ invoices, jobs, products }) {
  const [filter, setFilter] = useState('all')
  const [preview, setPreview] = useState(null)

  const rows = useMemo(
    () =>
      invoices.map((inv) => {
        const job = jobs.find((j) => j.id === inv.jobId)
        const partsCost = inv.partsCost ?? 0
        const serviceCharge = inv.serviceCharge ?? Math.max(0, (inv.total || 0) - partsCost)
        const breakdown = computeOemInvoiceBreakdown(serviceCharge, partsCost)
        return {
          ...inv,
          jobRef: job?.ref || inv.jobId,
          productSku: products.find((p) => p.id === job?.productId)?.sku || '—',
          serviceCharge: breakdown.serviceCharge,
          partsCost: breakdown.partsCost,
          reconciledTotal: breakdown.total,
          displayStatus: getInvoiceDisplayStatus(inv),
        }
      }),
    [invoices, jobs, products],
  )

  const visible = rows.filter((r) => filter === 'all' || r.displayStatus === filter)

  function exportCsv() {
    triggerCsvDownload(
      'onit-oem-invoices.csv',
      toCsv(
        ['Invoice', 'Ticket', 'Model', 'Service Charge', 'Parts Cost', 'Total', 'Status'],
        visible.map((r) => [r.id, r.jobRef, r.productSku, r.serviceCharge, r.partsCost, r.reconciledTotal, r.displayStatus]),
      ),
    )
  }

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Invoices</h1>
          <small>Sample manufacturer invoices — parts charges are reconciled once (no double counting).</small>
        </div>
        <button type="button" className="outline-btn b2b-action-btn" disabled={!visible.length} onClick={exportCsv}>
          <Download size={14} /> Export CSV
        </button>
      </div>

      <div className="ds-filters">
        {[['all', 'All'], ['paid', 'Paid'], ['unpaid', 'Unpaid'], ['overdue', 'Overdue']].map(([v, l]) => (
          <button key={v} type="button" className={'ds-filter-btn' + (filter === v ? ' is-active' : '')} onClick={() => setFilter(v)}>
            {l}
          </button>
        ))}
      </div>

      <DataTable
        caption="OEM invoices"
        rows={visible}
        columns={[
          { key: 'id', label: 'Invoice #' },
          { key: 'jobRef', label: 'Ticket' },
          { key: 'productSku', label: 'Model' },
          { key: 'serviceCharge', label: 'Service', render: (r) => `₹${r.serviceCharge}` },
          { key: 'partsCost', label: 'Parts', render: (r) => `₹${r.partsCost}` },
          { key: 'reconciledTotal', label: 'Total', render: (r) => `₹${r.reconciledTotal}` },
          { key: 'dueDate', label: 'Due', render: (r) => (r.dueDate ? new Date(r.dueDate).toLocaleDateString('en-IN') : '—') },
          { key: 'displayStatus', label: 'Status', render: (r) => <span className={'badge ' + (r.displayStatus === 'paid' ? 'badge-completed' : r.displayStatus === 'overdue' ? 'badge-cancelled' : 'badge-pending')}>{r.displayStatus}</span> },
          { key: 'preview', label: 'Preview', render: (r) => <button type="button" className="action text-xs" onClick={() => setPreview(r)}>View</button> },
        ]}
      />

      {preview && (
        <div className="box b2b-print-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong>Sample Invoice {preview.id} · Ticket #{preview.jobRef}</strong>
            <div className="flex gap-2">
              <button type="button" className="outline-btn b2b-action-btn" onClick={() => window.print()}><Printer size={14} /> Print</button>
              <button type="button" className="outline-btn b2b-action-btn" onClick={() => setPreview(null)}>Close</button>
            </div>
          </div>
          <small className="tabular-nums">Service: ₹{preview.serviceCharge} + Parts: ₹{preview.partsCost} = Total: ₹{preview.reconciledTotal}</small>
        </div>
      )}
    </div>
  )
}

export function OemReportsView({ jobs, products, partsUsage, invoices }) {
  const [rangeDays, setRangeDays] = useState(90)
  const [catFilter, setCatFilter] = useState('all')
  const [modelFilter, setModelFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [wtyFilter, setWtyFilter] = useState('all')

  const filtered = useMemo(() => {
    const cutoff = Date.now() - rangeDays * 86400000
    return jobs.filter((j) => {
      if (typeof j.createdAt === 'number' && j.createdAt < cutoff) return false
      if (catFilter !== 'all' && j.serviceId !== catFilter) return false
      if (modelFilter !== 'all' && j.productId !== modelFilter) return false
      if (typeFilter !== 'all' && (j.serviceType || 'Repair') !== typeFilter) return false
      if (wtyFilter !== 'all' && (j.warrantyStatus || 'pending_verification') !== wtyFilter) return false
      return true
    })
  }, [jobs, rangeDays, catFilter, modelFilter, typeFilter, wtyFilter])

  const report = useMemo(
    () => computeOemMisReport({ jobs: filtered, partsUsage, invoices }),
    [filtered, partsUsage, invoices],
  )

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">MIS Reports</h1>
          <small>Derived live from OEM records. Zero denominators display as &ldquo;—&rdquo;.</small>
        </div>
        <button
          type="button"
          className="outline-btn b2b-action-btn"
          disabled={!report.byServiceType.length}
          onClick={() =>
            triggerCsvDownload(
              'onit-oem-mis-report.csv',
              toCsv(['Service Type', 'Ticket Count'], report.byServiceType.map((s) => [s.name, s.count])),
            )
          }
        >
          <Download size={14} /> Export CSV
        </button>
      </div>

      <div className="b2b-toolbar">
        <select className="ds-select min-h-[40px]" value={rangeDays} onChange={(e) => setRangeDays(Number(e.target.value))}>
          <option value={7}>Last 7d</option><option value={30}>Last 30d</option><option value={90}>Last 90d</option>
        </select>
        <select className="ds-select min-h-[40px]" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="all">All categories</option>
          {serviceCatalog.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="ds-select min-h-[40px]" value={modelFilter} onChange={(e) => setModelFilter(e.target.value)}>
          <option value="all">All models</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.sku}</option>)}
        </select>
        <select className="ds-select min-h-[40px]" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="all">All service types</option>
          {VALID_OEM_SERVICE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="ds-select min-h-[40px]" value={wtyFilter} onChange={(e) => setWtyFilter(e.target.value)}>
          <option value="all">All warranty</option>
          <option value="in_warranty">In warranty</option>
          <option value="out_of_warranty">Non-warranty</option>
          <option value="pending_verification">Pending check</option>
        </select>
      </div>

      <div className="kpi-grid">
        <KpiCard label="Total requests" value={report.total} />
        <KpiCard label="Installations / Repairs" value={`${report.installations} / ${report.repairs}`} />
        <KpiCard label="Completion rate" value={report.completionRate !== null ? `${report.completionRate}%` : '—'} />
        <KpiCard label="Warranty calls" value={report.warrantyCalls} />
        <KpiCard label="Avg TAT" value={report.avgTatHours !== null ? `${report.avgTatHours}h` : '—'} />
        <KpiCard label="Within-target %" value={report.withinTargetPct !== null ? `${report.withinTargetPct}%` : '—'} />
        <KpiCard label="Parts cost" value={`₹${report.partsCost}`} />
        <KpiCard label="Outstanding invoices" value={`₹${report.outstandingInvoices}`} />
      </div>

      <DataTable
        caption="Service type breakdown"
        rows={report.byServiceType.map((s) => ({ ...s, id: s.name }))}
        columns={[
          { key: 'name', label: 'Service Type' },
          { key: 'count', label: 'Tickets' },
        ]}
      />
    </div>
  )
}

export function OemProfileView({ oem }) {
  const { actions } = usePlatform()
  const [companyName, setCompanyName] = useState(oem?.companyName || '')
  const [contactName, setContactName] = useState(oem?.contactName || '')
  const [email, setEmail] = useState(oem?.email || '')
  const [phone, setPhone] = useState(oem?.phone || '')
  const [address, setAddress] = useState(oem?.address || '')
  const [saved, setSaved] = useState(false)

  return (
    <div className="b2b-stack max-w-2xl">
      <div>
        <h1 className="b2b-h1">Company Profile</h1>
        <small>Fictional OEM profile persisted locally in this browser.</small>
      </div>
      <form
        className="box"
        onSubmit={(e) => {
          e.preventDefault()
          actions.updateOemProfile({ oemId: oem.id, companyName, contactName, email, phone, address })
          setSaved(true)
          window.setTimeout(() => setSaved(false), 2500)
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold">Manufacturer name<input className="ds-select" value={companyName} onChange={(e) => setCompanyName(e.target.value)} /></label>
          <label className="grid gap-1 text-sm font-bold">Contact person<input className="ds-select" value={contactName} onChange={(e) => setContactName(e.target.value)} /></label>
          <label className="grid gap-1 text-sm font-bold">Business email<input type="email" className="ds-select" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="grid gap-1 text-sm font-bold">Contact number<input className="ds-select tabular-nums" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        </div>
        <label className="grid gap-1 text-sm font-bold">Sample address<input className="ds-select" value={address} onChange={(e) => setAddress(e.target.value)} /></label>
        <div className="flex items-center gap-3">
          <button type="submit" className="btn b2b-action-btn">Save profile</button>
          {saved && <span className="text-sm font-bold text-success-fg inline-flex items-center gap-1"><Check size={14} /> Saved locally</span>}
        </div>
      </form>
    </div>
  )
}
