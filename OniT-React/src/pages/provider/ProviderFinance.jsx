import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CheckCircle2, Clock, Download, Star, Wallet } from 'lucide-react'
import { getServiceById } from '../../data/catalog'
import { toCsv, triggerCsvDownload } from '../../utils/csv'
import {
  computeProviderEarningsSeries,
  computeProviderReviews,
  computeProviderSummary,
  DEFAULT_DEMO_PAYOUT_POLICY,
} from '../../utils/providerAnalytics'
import { usePlatform } from '../../context/AppContext'
import { EmptyState, KpiCard, StatusBadge } from '../../components/common/DashboardUI'

export function ProviderEarningsView({ provider, jobs, earnings }) {
  const { actions } = usePlatform()
  const [rangeDays, setRangeDays] = useState(30)
  const ownEarnings = useMemo(
    () =>
      earnings
        .filter((e) => e.providerId === provider?.id)
        .sort((a, b) => (b.recordedAt || 0) - (a.recordedAt || 0)),
    [earnings, provider?.id],
  )
  const summary = useMemo(
    () => computeProviderSummary(provider?.id, jobs, earnings, []),
    [provider?.id, jobs, earnings],
  )
  const series = useMemo(
    () => computeProviderEarningsSeries(ownEarnings, rangeDays),
    [ownEarnings, rangeDays],
  )

  function exportCsv() {
    const headers = ['Entry ID', 'Job Ref', 'Gross Charge (INR)', 'Sample Payout (INR)', 'Status', 'Date']
    const rows = ownEarnings.map((e) => [
      e.id,
      jobs.find((j) => j.id === e.jobId)?.ref || e.jobId,
      e.grossAmount,
      e.payoutAmount,
      e.status,
      e.recordedAt ? new Date(e.recordedAt).toLocaleDateString('en-IN') : '',
    ])
    triggerCsvDownload('onit-provider-earnings.csv', toCsv(headers, rows))
  }

  return (
    <div className="prov-stack">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Earnings &amp; Payments</h1>
          <p className="text-xs text-muted mt-1">{DEFAULT_DEMO_PAYOUT_POLICY.note}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="ds-filters" role="group" aria-label="Earnings date range">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                className={'ds-filter-btn' + (rangeDays === d ? ' is-active' : '')}
                aria-pressed={rangeDays === d}
                onClick={() => setRangeDays(d)}
              >
                {d}d
              </button>
            ))}
          </div>
          <button
            type="button"
            className="outline-btn b2b-action-btn"
            disabled={!ownEarnings.length}
            onClick={exportCsv}
          >
            <Download size={14} aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="prov-metric-grid kpi-grid-equal">
        <KpiCard label="Today" value={`₹${summary.todayEarnings}`} icon={Wallet} />
        <KpiCard label="This week" value={`₹${summary.weekEarnings}`} icon={Wallet} />
        <KpiCard label="Monthly" value={`₹${summary.monthEarnings}`} icon={Wallet} />
        <KpiCard label="Pending settlement" value={`₹${summary.pendingSettlements}`} icon={Clock} />
        <KpiCard label="Paid settlement" value={`₹${summary.paidSettlements}`} icon={CheckCircle2} />
      </div>

      <section className="box b2b-chart-card" aria-labelledby="prov-earn-chart-title">
        <h2 id="prov-earn-chart-title" className="text-base">
          Sample earnings trend ({rangeDays} days)
        </h2>
        <small>Customer gross visit charge vs technician sample payout (INR)</small>
        {ownEarnings.length === 0 ? (
          <div className="b2b-chart-empty mt-3">Complete jobs to generate earnings history.</div>
        ) : (
          <div className="b2b-chart-box mt-3" role="img" aria-label="Bar chart of gross charges versus sample payouts">
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={series} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2ece9" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#3f5653' }} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="gross" name="Customer charge (₹)" fill="#cbd5e1" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="payout" name="Sample payout (₹)" fill="#006d61" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="stack">
        <h2 className="text-base">Job-wise earnings &amp; settlement ledger</h2>
        {ownEarnings.length === 0 ? (
          <EmptyState
            title="No earnings recorded yet"
            body="Completing a job records exactly one sample payout entry."
          />
        ) : (
          <div className="grid gap-2.5">
            {ownEarnings.map((e) => {
              const job = jobs.find((j) => j.id === e.jobId)
              return (
                <article key={e.id} className="box flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="tabular-nums">#{job?.ref || e.jobId}</strong>
                      <StatusBadge status={e.status} />
                    </div>
                    <small className="text-xs text-muted block mt-0.5 tabular-nums">
                      Customer charge: ₹{e.grossAmount} ·{' '}
                      {e.recordedAt
                        ? new Date(e.recordedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'Recorded'}
                    </small>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <strong className="text-base text-brand tabular-nums">₹{e.payoutAmount}</strong>
                      <small className="block text-[11px] text-muted">sample payout</small>
                    </div>
                    {e.status === 'pending' && (
                      <button
                        type="button"
                        className="outline-btn py-1.5 px-3 min-h-[36px] text-xs"
                        onClick={() => actions.updateEarningStatus(e.id, 'settled')}
                      >
                        Mark settled (demo)
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export function ProviderReviewsView({ provider, jobs, reviews }) {
  const stats = useMemo(
    () => computeProviderReviews(reviews, provider?.id),
    [reviews, provider?.id],
  )

  return (
    <div className="prov-stack">
      <div>
        <h1 className="b2b-h1">Ratings &amp; Reviews</h1>
        <p className="text-xs text-muted mt-1">
          Calculated solely from approved provider-specific feedback. Pending moderation entries
          are excluded and OniT’s published 4.8/5 rating is never modified.
        </p>
      </div>

      {stats.count === 0 ? (
        <EmptyState
          icon={Star}
          title="No approved reviews yet"
          body="Approved feedback for completed visits assigned to this technician appears here."
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-[220px_1fr]">
            <div className="box items-center justify-center text-center">
              <strong className="text-4xl font-bold text-ink tabular-nums">{stats.average}</strong>
              <div className="inline-flex items-center gap-1 text-amber-500 mt-1" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={16} fill={n <= Math.round(stats.average) ? 'currentColor' : 'none'} />
                ))}
              </div>
              <small className="text-xs text-muted mt-1 tabular-nums">
                {stats.count} approved review{stats.count === 1 ? '' : 's'}
              </small>
            </div>
            <div className="box grid gap-2 justify-center">
              {stats.distribution.map((row) => (
                <div key={row.stars} className="flex items-center gap-2 text-xs font-bold tabular-nums">
                  <span className="w-8">{row.stars}★</span>
                  <div className="tat-bar flex-1">
                    <span className="is-ok" style={{ width: `${row.pct}%` }} />
                  </div>
                  <span className="w-8 text-right text-muted">{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3">
            {stats.eligible.map((r) => {
              const job = jobs.find((j) => j.id === r.jobId)
              return (
                <article key={r.id} className="box">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm tabular-nums">
                        #{job?.ref || r.jobId}
                      </strong>
                      <span className="badge badge-assigned">
                        {getServiceById(r.serviceId)?.name || r.serviceId}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600 tabular-nums">
                      <Star size={14} fill="currentColor" aria-hidden="true" />
                      {r.stars} / 5
                    </span>
                  </div>
                  <p className="text-sm text-ink-secondary">{r.comment}</p>
                  <small className="text-xs text-muted tabular-nums">
                    {r.createdAt
                      ? new Date(r.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : ''}
                  </small>
                </article>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
