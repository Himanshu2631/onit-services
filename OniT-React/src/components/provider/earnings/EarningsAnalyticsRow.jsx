import { useState } from 'react'
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatInr } from '../../../utils/providerEarnings'

function EarningsTooltip({ active, payload, label, hideAmounts }) {
  if (!active || !payload?.length) return null
  const pt = payload[0]?.payload
  if (!pt) return null

  return (
    <div className="pea-tip">
      <strong>{label}</strong>
      {pt.singleJob ? (
        <>
          <div className="pea-tip-row">
            <span>Customer charge</span>
            <strong className="tabular-nums">{formatInr(pt.gross, hideAmounts)}</strong>
          </div>
          <div className="pea-tip-row">
            <span>Your earnings</span>
            <strong className="tabular-nums is-teal">{formatInr(pt.payout, hideAmounts)}</strong>
          </div>
          <div className="pea-tip-row">
            <span>Payment status</span>
            <strong>{pt.singleJob.statusLabel}</strong>
          </div>
        </>
      ) : (
        <>
          {payload.map((entry) => (
            <div key={entry.dataKey} className="pea-tip-row">
              <span>{entry.name}</span>
              <strong className="tabular-nums">{formatInr(entry.value, hideAmounts)}</strong>
            </div>
          ))}
          {pt.count > 0 && (
            <small className="pea-tip-count tabular-nums">
              {pt.count} earning {pt.count === 1 ? 'record' : 'records'}
            </small>
          )}
        </>
      )}
    </div>
  )
}

export function EarningsChartCard({ series = [], rangeDays, hideAmounts, onResetRange }) {
  const [compareGross, setCompareGross] = useState(false)
  const hasAny = series.some((d) => d.payout > 0 || d.gross > 0)

  return (
    <section className="pea-card pea-chart-card" aria-labelledby="pea-chart-heading">
      <div className="pea-chart-head">
        <div>
          <h2 id="pea-chart-heading">Earnings overview</h2>
          <p>Your earnings during the last {rangeDays} days.</p>
        </div>

        <label className="pea-compare-toggle">
          <input
            type="checkbox"
            checked={compareGross}
            onChange={(e) => setCompareGross(e.target.checked)}
          />
          <span>Compare with customer charges</span>
        </label>
      </div>

      {!hasAny ? (
        <div className="pea-inline-empty">
          <p>No earnings recorded in the last {rangeDays} days.</p>
          {rangeDays !== 90 && (
            <button type="button" className="pea-btn-outline" onClick={onResetRange}>
              Change date range
            </button>
          )}
        </div>
      ) : (
        <div
          className="pea-chart-box"
          role="img"
          aria-label={`Bar chart showing technician earnings over the last ${rangeDays} days`}
        >
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={series} margin={{ top: 8, right: 10, left: -8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#E8F0EE" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#526460' }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#526460' }}
                tickFormatter={(v) => (hideAmounts ? '•' : `₹${v}`)}
              />
              <Tooltip content={<EarningsTooltip hideAmounts={hideAmounts} />} />
              {compareGross && (
                <Bar
                  dataKey="gross"
                  name="Customer charge"
                  fill="#CBD8D4"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              )}
              <Bar
                dataKey="payout"
                name="Your earnings"
                fill="#00766C"
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

export function PendingSummaryCard({ totals, hideAmounts, onViewPending, onSelectRecord }) {
  return (
    <section className="pea-card pea-pending-card" aria-labelledby="pea-pend-heading">
      <div className="pea-pend-head">
        <h2 id="pea-pend-heading">Payment summary</h2>
        <span className="pea-count-pill tabular-nums">{totals.recordCount} records</span>
      </div>

      <dl className="pea-sum-dl">
        <div>
          <dt>
            <CheckCircle2 size={15} className="is-green" aria-hidden="true" />
            <span>Payment received</span>
          </dt>
          <dd className="tabular-nums">
            {formatInr(totals.settledAmount, hideAmounts)}
            <small>
              {totals.settledCount} {totals.settledCount === 1 ? 'job' : 'jobs'}
            </small>
          </dd>
        </div>
        <div>
          <dt>
            <Clock size={15} className="is-amber" aria-hidden="true" />
            <span>Pending payment</span>
          </dt>
          <dd className="tabular-nums">
            {formatInr(totals.pendingAmount, hideAmounts)}
            <small>
              {totals.pendingCount} {totals.pendingCount === 1 ? 'job' : 'jobs'}
            </small>
          </dd>
        </div>
      </dl>

      {totals.pendingItems.length === 0 ? (
        <div className="pea-caught-up" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <div>
            <strong>You&apos;re all caught up.</strong>
            <p>No pending payments for this period.</p>
          </div>
        </div>
      ) : (
        <>
          <ul className="pea-pend-list">
            {totals.pendingItems.slice(0, 3).map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="pea-pend-item"
                  onClick={() => onSelectRecord(item)}
                >
                  <div className="min-w-0">
                    <strong>{item.serviceName}</strong>
                    <small className="tabular-nums">#{item.jobRef}</small>
                  </div>
                  <strong className="pea-pend-amt tabular-nums">
                    {formatInr(item.payoutAmount, hideAmounts)}
                  </strong>
                </button>
              </li>
            ))}
          </ul>

          <button type="button" className="pea-link-cta" onClick={onViewPending}>
            <span>View pending payments</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </>
      )}
    </section>
  )
}
