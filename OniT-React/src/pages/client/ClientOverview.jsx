import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Receipt,
  UserX,
} from 'lucide-react'
import { getServiceById } from '../../data/catalog'
import {
  computeClientKpis,
  computeSitePerformance,
  computeStatusDistribution,
  computeTrendSeries,
} from '../../utils/clientAnalytics'
import { usePlatform } from '../../context/AppContext'
import { KpiCard, StatusBadge } from '../../components/common/DashboardUI'
import TicketDrawer from '../../components/client/TicketDrawer'

// Accessible distinct palette keyed explicitly by status
const STATUS_COLORS = {
  completed: '#006d61',
  in_progress: '#0891b2',
  accepted: '#0284c7',
  assigned: '#4f46e5',
  requested: '#d97706',
  under_review: '#9333ea',
  cancelled: '#dc2626',
}

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #d7e2df',
  borderRadius: '10px',
  boxShadow: '0 8px 20px rgba(13, 47, 51, 0.08)',
  fontSize: '12px',
  color: '#0d2f33',
}

export default function ClientOverview({ orgName, sites, jobs, invoices, complaints = [] }) {
  const { selectors } = usePlatform()
  const navigate = useNavigate()
  const [rangeDays, setRangeDays] = useState(30)
  const [activeJobId, setActiveJobId] = useState('')

  const kpis = useMemo(() => computeClientKpis(jobs, invoices), [jobs, invoices])
  const trendData = useMemo(() => computeTrendSeries(jobs, rangeDays), [jobs, rangeDays])
  const statusData = useMemo(() => computeStatusDistribution(jobs), [jobs])
  const sitePerf = useMemo(() => computeSitePerformance(sites, jobs), [sites, jobs])

  const rangeTotals = useMemo(
    () =>
      trendData.reduce(
        (acc, b) => ({
          created: acc.created + b.created,
          completed: acc.completed + b.completed,
        }),
        { created: 0, completed: 0 },
      ),
    [trendData],
  )

  const attentionItems = useMemo(() => {
    const items = []
    const unassigned = jobs.filter(
      (j) => !j.assignedProviderId && ['requested', 'under_review'].includes(j.status),
    )
    if (unassigned.length > 0) {
      items.push({
        id: 'unassigned',
        title: `${unassigned.length} unassigned request${unassigned.length === 1 ? '' : 's'}`,
        detail: 'Awaiting technician assignment.',
        to: '/client/tickets?status=requested',
        Icon: UserX,
        tone: 'is-warning',
      })
    }
    const urgentActive = jobs.filter(
      (j) =>
        j.priority === 'Urgent' &&
        ['requested', 'under_review', 'assigned', 'accepted', 'in_progress'].includes(j.status),
    )
    if (urgentActive.length > 0) {
      items.push({
        id: 'urgent',
        title: `${urgentActive.length} urgent active ticket${urgentActive.length === 1 ? '' : 's'}`,
        detail: urgentActive.map((j) => `#${j.ref}`).slice(0, 3).join(', '),
        to: '/client/tickets?priority=Urgent',
        Icon: AlertTriangle,
        tone: 'is-error',
      })
    }
    if (kpis.overdueCount > 0) {
      items.push({
        id: 'overdue',
        title: `${kpis.overdueCount} overdue invoice${kpis.overdueCount === 1 ? '' : 's'}`,
        detail: `₹${kpis.overdueAmount.toLocaleString('en-IN')} overdue (of ₹${kpis.outstandingAmount.toLocaleString('en-IN')} total unpaid).`,
        to: '/client/invoices?status=overdue',
        Icon: Receipt,
        tone: 'is-error',
      })
    }
    const openCmps = complaints.filter((c) => c.status !== 'resolved')
    if (openCmps.length > 0) {
      items.push({
        id: 'complaints',
        title: `${openCmps.length} open complaint${openCmps.length === 1 ? '' : 's'}`,
        detail: 'Requires follow-up review.',
        to: '/client/complaints',
        Icon: Clock,
        tone: 'is-warning',
      })
    }
    return items
  }, [jobs, complaints, kpis.overdueCount, kpis.outstandingAmount])

  const recentJobs = useMemo(
    () =>
      [...jobs]
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 6),
    [jobs],
  )

  const activeJob = jobs.find((j) => j.id === activeJobId) || null

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow font-bold">OPERATIONS OVERVIEW</span>
            <span className="demo-workspace-pill">Demo workspace</span>
          </div>
          <h1 className="b2b-h1 mt-1 leading-tight">{orgName}</h1>
          <p className="text-sm text-muted mt-1">
            Monitor service requests, site performance and outstanding payments.
          </p>
        </div>
        <small className="text-xs text-muted">
          KPIs &amp; status totals show all records for the selected site
        </small>
      </div>

      <div className="kpi-grid kpi-grid-equal">
        <Link to="/client/tickets" className="kpi-link-wrap">
          <KpiCard label="Total service requests" value={kpis.total} icon={ClipboardList} />
        </Link>
        <Link to="/client/tickets?status=assigned" className="kpi-link-wrap">
          <KpiCard label="Active tickets" value={kpis.active} icon={Clock} />
        </Link>
        <Link to="/client/tickets?status=completed" className="kpi-link-wrap">
          <KpiCard label="Resolved tickets" value={kpis.resolved} icon={CheckCircle2} />
        </Link>
        <Link to="/client/invoices?status=unpaid" className="kpi-link-wrap">
          <KpiCard
            label="Outstanding invoices"
            value={`₹${kpis.outstandingAmount.toLocaleString('en-IN')}`}
            hint={kpis.overdueCount > 0 ? `${kpis.overdueCount} overdue` : undefined}
            icon={Receipt}
          />
        </Link>
      </div>

      {attentionItems.length > 0 && (
        <section className="b2b-attention-bar" aria-labelledby="needs-attention-title">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 id="needs-attention-title" className="text-sm font-bold text-ink">
              Needs attention
            </h2>
            <span className="text-xs text-muted tabular-nums">
              {attentionItems.length} item{attentionItems.length === 1 ? '' : 's'}
            </span>
          </div>
          <div className="b2b-attention-grid">
            {attentionItems.map(({ id, title, detail, to, Icon, tone }) => (
              <Link key={id} to={to} className={'b2b-attention-item ' + tone}>
                <Icon size={16} className="shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <strong className="block text-sm text-ink leading-snug">{title}</strong>
                  <small className="text-xs text-muted block leading-snug">{detail}</small>
                </div>
                <ArrowRight size={14} className="ml-auto shrink-0 text-muted" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="b2b-chart-grid">
        {/* A. Service Request Trends */}
        <section className="box b2b-chart-card" aria-labelledby="trend-chart-title">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 id="trend-chart-title" className="text-base">
                Service request trends
              </h2>
              <small className="tabular-nums">
                Last {rangeDays} days · {rangeTotals.created} created · {rangeTotals.completed} completed
              </small>
            </div>
            <div className="ds-filters" role="group" aria-label="Trend chart time range">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={'ds-filter-btn min-h-[32px] px-3 text-xs' + (rangeDays === d ? ' is-active' : '')}
                  aria-pressed={rangeDays === d}
                  onClick={() => setRangeDays(d)}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
          {jobs.length === 0 ? (
            <div className="b2b-chart-empty">No tickets in the selected site scope.</div>
          ) : (
            <div
              className="b2b-chart-box"
              role="img"
              aria-label={`Area chart comparing created and completed service requests over the last ${rangeDays} days`}
            >
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2ece9" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} iconType="circle" />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created tickets"
                    stroke="#0891b2"
                    fill="#d7f3fa"
                    strokeWidth={2.2}
                    activeDot={{ r: 5 }}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed tickets"
                    stroke="#006d61"
                    fill="#d4f1ea"
                    strokeWidth={2.2}
                    activeDot={{ r: 5 }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* B. Ticket Status Distribution */}
        <section className="box b2b-chart-card" aria-labelledby="status-chart-title">
          <div className="mb-3">
            <h2 id="status-chart-title" className="text-base">
              Ticket status distribution
            </h2>
            <small>Select a status to filter requests</small>
          </div>
          {statusData.length === 0 ? (
            <div className="b2b-chart-empty">No status data available.</div>
          ) : (
            <div className="grid gap-3">
              <div
                className="b2b-chart-box"
                role="img"
                aria-label={`Donut chart showing ${jobs.length} total tickets across statuses`}
              >
                <ResponsiveContainer width="100%" height={196}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={2}
                      isAnimationActive={false}
                      onClick={(entry) => {
                        if (entry?.status) {
                          navigate('/client/tickets?status=' + encodeURIComponent(entry.status))
                        }
                      }}
                    >
                      {statusData.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || '#64748b'}
                          cursor="pointer"
                        />
                      ))}
                    </Pie>
                    <text
                      x="50%"
                      y="46%"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="donut-center-num"
                    >
                      {jobs.length}
                    </text>
                    <text
                      x="50%"
                      y="58%"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="donut-center-lbl"
                    >
                      tickets
                    </text>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2">
                {statusData.map((entry) => (
                  <button
                    key={entry.status}
                    type="button"
                    className="b2b-legend-chip"
                    onClick={() => navigate('/client/tickets?status=' + encodeURIComponent(entry.status))}
                  >
                    <span
                      className="b2b-legend-dot"
                      style={{ background: STATUS_COLORS[entry.status] || '#64748b' }}
                      aria-hidden="true"
                    />
                    <span>{entry.name}</span>
                    <strong className="tabular-nums">{entry.value}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* C. Site Performance */}
      <section className="box b2b-chart-card" aria-labelledby="site-perf-title">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 id="site-perf-title" className="text-base">
              Site performance
            </h2>
            <small>Total, completed and active requests across active locations</small>
          </div>
          <Link to="/client/sites" className="action text-sm inline-flex items-center gap-1">
            Manage sites
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {sitePerf.length === 0 ? (
          <div className="b2b-chart-empty">No active sites configured.</div>
        ) : (
          <div
            className="b2b-chart-box"
            role="img"
            aria-label="Bar chart comparing ticket volume by corporate site"
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={sitePerf} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2ece9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} iconType="circle" />
                <Bar dataKey="total" name="Total" fill="#0d2f33" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="completed" name="Completed" fill="#006d61" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="outstanding" name="Active" fill="#0891b2" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* D. Recent Service Requests */}
      <section className="box b2b-chart-card" aria-labelledby="recent-corp-title">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 id="recent-corp-title" className="text-base">
              Recent service requests
            </h2>
            <small>Latest tickets in the selected site scope</small>
          </div>
          <Link to="/client/tickets" className="action text-sm inline-flex items-center gap-1">
            View all requests
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {recentJobs.length === 0 ? (
          <div className="b2b-chart-empty">No recent service requests.</div>
        ) : (
          <>
            <div className="ds-table-wrap hidden md:block">
              <table className="ds-table">
                <thead>
                  <tr>
                    <th>Ticket ID</th>
                    <th>Site</th>
                    <th>Service</th>
                    <th>Created</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentJobs.map((j) => (
                    <tr
                      key={j.id}
                      className="b2b-row-click"
                      onClick={() => setActiveJobId(j.id)}
                    >
                      <td className="font-bold tabular-nums">#{j.ref}</td>
                      <td>{j.siteLabel}</td>
                      <td>{getServiceById(j.serviceId)?.name || j.serviceId}</td>
                      <td className="tabular-nums whitespace-nowrap">
                        {j.createdAt
                          ? new Date(j.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })
                          : '—'}
                      </td>
                      <td>
                        <span className={'prio-badge prio-' + (j.priority || 'Medium').toLowerCase()}>
                          {j.priority || 'Medium'}
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={j.status} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="action text-xs"
                          onClick={(e) => {
                            e.stopPropagation()
                            setActiveJobId(j.id)
                          }}
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-2.5 md:hidden">
              {recentJobs.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  className="cust-mini-item text-left"
                  onClick={() => setActiveJobId(j.id)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm tabular-nums">#{j.ref}</strong>
                    <StatusBadge status={j.status} />
                  </div>
                  <div className="text-xs text-ink-secondary mt-1">
                    {getServiceById(j.serviceId)?.name || j.serviceId} · {j.siteLabel}
                  </div>
                  <small className="text-xs text-muted mt-0.5 block">
                    Pro: {selectors.providerName(j.assignedProviderId)}
                  </small>
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      <TicketDrawer
        job={activeJob}
        complaints={complaints}
        onClose={() => setActiveJobId('')}
      />
    </div>
  )
}
