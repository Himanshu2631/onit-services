import { useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatInrExact } from '../../../utils/oemInvoices'

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #dce8e5',
  borderRadius: '11px',
  boxShadow: '0 8px 20px rgba(16, 43, 43, 0.08)',
  fontSize: '12.5px',
  color: '#102b2b',
}

export default function OemCostBreakdownChart({ summary }) {
  const [activeKey, setActiveKey] = useState('')
  const nonZero = (summary.segments || []).filter((s) => s.value > 0)
  const canRenderChart = summary.breakdownReconciled && summary.totalInvoiced > 0 && nonZero.length > 0

  return (
    <section className="oi-cost-card" aria-labelledby="oi-cost-heading">
      <div className="oi-cost-head">
        <div>
          <h2 id="oi-cost-heading">Cost breakdown</h2>
          <p className="oi-cost-sub">
            Reconciled service &amp; spare parts charges
          </p>
        </div>
        <span className="oi-cost-count tabular-nums">
          {summary.totalCount} {summary.totalCount === 1 ? 'invoice' : 'invoices'}
        </span>
      </div>

      {summary.totalCount === 0 ? (
        <div className="oi-cost-empty">
          <p>No invoice charges in the selected scope.</p>
        </div>
      ) : !canRenderChart ? (
        <dl className="oi-cost-fallback">
          <div>
            <dt>Service charges</dt>
            <dd className="tabular-nums">{formatInrExact(summary.totalServiceCharges)}</dd>
          </div>
          <div>
            <dt>Parts charges</dt>
            <dd className="tabular-nums">{formatInrExact(summary.totalPartsCharges)}</dd>
          </div>
          <div className="is-total">
            <dt>Total invoiced</dt>
            <dd className="tabular-nums">{formatInrExact(summary.totalInvoiced)}</dd>
          </div>
        </dl>
      ) : (
        <div className="oi-cost-grid">
          <div className="oi-donut-wrap">
            <ResponsiveContainer width="100%" height={182}>
              <PieChart>
                <Pie
                  data={nonZero}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={nonZero.length > 1 ? 2 : 0}
                  isAnimationActive={false}
                  onMouseEnter={(_, idx) => setActiveKey(nonZero[idx]?.key || '')}
                  onMouseLeave={() => setActiveKey('')}
                >
                  {nonZero.map((entry) => {
                    const dimmed = Boolean(activeKey && activeKey !== entry.key)
                    return (
                      <Cell
                        key={entry.key}
                        fill={entry.color}
                        fillOpacity={dimmed ? 0.3 : 1}
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    )
                  })}
                </Pie>
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name, item) => [
                    `${formatInrExact(value)} (${item?.payload?.pct ?? 0}%)`,
                    name,
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="oi-donut-center" aria-hidden="true">
              <strong className="tabular-nums">{formatInrExact(summary.totalInvoiced)}</strong>
              <span>Total invoiced</span>
            </div>
          </div>

          <div className="oi-cost-legend-col">
            <ul className="oi-legend" aria-label="Invoice cost breakdown legend">
              {summary.segments.map((item) => {
                const selected = activeKey === item.key
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      className={'oi-legend-btn' + (selected ? ' is-active' : '')}
                      onMouseEnter={() => setActiveKey(item.key)}
                      onMouseLeave={() => setActiveKey('')}
                      onClick={() => setActiveKey((prev) => (prev === item.key ? '' : item.key))}
                    >
                      <span className="oi-legend-left">
                        <i style={{ background: item.color }} aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      <span className="oi-legend-right tabular-nums">
                        <strong>{formatInrExact(item.value)}</strong>
                        <small>{item.pct}%</small>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>

            <div className="oi-legend-total">
              <span>Total invoiced</span>
              <strong className="tabular-nums">{formatInrExact(summary.totalInvoiced)}</strong>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
