import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ShieldCheck, Info } from 'lucide-react'
import {
  classifyOemWarranty,
  computeOemTatPerformance,
  computeTicketTat,
  DEFAULT_AT_RISK_RATIO,
  DEFAULT_TAT_TARGETS,
  formatDurationHm,
  tatUrgencyRank,
  WARRANTY_LABELS,
} from '../../utils/oemAnalytics'
import { countOpenJobsForProvider, rankEligibleProviders } from '../../utils/dispatch'
import { VALID_PRIORITIES } from '../../utils/csv'
import { usePlatform } from '../../context/AppContext'
import { DataTable, KpiCard, StatusBadge } from '../../components/common/DashboardUI'
import OemTicketDrawer from '../../components/oem/OemTicketDrawer'

export function OemWarrantyView({ jobs, products, partsUsage, invoices }) {
  const [filter, setFilter] = useState('all')
  const [activeId, setActiveId] = useState('')

  const inWarranty = jobs.filter((j) => classifyOemWarranty(j) === 'in_warranty')
  const outWarranty = jobs.filter((j) => classifyOemWarranty(j) === 'out_of_warranty')
  const pending = jobs.filter((j) => classifyOemWarranty(j) === 'pending_verification')
  const notApplicable = jobs.filter((j) => classifyOemWarranty(j) === 'not_applicable')
  const visible =
    filter === 'all' ? jobs : jobs.filter((j) => classifyOemWarranty(j) === filter)
  const activeJob = jobs.find((j) => j.id === activeId) || null

  return (
    <div className="b2b-stack">
      <div>
        <h1 className="b2b-h1">Warranty Management</h1>
        <small>Manufacturer product warranty assessed as of request date. Every OEM call maps to exactly one category.</small>
      </div>

      <div className="info info-info text-xs flex items-start gap-2" role="note">
        <Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Product warranty status is separate from the customer 30-day repeat-service review window.
          Being inside warranty does not automatically guarantee free repairs or replacement parts.
        </span>
      </div>

      <div className="kpi-grid kpi-grid-equal">
        <KpiCard label="In warranty" value={inWarranty.length} icon={ShieldCheck} />
        <KpiCard label="Expired / non-warranty" value={outWarranty.length} />
        <KpiCard label="Pending verification" value={pending.length} />
        <KpiCard
          label="Total OEM calls"
          value={jobs.length}
          hint={notApplicable.length > 0 ? `${notApplicable.length} not applicable` : undefined}
        />
      </div>

      <div className="ds-filters">
        {[
          ['all', `All (${jobs.length})`],
          ['in_warranty', `In warranty (${inWarranty.length})`],
          ['out_of_warranty', `Expired / Non-warranty (${outWarranty.length})`],
          ['pending_verification', `Pending verification (${pending.length})`],
          ...(notApplicable.length > 0 ? [['not_applicable', `Not applicable (${notApplicable.length})`]] : []),
        ].map(([v, label]) => (
          <button
            key={v}
            type="button"
            className={'ds-filter-btn' + (filter === v ? ' is-active' : '')}
            onClick={() => setFilter(v)}
          >
            {label}
          </button>
        ))}
      </div>

      <DataTable
        caption="OEM warranty records"
        rows={visible}
        columns={[
          { key: 'ref', label: 'Ticket', render: (j) => `#${j.ref}` },
          {
            key: 'productId',
            label: 'Model',
            render: (j) => products.find((p) => p.id === j.productId)?.sku || '—',
          },
          { key: 'purchaseDate', label: 'Purchase Date', render: (j) => j.purchaseDate || 'Missing' },
          {
            key: 'warrantyStatus',
            label: 'Status',
            render: (j) => {
              const bucket = classifyOemWarranty(j)
              return (
                <span
                  className={
                    'badge ' +
                    (bucket === 'in_warranty'
                      ? 'badge-completed'
                      : bucket === 'out_of_warranty'
                        ? 'badge-cancelled'
                        : 'badge-pending')
                  }
                >
                  {WARRANTY_LABELS[bucket]}
                </span>
              )
            },
          },
          { key: 'warrantyReason', label: 'Assessment Reason', render: (j) => j.warrantyReason || 'Classified via legacy request metadata' },
          {
            key: 'action',
            label: 'Inspect',
            render: (j) => (
              <button type="button" className="action text-xs" onClick={() => setActiveId(j.id)}>
                Details
              </button>
            ),
          },
        ]}
      />

      <OemTicketDrawer job={activeJob} products={products} partsUsage={partsUsage} invoices={invoices} onClose={() => setActiveId('')} />
    </div>
  )
}

