import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileWarning,
  ShieldAlert,
  Star,
  UserCheck,
  Wallet,
  Wrench,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { usePlatform } from '../../context/AppContext'
import {
  computeAdminMetrics,
  computeAdminTrendSeries,
  computeCategoryPerformance,
  computeLocationPerformance,
  computeNeedsAttention,
  computeRevenueBreakdown,
  computeSourceDistribution,
  formatInr,
  getEffectiveServiceCatalog,
  resolveDateBounds,
} from '../../utils/adminConfig'

const ALERT_ICONS = {
  unassigned: UserCheck,
  urgent: ShieldAlert,
  'overdue-oem': Clock,
  complaints: AlertTriangle,
  reviews: Star,
  kyc: ClipboardList,
  'overdue-invoices': FileWarning,
}

export default function AdminOverview() {
  const { state } = usePlatform()
  const [rangeKey, setRangeKey] = useState('30d')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  const bounds = useMemo(
    () => resolveDateBounds(rangeKey, customStart, customEnd),
    [rangeKey, customStart, customEnd],
  )
  const effectiveCatalog = useMemo(
    () => getEffectiveServiceCatalog(state.serviceConfigOverrides),
    [state.serviceConfigOverrides],
  )
  const metrics = useMemo(() => computeAdminMetrics(state, bounds), [state, bounds])
  const attention = useMemo(() => computeNeedsAttention(state), [state])
  const trendDays = rangeKey === 'today' ? 7 : rangeKey === '7d' ? 7 : rangeKey === '90d' ? 90 : 30
  const trends = useMemo(() => computeAdminTrendSeries(state.jobs, trendDays), [state.jobs, trendDays])
  const sourceDist = useMemo(() => computeSourceDistribution(state.jobs), [state.jobs])
  const categoryPerf = useMemo(
    () => computeCategoryPerformance(state.jobs, effectiveCatalog),
    [state.jobs, effectiveCatalog],
  )
  const revenue = useMemo(
    () => computeRevenueBreakdown(state.invoices, state.earnings),
    [state.invoices, state.earnings],
  )
  const locations = useMemo(
    () =>
      computeLocationPerformance(
        state.pincodeCoverage,
        state.jobs,
        state.serviceProviders,
        state.complaints,
      ),
    [state.pincodeCoverage, state.jobs, state.serviceProviders, state.complaints],
  )

  const kpis = [
    {
      label: 'Total bookings',
      value: metrics.totalBookings,
      sub: `${bounds.label} · ${metrics.totalBookingsAllTime} overall`,
      to: '/admin/bookings',
      Icon: CalendarCheck,
    },
    {
      label: 'Active jobs',
      value: metrics.activeJobs,
      sub: 'Live operational total',
      to: '/admin/bookings?status=active',
      Icon: Clock,
    },
    {
      label: 'Completed services',
      value: metrics.completedServices,
      sub: `${bounds.label} · ${metrics.completedAllTime} overall`,
      to: '/admin/bookings?status=completed',
      Icon: CheckCircle2,
    },
    {
      label: 'Available technicians',
      value: metrics.availableTechnicians,
      sub: `of ${metrics.totalTechnicians} registered`,
      to: '/admin/providers?availability=available',
      Icon: Wrench,
    },
    {
      label: 'Collected revenue',
      value: formatInr(metrics.collectedRevenue),
      sub: 'Paid invoices & advances',
      to: '/admin/payments',
      Icon: Wallet,
    },
    {
      label: 'Open complaints',
      value: metrics.openComplaints,
      sub: 'Awaiting resolution',
      to: '/admin/complaints',
      Icon: AlertTriangle,
    },
  ]

  const totalSourceCount = sourceDist.reduce((s, d) => s + d.value, 0)
  const revenueData = [
    { name: 'Collected', amount: revenue.collected, color: '#006d61' },
    { name: 'Outstanding', amount: revenue.outstanding, color: '#0ea5a0' },
    { name: 'Overdue', amount: revenue.overdue, color: '#dc2626' },
  ]

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>Operations Overview</h1>
          <p>Monitor bookings, service performance and business activity across the platform.</p>
        </div>

        <div className="adm-date-controls">
          <div className="adm-seg-group" role="tablist" aria-label="Date range filter">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7d' },
              { id: '30d', label: '30d' },
              { id: '90d', label: '90d' },
              { id: 'custom', label: 'Custom' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={rangeKey === opt.id}
                className={'adm-seg-btn' + (rangeKey === opt.id ? ' is-active' : '')}
                onClick={() => setRangeKey(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {rangeKey === 'custom' && (
            <div className="adm-custom-dates">
              <input
                type="date"
                aria-label="Start date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
              />
              <span>to</span>
              <input
                type="date"
                aria-label="End date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
              />
            </div>
          )}
        </div>
      </header>

      {/* 6 Dynamic KPI Cards */}
      <section className="adm-kpi-grid" aria-label="Key operational metrics">
        {kpis.map(({ label, value, sub, to, Icon }) => (
          <Link key={label} to={to} className="adm-kpi-card">
            <div className="adm-kpi-top">
              <span>{label}</span>
              <Icon size={16} className="text-brand shrink-0" aria-hidden="true" />
            </div>
            <strong className="adm-kpi-val tabular-nums">{value}</strong>
            <small className="adm-kpi-sub">{sub}</small>
          </Link>
        ))}
      </section>

      {/* Needs Attention Centre (Non-zero live items only) */}
      {attention.length > 0 && (
        <section className="adm-card" aria-labelledby="adm-attention-title">
          <div className="adm-card-head">
            <h2 id="adm-attention-title">Needs attention</h2>
            <span className="adm-pill is-warn tabular-nums">{attention.length} queues</span>
          </div>
          <div className="adm-attention-grid">
            {attention.map((item) => {
              const Icon = ALERT_ICONS[item.id] || AlertTriangle
              return (
                <Link key={item.id} to={item.to} className={'adm-attn-item is-' + item.tone}>
                  <span className="adm-attn-icon" aria-hidden="true">
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong>{item.title}</strong>
                    <small>{item.actionLabel}</small>
                  </span>
                  <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Analytics Row 1: Trends + Booking Sources */}
      <div className="adm-chart-row">
        <section className="adm-card" aria-label="Booking and completion trends">
          <div className="adm-card-head">
            <h2>Booking &amp; completion trends</h2>
            <span className="text-xs text-muted">Last {trendDays} days</span>
          </div>
          <div className="adm-chart-box">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={trends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6ecee" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5b6d72' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5b6d72' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#006d61"
                  fill="#006d6122"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#102f32"
                  fill="#102f3218"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="adm-card" aria-label="Booking source distribution">
          <div className="adm-card-head">
            <h2>Booking sources</h2>
            <span className="text-xs text-muted tabular-nums">{totalSourceCount} total</span>
          </div>
          <div className="adm-donut-wrap">
            <div className="adm-donut-box">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={sourceDist}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={54}
                    outerRadius={80}
                    paddingAngle={2}
                    isAnimationActive={false}
                  >
                    {sourceDist.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="adm-donut-center" aria-hidden="true">
                <strong className="tabular-nums">{totalSourceCount}</strong>
                <span>jobs</span>
              </div>
            </div>
            <ul className="adm-legend">
              {sourceDist.map((s) => (
                <li key={s.key}>
                  <span className="adm-swatch" style={{ background: s.color }} aria-hidden="true" />
                  <span>{s.name}</span>
                  <strong className="tabular-nums">{s.value}</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Analytics Row 2: Service Categories + Revenue Overview */}
      <div className="adm-chart-row">
        <section className="adm-card" aria-label="Service category performance">
          <div className="adm-card-head">
            <h2>Service category volume</h2>
            <span className="text-xs text-muted">All 9 categories</span>
          </div>
          <div className="adm-chart-box">
            <ResponsiveContainer width="100%" height={270}>
              <BarChart
                data={categoryPerf}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e6ecee" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#5b6d72' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={122}
                  tick={{ fontSize: 11, fill: '#273a3f' }}
                />
                <Tooltip />
                <Bar
                  dataKey="bookings"
                  name="Bookings"
                  fill="#006d61"
                  radius={[0, 6, 6, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="adm-card" aria-label="Revenue overview">
          <div className="adm-card-head">
            <h2>Revenue overview</h2>
            <Link to="/admin/payments" className="action text-xs">
              Open finance
            </Link>
          </div>
          <div className="adm-chart-box">
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={revenueData} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6ecee" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#273a3f' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5b6d72' }} />
                <Tooltip formatter={(val) => formatInr(val)} />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                  {revenueData.map((r) => (
                    <Cell key={r.name} fill={r.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="adm-rev-summary">
            <div>
              <small>Collected</small>
              <strong className="tabular-nums">{formatInr(revenue.collected)}</strong>
            </div>
            <div>
              <small>Outstanding</small>
              <strong className="tabular-nums">{formatInr(revenue.outstanding)}</strong>
            </div>
            <div>
              <small>Overdue</small>
              <strong className="tabular-nums text-error-fg">{formatInr(revenue.overdue)}</strong>
            </div>
          </div>
        </section>
      </div>

      {/* Location Performance Table */}
      <section className="adm-card" aria-labelledby="adm-loc-title">
        <div className="adm-card-head">
          <h2 id="adm-loc-title">Location performance</h2>
          <span className="text-xs text-muted">Configured coverage areas</span>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Location</th>
                <th>PIN</th>
                <th>Bookings</th>
                <th>Active pros</th>
                <th>Completion rate</th>
                <th>Open complaints</th>
              </tr>
            </thead>
            <tbody>
              {locations.map((loc) => (
                <tr key={loc.pincode}>
                  <td>
                    <strong>{loc.areaName}</strong>
                  </td>
                  <td className="tabular-nums">{loc.pincode}</td>
                  <td className="tabular-nums">{loc.bookingVolume}</td>
                  <td className="tabular-nums">{loc.activeTechnicians}</td>
                  <td className="tabular-nums">
                    {loc.completionRate !== null ? `${loc.completionRate}%` : '—'}
                  </td>
                  <td className="tabular-nums">{loc.openComplaints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
