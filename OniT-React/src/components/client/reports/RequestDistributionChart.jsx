import { useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #dce8e5',
  borderRadius: '12px',
  boxShadow: '0 8px 20px rgba(16, 43, 43, 0.08)',
  fontSize: '12.5px',
  color: '#102b2b',
}

export default function RequestDistributionChart({ groups = [], total = 0 }) {
  const [activeKey, setActiveKey] = useState('')
  const nonZero = groups.filter((g) => g.value > 0)

  return (
    <section className="cr-chart-card" aria-labelledby="cr-dist-heading">
      <div className="cr-chart-head">
        <div>
          <h2 id="cr-dist-heading" className="cr-chart-title">
            Request distribution
          </h2>
          <p className="cr-chart-sub">Mutually exclusive status breakdown</p>
        </div>
      </div>

      {total === 0 || nonZero.length === 0 ? (
        <div className="cr-chart-empty">
          <p>No requests to break down for the selected filters.</p>
        </div>
      ) : (
        <>
          <div className="cr-donut-wrap">
            <ResponsiveContainer width="100%" height={206}>
              <PieChart>
                <Pie
                  data={nonZero}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={88}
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
                        fillOpacity={dimmed ? 0.32 : 1}
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    )
                  })}
                </Pie>
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name, item) => [
                    `${value} (${item?.payload?.pct ?? 0}%)`,
                    name,
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="cr-donut-center" aria-hidden="true">
              <strong className="tabular-nums">{total}</strong>
              <span>Total requests</span>
            </div>
          </div>

          <ul className="cr-dist-legend" aria-label="Status distribution legend">
            {groups.map((item) => {
              const selected = activeKey === item.key
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    className={'cr-legend-row' + (selected ? ' is-highlighted' : '')}
                    onClick={() => setActiveKey((prev) => (prev === item.key ? '' : item.key))}
                  >
                    <span className="cr-legend-left">
                      <i style={{ background: item.color }} aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    <span className="cr-legend-right tabular-nums">
                      <strong>{item.value}</strong>
                      <small>{item.pct}%</small>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