export function OemAllocationView({ jobs, products }) {
  const { state, actions, selectors } = usePlatform()
  const unassigned = jobs.filter(
    (j) => !['completed', 'cancelled'].includes(j.status) && !j.assignedProviderId,
  )
  const assigned = jobs.filter(
    (j) => !['completed', 'cancelled'].includes(j.status) && Boolean(j.assignedProviderId),
  )

  return (
    <div className="b2b-stack">
      <div>
        <h1 className="b2b-h1">Technician Allocation</h1>
        <small>Eligibility checks skill, PIN coverage, availability and workload (no contact details exposed).</small>
      </div>

      <section className="stack">
        <h2 className="text-base">Unassigned queue ({unassigned.length})</h2>
        {unassigned.length === 0 ? (
          <div className="box saved text-sm text-muted">All active OEM tickets currently have a technician assigned.</div>
        ) : (
          unassigned.map((job) => {
            const eligible = rankEligibleProviders(state.serviceProviders, job, state.jobs)
            const prod = products.find((p) => p.id === job.productId)
            return (
              <article key={job.id} className="box">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="tabular-nums">#{job.ref} · {prod?.sku || job.serviceId}</strong>
                    <small>{job.serviceType || 'Repair'} · PIN {job.pincode} · {job.priority || 'Medium'}</small>
                  </div>
                  <StatusBadge status={job.status} />
                </div>
                {eligible.length === 0 ? (
                  <small className="text-error-fg">No eligible technicians available right now.</small>
                ) : (
                  <div className="flex flex-wrap gap-2 mt-1">
                    {eligible.map(({ provider, openJobs }) => (
                      <button
                        key={provider.id}
                        type="button"
                        className="outline-btn py-1.5 px-3 min-h-[36px] text-xs"
                        onClick={() => actions.assignTechnician(job.id, provider.id)}
                      >
                        Assign {provider.name} ({openJobs}/{provider.maxOpenJobs})
                      </button>
                    ))}
                  </div>
                )}
              </article>
            )
          })
        )}
      </section>

      <section className="stack">
        <h2 className="text-base">Provider capacity</h2>
        <DataTable
          caption="Technician capacity"
          rows={state.serviceProviders.map((p) => ({
            id: p.id,
            name: p.name,
            skills: p.skills.join(', '),
            pins: p.pincodes.join(', '),
            workload: `${countOpenJobsForProvider(p, state.jobs)}/${p.maxOpenJobs}`,
            availability: p.availability,
          }))}
          columns={[
            { key: 'name', label: 'Technician' },
            { key: 'skills', label: 'Skills' },
            { key: 'pins', label: 'PIN Coverage' },
            { key: 'workload', label: 'Open Jobs' },
            { key: 'availability', label: 'Status', render: (r) => <StatusBadge status={r.availability} /> },
          ]}
        />
      </section>

      {assigned.length > 0 && (
        <section className="stack">
          <h2 className="text-base">Assigned active tickets ({assigned.length})</h2>
          <DataTable
            caption="Assigned OEM tickets"
            rows={assigned}
            columns={[
              { key: 'ref', label: 'Ticket', render: (j) => `#${j.ref}` },
              { key: 'pincode', label: 'PIN' },
              { key: 'provider', label: 'Technician', render: (j) => selectors.providerName(j.assignedProviderId) },
              { key: 'status', label: 'Status', render: (j) => <StatusBadge status={j.status} /> },
            ]}
          />
        </section>
      )}
    </div>
  )
}

