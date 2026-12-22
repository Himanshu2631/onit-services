import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

function WarrantyTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const item = payload[0]?.payload
  if (!item) return null
  return (
    <div className="oo-chart-tip">
      <strong>{item.name}</strong>
      <div className="oo-tip-row">
        <i style={{ background: item.color }} aria-hidden="true" />
        <span className="tabular-nums">
          {item.value} ({item.pct}%)
        </span>
      </div>
    </div>
  )
}

export default function WarrantyOverview({ total = 0, rows = [] }) {
  const [activeKey, setActiveKey] = useState('')

  return (
    <section className="oo-card oo-warranty-panel" aria-labelledby="oo-wty-heading">
      <div className="oo-section-head">
        <div>
          <h2 id="oo-wty-heading">Warranty overview</h2>
          <p>Distribution by coverage status.</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="oo-chart-empty">No warranty records in this category.</div>
      ) : (
        <>
          <div
            className="oo-donut-wrap"
            role="img"
            aria-label={`Warranty overview across ${total} calls: ${rows.map((r) => `${r.name} ${r.value}`).join(', ')}`}
          >
            <ResponsiveContainer width="100%" height={184}>
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={2}
                  stroke="none"
                  isAnimationActive={false}
                  onMouseEnter={(_, idx) => setActiveKey(rows[idx]?.key || '')}
                  onMouseLeave={() => setActiveKey('')}
                >
                  {rows.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.color}
                      opacity={!activeKey || activeKey === entry.key ? 1 : 0.35}
                      style={{ transition: 'opacity 180ms ease' }}
                    />
                  ))}
                </Pie>
                <text
                  x="50%"
                  y="45%"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="oo-donut-num"
                >
                  {total}
                </text>
                <text
                  x="50%"
                  y="58%"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="oo-donut-lbl"
                >
                  Total calls
                </text>
                <Tooltip content={<WarrantyTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="oo-wty-legend">
            {rows.map((entry) => (
              <li key={entry.key}>
                <Link
                  to={entry.to}
                  className={'oo-wty-row' + (activeKey === entry.key ? ' is-highlight' : '')}
                  onMouseEnter={() => setActiveKey(entry.key)}
                  onMouseLeave={() => setActiveKey('')}
                  onFocus={() => setActiveKey(entry.key)}
                  onBlur={() => setActiveKey('')}
                >
                  <span className="oo-wty-left">
                    <i style={{ background: entry.color }} aria-hidden="true" />
                    <span>{entry.name}</span>
                  </span>
                  <span className="oo-wty-right tabular-nums">
                    <strong>{entry.value}</strong>
                    <small>{entry.pct}%</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="oo-panel-foot is-end">
        <Link to="/oem/warranty" className="oo-text-link">
          <span>Manage warranties</span>
          <ArrowRight size={14} className="oo-cta-arrow" aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
