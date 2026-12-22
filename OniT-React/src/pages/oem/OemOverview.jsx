import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertTriangle, Clock, ShieldCheck, ClipboardList, ArrowRight } from 'lucide-react'
import {
  classifyOemWarranty,
  computeOemKpis,
  computeOemProductVolume,
  computeOemTatPerformance,
  computeOemTrendSeries,
  computeOemWarrantyDistribution,
  computeTicketTat,
  formatDurationHm,
} from '../../utils/oemAnalytics'
import { KpiCard } from '../../components/common/DashboardUI'

const WARRANTY_COLOR_MAP = {
  in_warranty: '#006d61',
  out_of_warranty: '#64748b',
  pending_verification: '#d97706',
  not_applicable: '#94a3b8',
}
const TAT_COLORS = ['#006d61', '#b91c1c']

export default function OemOverview({ oemName, products, jobs, rangeDays, onRangeDaysChange }) {
  const kpis = useMemo(() => computeOemKpis(jobs), [jobs])
  const trendData = useMemo(() => computeOemTrendSeries(jobs, rangeDays), [jobs, rangeDays])
  const warrantyDist = useMemo(() => computeOemWarrantyDistribution(jobs), [jobs])
  const productVolume = useMemo(() => computeOemProductVolume(products, jobs), [products, jobs])
  const tatPerf = useMemo(() => computeOemTatPerformance(jobs), [jobs])

  const overdueJobs = jobs.filter((j) => computeTicketTat(j).state === 'overdue')
  const atRiskJobs = jobs.filter((j) => computeTicketTat(j).state === 'at_risk')
  const unassignedJobs = jobs.filter(
    (j) => !['completed', 'cancelled'].includes(j.status) && !j.assignedProviderId,
  )
  const pendingWarrantyJobs = jobs.filter(
    (j) => classifyOemWarranty(j) === 'pending_verification',
  )

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow font-bold">AFTER-SALES OPERATIONS</span>
            <span className="demo-workspace-pill">Demo workspace</span>
          </div>
          <h1 className="b2b-h1 mt-1 leading-tight">{oemName}</h1>
          <p className="text-sm text-muted mt-1">
            Monitor installations, warranty claims and after-sales performance.
          </p>
        </div>
        <small className="text-xs text-muted">
          KPIs &amp; coverage totals reflect all tickets in the selected category
        </small>
      </div>

      <div className="kpi-grid kpi-grid-equal">
        <Link to="/oem/tickets?status=active" className="kpi-link-wrap">
          <KpiCard label="Active service tickets" value={kpis.active} icon={ClipboardList} />
        </Link>
        <Link to="/oem/warranty" className="kpi-link-wrap">
          <KpiCard
            label="In-warranty calls"
            value={kpis.warrantyCalls}
            hint={`of ${kpis.total} total OEM calls`}
            icon={ShieldCheck}
          />
        </Link>
        <Link to="/oem/tat" className="kpi-link-wrap">
          <KpiCard
            label="Avg turnaround time"
            value={kpis.avgTatHours !== null ? formatDurationHm(kpis.avgTatHours) : '—'}
            hint="Completed tickets"
            icon={Clock}
          />
        </Link>
        <Link to="/oem/tat?filter=overdue" className="kpi-link-wrap">
          <KpiCard label="Overdue tickets" value={kpis.overdue} icon={AlertTriangle} />
        </Link>
      </div>

      {/* Needs Attention Panel */}
      <section className="b2b-attention-bar" aria-labelledby="attention-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <h2 id="attention-heading" className="text-sm font-bold text-ink">
            Needs attention
          </h2>
          <small className="text-xs text-muted">
            Demo SLA targets — not official commitments
          </small>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/oem/tat?filter=overdue" className="b2b-attention-item is-error">
            <div>
              <strong className="text-lg tabular-nums block leading-none">{overdueJobs.length}</strong>
              <span className="text-xs font-bold block mt-1">Overdue tickets</span>
            </div>
          </Link>
          <Link to="/oem/tat?filter=at_risk" className="b2b-attention-item is-warning">
            <div>
              <strong className="text-lg tabular-nums block leading-none">{atRiskJobs.length}</strong>
              <span className="text-xs font-bold block mt-1">Approaching deadline</span>
            </div>
          </Link>
          <Link to="/oem/allocation" className="b2b-attention-item">
            <div>
              <strong className="text-lg text-ink tabular-nums block leading-none">{unassignedJobs.length}</strong>
              <span className="text-xs font-bold text-muted block mt-1">Unassigned requests</span>
            </div>
          </Link>
          <Link to="/oem/warranty" className="b2b-attention-item">
            <div>
              <strong className="text-lg text-ink tabular-nums block leading-none">{pendingWarrantyJobs.length}</strong>
              <span className="text-xs font-bold text-muted block mt-1">Pending warranty checks</span>
            </div>
          </Link>
        </div>
      </section>

      <div className="b2b-chart-grid">
        <section className="box b2b-chart-card">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base">Ticket trends</h2>
              <small>Created vs resolved (last {rangeDays} days)</small>
            </div>
            <div className="ds-filters" role="group" aria-label="Trend time range">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={'ds-filter-btn min-h-[32px] px-3 text-xs' + (rangeDays === d ? ' is-active' : '')}
                  aria-pressed={rangeDays === d}
                  onClick={() => onRangeDaysChange(d)}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
          <div className="b2b-chart-box" role="img" aria-label={`Created versus resolved OEM ticket trends over ${rangeDays} days`}>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2ece9" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="created" name="Created" stroke="#0891b2" fill="#d7f3fa" strokeWidth={2} isAnimationActive={false} />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#006d61" fill="#d4f1ea" strokeWidth={2} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="box b2b-chart-card">
          <h2 className="text-base">Warranty distribution</h2>
          <small className="mb-2 block">All {jobs.length} OEM calls by coverage status</small>
          {warrantyDist.length === 0 ? (
            <div className="b2b-chart-empty">No tickets in scope.</div>
          ) : (
            <div className="grid gap-2">
              <div role="img" aria-label={`Warranty distribution across ${jobs.length} OEM calls`}>
                <ResponsiveContainer width="100%" height={192}>
                  <PieChart>
                    <Pie data={warrantyDist} dataKey="value" nameKey="name" innerRadius={54} outerRadius={80} paddingAngle={2} isAnimationActive={false}>
                      {warrantyDist.map((entry) => (
                        <Cell key={entry.key} fill={WARRANTY_COLOR_MAP[entry.key] || '#94a3b8'} />
                      ))}
                    </Pie>
                    <text x="50%" y="46%" textAnchor="middle" dominantBaseline="middle" className="donut-center-num">
                      {jobs.length}
                    </text>
                    <text x="50%" y="58%" textAnchor="middle" dominantBaseline="middle" className="donut-center-lbl">
                      calls
                    </text>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2">
                {warrantyDist.map((entry) => (
                  <span key={entry.key} className="b2b-legend-chip">
                    <span className="b2b-legend-dot" style={{ background: WARRANTY_COLOR_MAP[entry.key] || '#94a3b8' }} />
                    {entry.name}: <strong className="tabular-nums">{entry.value}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="b2b-chart-grid">
        <section className="box b2b-chart-card">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <h2 className="text-base">Service volume by product model</h2>
              <small>Raw ticket counts (not failure rates)</small>
            </div>
            <Link to="/oem/products" className="action text-xs inline-flex items-center gap-1">
              Products <ArrowRight size={13} />
            </Link>
          </div>
          {productVolume.length === 0 ? (
            <div className="b2b-chart-empty">No active product models.</div>
          ) : (
            <div role="img" aria-label="Bar chart showing service ticket count per product model">
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={productVolume} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2ece9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Tickets" fill="#006d61" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="box b2b-chart-card">
          <h2 className="text-base">TAT performance</h2>
          <small className="mb-2 block">
            {tatPerf.withinPct !== null ? `${tatPerf.withinPct}% resolved within demo target` : 'No resolved tickets yet'}
          </small>
          {tatPerf.resolvedTotal === 0 ? (
            <div className="b2b-chart-empty">No completed tickets with timestamps.</div>
          ) : (
            <div role="img" aria-label="Completed tickets within target versus late">
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={tatPerf.series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2ece9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="value" name="Tickets" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                    {tatPerf.series.map((entry, idx) => (
                      <Cell key={entry.name} fill={TAT_COLORS[idx % TAT_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