export function OemPartsView({ oemId, jobs, products, parts, partsUsage }) {
  const { actions } = usePlatform()
  const eligibleJobs = jobs.filter((j) => j.status !== 'cancelled')
  const initialJob = eligibleJobs[0] || null
  const initialPart =
    (initialJob?.productId ? parts.find((sp) => sp.productId === initialJob.productId) : parts[0]) ||
    null
  const [jobId, setJobId] = useState(initialJob?.id || '')
  const [partId, setPartId] = useState(initialPart?.id || '')
  const [quantity, setQuantity] = useState(1)
  const [unitCost, setUnitCost] = useState(initialPart?.price ?? 0)
  const [filterProd, setFilterProd] = useState('all')
  const [error, setError] = useState('')

  const selectedJob = eligibleJobs.find((j) => j.id === jobId) || null
  const compatibleParts = selectedJob?.productId
    ? parts.filter((sp) => sp.productId === selectedJob.productId)
    : parts

  const visibleUsage = partsUsage.filter(
    (u) => filterProd === 'all' || u.productId === filterProd,
  )

  function handleAdd(e) {
    e.preventDefault()
    if (!jobId || !partId) return
    const qty = Number(quantity)
    const cost = Number(unitCost)
    if (!Number.isInteger(qty) || qty <= 0) { setError('Quantity must be a positive whole number.'); return }
    if (!Number.isFinite(cost) || cost < 0) { setError('Unit cost must be 0 or greater.'); return }
    setError('')
    actions.addPartsUsage({ oemId, jobId, partId, quantity: qty, unitCost: cost })
  }

  return (
    <div className="b2b-stack">
      <div>
        <h1 className="b2b-h1">Parts &amp; Materials</h1>
        <small>Sample parts consumption records (not live warehouse inventory).</small>
      </div>

      <form className="box" onSubmit={handleAdd} noValidate>
        <h3>Record sample part usage</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1 text-sm font-bold">
            Ticket
            <select
              className="ds-select"
              value={jobId}
              onChange={(e) => {
                const nextJobId = e.target.value
                setJobId(nextJobId)
                const j = eligibleJobs.find((x) => x.id === nextJobId)
                const match = parts.find((sp) => sp.productId === j?.productId)
                if (match) { setPartId(match.id); setUnitCost(match.price) }
              }}
            >
              {eligibleJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  #{j.ref} — {products.find((p) => p.id === j.productId)?.sku || j.serviceId}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Compatible part
            <select
              className="ds-select"
              value={partId}
              onChange={(e) => {
                setPartId(e.target.value)
                const p = parts.find((x) => x.id === e.target.value)
                if (p) setUnitCost(p.price)
              }}
            >
              {compatibleParts.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name} (₹{sp.price})
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Qty
            <input type="number" min="1" className="ds-select tabular-nums" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Unit cost (₹)
            <input type="number" min="0" className="ds-select tabular-nums" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} />
          </label>
        </div>
        {error && <p className="text-xs font-bold text-error-fg">{error}</p>}
        <button type="submit" className="btn b2b-action-btn self-start">Add part usage</button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base">Consumption log ({visibleUsage.length})</h2>
        <select className="ds-select min-h-[40px]" value={filterProd} onChange={(e) => setFilterProd(e.target.value)}>
          <option value="all">All product models</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.sku}</option>)}
        </select>
      </div>

      <DataTable
        caption="Spare parts consumption"
        rows={visibleUsage}
        columns={[
          { key: 'partId', label: 'Part ID' },
          { key: 'partName', label: 'Part Name' },
          { key: 'productId', label: 'Model', render: (u) => products.find((p) => p.id === u.productId)?.sku || '—' },
          { key: 'quantity', label: 'Qty' },
          { key: 'unitCost', label: 'Unit Cost', render: (u) => `₹${u.unitCost}` },
          { key: 'totalCost', label: 'Total', render: (u) => `₹${u.totalCost}` },
          { key: 'jobId', label: 'Ticket', render: (u) => `#${jobs.find((j) => j.id === u.jobId)?.ref || u.jobId}` },
        ]}
      />
    </div>
  )
}

