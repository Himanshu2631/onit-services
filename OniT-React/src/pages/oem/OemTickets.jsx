import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, RotateCcw } from 'lucide-react'
import { computeTicketTat } from '../../utils/oemAnalytics'
import { toCsv, triggerCsvDownload, VALID_PRIORITIES } from '../../utils/csv'
import { usePlatform } from '../../context/AppContext'
import { EmptyState, SearchInput, StatusBadge } from '../../components/common/DashboardUI'
import OemTicketDrawer from '../../components/oem/OemTicketDrawer'

const PAGE_SIZE = 7

export default function OemTickets({ jobs, products, partsUsage, invoices, selectedCategory, rangeDays }) {
  const { selectors } = usePlatform()
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [warrantyFilter, setWarrantyFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all')
  const [tatFilter, setTatFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)
  const [activeId, setActiveId] = useState('')

  const cutoff = Date.now() - rangeDays * 86400000

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return jobs
      .filter((j) => {
        if (selectedCategory !== 'all' && j.serviceId !== selectedCategory) return false
        if (typeof j.createdAt === 'number' && j.createdAt < cutoff) return false
        if (warrantyFilter !== 'all' && (j.warrantyStatus || 'pending_verification') !== warrantyFilter) return false
        if (priorityFilter !== 'all' && (j.priority || 'Medium') !== priorityFilter) return false
        if (statusFilter === 'active' && ['completed', 'cancelled'].includes(j.status)) return false
        if (statusFilter !== 'all' && statusFilter !== 'active' && j.status !== statusFilter) return false
        if (tatFilter !== 'all' && computeTicketTat(j).state !== tatFilter) return false
        if (!q) return true
        const p = products.find((x) => x.id === j.productId)
        return (
          j.ref.toLowerCase().includes(q) ||
          (p?.sku || '').toLowerCase().includes(q) ||
          (p?.name || '').toLowerCase().includes(q) ||
          (j.serialNumber || '').toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        if (sortBy === 'deadline') {
          const da = computeTicketTat(a).deadlineAt ?? Infinity
          const db = computeTicketTat(b).deadlineAt ?? Infinity
          return da - db
        }
        return (b.createdAt || 0) - (a.createdAt || 0)
      })
  }, [jobs, products, selectedCategory, cutoff, warrantyFilter, priorityFilter, statusFilter, tatFilter, search, sortBy])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const activeJob = jobs.find((j) => j.id === activeId) || null

  function clear() {
    setSearch(''); setWarrantyFilter('all'); setPriorityFilter('all'); setStatusFilter('all'); setTatFilter('all'); setPage(1)
  }

  function exportCsv() {
    const headers = ['Ticket ID', 'Model', 'Serial', 'Service Type', 'PIN', 'Warranty', 'Technician', 'TAT', 'Priority', 'Status']
    const rows = filtered.map((j) => [
      j.ref,
      products.find((p) => p.id === j.productId)?.sku || '',
      j.serialNumber || '',
      j.serviceType || 'Repair',
      j.pincode,
      j.warrantyStatus || '',
      selectors.providerName(j.assignedProviderId),
      computeTicketTat(j).label,
      j.priority || 'Medium',
      j.status,
    ])
    triggerCsvDownload('onit-oem-tickets.csv', toCsv(headers, rows))
  }

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Service Tickets</h1>
          <small className="tabular-nums">Showing {filtered.length} of {jobs.length} tickets</small>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="outline-btn b2b-action-btn" onClick={clear}><RotateCcw size={14} /> Clear</button>
          <button type="button" className="outline-btn b2b-action-btn" disabled={!filtered.length} onClick={exportCsv}><Download size={14} /> Export CSV</button>
        </div>
      </div>

      <div className="b2b-toolbar">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search ticket, model, serial…" />
        <select className="ds-select min-h-[42px]" value={warrantyFilter} onChange={(e) => { setWarrantyFilter(e.target.value); setPage(1) }}>
          <option value="all">All warranty</option>
          <option value="in_warranty">In warranty</option>
          <option value="out_of_warranty">Non-warranty</option>
          <option value="pending_verification">Pending check</option>
        </select>
        <select className="ds-select min-h-[42px]" value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1) }}>
          <option value="all">All priorities</option>
          {VALID_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="ds-select min-h-[42px]" value={tatFilter} onChange={(e) => { setTatFilter(e.target.value); setPage(1) }}>
          <option value="all">All TAT</option>
          <option value="on_track">On track</option>
          <option value="at_risk">At risk</option>
          <option value="overdue">Overdue</option>
          <option value="resolved_within_target">Resolved within target</option>
          <option value="resolved_late">Resolved late</option>
        </select>
        <select className="ds-select min-h-[42px]" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="newest">Newest</option>
          <option value="deadline">Earliest deadline</option>
        </select>
      </div>

      {pageRows.length === 0 ? (
        <EmptyState title="No tickets match" body="Adjust filters or date range to view OEM service tickets." />
      ) : (
        <>
          <div className="ds-table-wrap hidden lg:block">
            <table className="ds-table">
              <thead>
                <tr>
                  <th>Ticket ID</th><th>Product / Model</th><th>Type</th><th>Location</th>
                  <th>Warranty</th><th>Technician</th><th>TAT</th><th>Priority</th><th>Status</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((j) => {
                  const p = products.find((x) => x.id === j.productId)
                  const tat = computeTicketTat(j)
                  return (
                    <tr key={j.id} className="b2b-row-click" onClick={() => setActiveId(j.id)}>
                      <td className="font-bold tabular-nums">#{j.ref}</td>
                      <td>
                        <strong className="block text-sm">{p?.sku || '—'}</strong>
                        <small className="text-xs tabular-nums">{j.serialNumber || 'No serial'}</small>
                      </td>
                      <td>{j.serviceType || 'Repair'}</td>
                      <td className="tabular-nums">{j.pincode}</td>
                      <td>
                        <span className={'badge ' + (j.warrantyStatus === 'in_warranty' ? 'badge-completed' : j.warrantyStatus === 'out_of_warranty' ? 'badge-cancelled' : 'badge-pending')}>
                          {j.warrantyStatus === 'in_warranty' ? 'Warranty' : j.warrantyStatus === 'out_of_warranty' ? 'Non-wty' : 'Pending'}
                        </span>
                      </td>
                      <td>{selectors.providerName(j.assignedProviderId)}</td>
                      <td className="whitespace-nowrap">
                        <span className={'badge ' + (tat.state === 'overdue' || tat.state === 'resolved_late' ? 'badge-cancelled' : tat.state === 'at_risk' ? 'badge-pending' : 'badge-completed')}>
                          {tat.state === 'overdue' ? `-${tat.overdueHours}h` : tat.state === 'at_risk' || tat.state === 'on_track' ? `${tat.remainingHours}h` : tat.label}
                        </span>
                      </td>
                      <td><span className={'prio-badge prio-' + (j.priority || 'Medium').toLowerCase()}>{j.priority || 'Medium'}</span></td>
                      <td><StatusBadge status={j.status} /></td>
                      <td><button type="button" className="action text-xs" onClick={(e) => { e.stopPropagation(); setActiveId(j.id) }}>View</button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 lg:hidden">
            {pageRows.map((j) => {
              const p = products.find((x) => x.id === j.productId)
              const tat = computeTicketTat(j)
              return (
                <button key={j.id} type="button" className="box text-left" onClick={() => setActiveId(j.id)}>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="tabular-nums">#{j.ref} · {p?.sku || '—'}</strong>
                    <StatusBadge status={j.status} />
                  </div>
                  <small>{j.serviceType || 'Repair'} · {j.pincode} · TAT: {tat.label}</small>
                </button>
              )
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted tabular-nums">Page {safePage} of {totalPages}</span>
              <div className="flex gap-2">
                <button type="button" className="outline-btn py-1.5 px-3 min-h-[36px] text-xs" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
                <button type="button" className="outline-btn py-1.5 px-3 min-h-[36px] text-xs" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
              </div>
            </div>
          )}
        </>
      )}

      <OemTicketDrawer job={activeJob} products={products} partsUsage={partsUsage} invoices={invoices} onClose={() => setActiveId('')} />
    </div>
  )
}