export function OemTatView({ jobs, products, partsUsage, invoices }) {
  const [searchParams] = useSearchParams()
  const [stateFilter, setStateFilter] = useState(searchParams.get('filter') || 'all')
  const [prioFilter, setPrioFilter] = useState('all')
  const [sortBy, setSortBy] = useState('urgency')
  const [atRiskRatio, setAtRiskRatio] = useState(DEFAULT_AT_RISK_RATIO)
  const [activeId, setActiveId] = useState('')

  const enriched = useMemo(() => {
    const list = jobs
      .filter((j) => j.status !== 'cancelled')
      .map((j) => ({ job: j, tat: computeTicketTat(j, Date.now(), DEFAULT_TAT_TARGETS, atRiskRatio) }))

    return list.sort((a, b) => {
      if (sortBy === 'deadline') {
        return (a.tat.deadlineAt ?? Infinity) - (b.tat.deadlineAt ?? Infinity)
      }
      if (sortBy === 'overdue') {
        return (b.tat.overdueHours || 0) - (a.tat.overdueHours || 0)
      }
      if (sortBy === 'newest') {
        return (b.job.createdAt || 0) - (a.job.createdAt || 0)
      }
      // Default: Urgent overdue -> Other overdue -> At risk -> On track -> Resolved late -> Resolved within target
      const rankDiff = tatUrgencyRank(a.job, a.tat) - tatUrgencyRank(b.job, b.tat)
      if (rankDiff !== 0) return rankDiff
      return (a.tat.deadlineAt ?? Infinity) - (b.tat.deadlineAt ?? Infinity)
    })
  }, [jobs, atRiskRatio, sortBy])

  const perf = useMemo(() => computeOemTatPerformance(jobs), [jobs])
  const overdue = enriched.filter((x) => x.tat.state === 'overdue')
  const atRisk = enriched.filter((x) => x.tat.state === 'at_risk')
  const onTrack = enriched.filter((x) => x.tat.state === 'on_track')

  const visible = enriched.filter(({ job, tat }) => {
    if (stateFilter !== 'all' && tat.state !== stateFilter) return false
    if (prioFilter !== 'all' && (job.priority || 'Medium') !== prioFilter) return false
    return true
  })
  const activeJob = jobs.find((j) => j.id === activeId) || null

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="b2b-h1">TAT Monitoring</h1>
          <small>
            Demo targets (Urgent {DEFAULT_TAT_TARGETS.Urgent}h · High {DEFAULT_TAT_TARGETS.High}h · Medium {DEFAULT_TAT_TARGETS.Medium}h · Low {DEFAULT_TAT_TARGETS.Low}h). Completed tickets freeze at completion time.
          </small>
        </div>
        <label className="text-xs font-bold text-muted flex items-center gap-2">
          At-risk threshold
          <select className="ds-select min-h-[36px] text-xs" value={atRiskRatio} onChange={(e) => setAtRiskRatio(Number(e.target.value))}>
            <option value={0.15}>15% remaining</option>
            <option value={0.25}>25% remaining</option>
            <option value={0.35}>35% remaining</option>
          </select>
        </label>
      </div>

      <div className="kpi-grid kpi-grid-equal">
        <KpiCard label="On track" value={onTrack.length} />
        <KpiCard label="At risk" value={atRisk.length} />
        <KpiCard label="Overdue (active)" value={overdue.length} />
        <KpiCard label="Resolved within target" value={perf.withinPct !== null ? `${perf.withinPct}%` : '—'} />
      </div>

      <div className="b2b-toolbar">
        <select className={'ds-select min-h-[40px]' + (stateFilter !== 'all' ? ' is-active-filter' : '')} aria-label="Filter by TAT state" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
          <option value="all">All TAT states</option>
          <option value="overdue">Overdue (active)</option>
          <option value="at_risk">At risk</option>
          <option value="on_track">On track</option>
          <option value="resolved_late">Resolved late</option>
          <option value="resolved_within_target">Resolved within target</option>
        </select>
        <select className={'ds-select min-h-[40px]' + (prioFilter !== 'all' ? ' is-active-filter' : '')} aria-label="Filter by priority" value={prioFilter} onChange={(e) => setPrioFilter(e.target.value)}>
          <option value="all">All priorities</option>
          {VALID_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="ds-select min-h-[40px]" aria-label="Sort TAT tickets" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="urgency">Sort: Urgency first</option>
          <option value="deadline">Sort: Earliest deadline</option>
          <option value="overdue">Sort: Most overdue</option>
          <option value="newest">Sort: Newest</option>
        </select>
      </div>

      <div className="stack">
        {visible.map(({ job, tat }) => {
          const isResolvedLate = tat.state === 'resolved_late'
          const barClass =
            tat.state === 'overdue'
              ? 'is-error'
              : tat.state === 'at_risk' || isResolvedLate
                ? 'is-warning'
                : 'is-ok'
          const badgeClass =
            tat.state === 'overdue'
              ? 'badge-cancelled'
              : tat.state === 'at_risk' || isResolvedLate
                ? 'badge-pending'
                : 'badge-completed'
          return (
            <button
              key={job.id}
              type="button"
              className="box text-left w-full hover:border-brand transition-colors"
              onClick={() => setActiveId(job.id)}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="tabular-nums">#{job.ref}</strong>
                  <span className={'prio-badge prio-' + (job.priority || 'Medium').toLowerCase()}>
                    {job.priority || 'Medium'}
                  </span>
                  <span className="text-xs text-muted">
                    {products.find((p) => p.id === job.productId)?.sku || job.serviceId}
                  </span>
                </div>
                <span className={'badge ' + badgeClass}>
                  {isResolvedLate ? 'Resolved late (frozen)' : tat.label}
                </span>
              </div>
              <div
                className="tat-bar"
                role="progressbar"
                aria-valuenow={tat.progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${job.ref} turnaround time ${tat.progressPct}% of ${tat.targetHours} hour target`}
              >
                <span className={barClass} style={{ width: `${tat.progressPct}%` }} />
              </div>
              <small className="tabular-nums">
                Target: {formatDurationHm(tat.targetHours)} · Elapsed: {formatDurationHm(tat.elapsedHours)}
                {tat.remainingHours > 0 ? ` · ${formatDurationHm(tat.remainingHours)} remaining` : ''}
                {tat.overdueHours > 0
                  ? isResolvedLate
                    ? ` · ${formatDurationHm(tat.overdueHours)} late`
                    : ` · ${formatDurationHm(tat.overdueHours)} overdue`
                  : ''}
              </small>
            </button>
          )
        })}
      </div>

      <OemTicketDrawer job={activeJob} products={products} partsUsage={partsUsage} invoices={invoices} onClose={() => setActiveId('')} />
    </div>
  )
}
