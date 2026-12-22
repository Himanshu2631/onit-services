import { useState } from 'react'
import { X } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #dce8e5',
  borderRadius: '12px',
  boxShadow: '0 8px 20px rgba(16, 43, 43, 0.08)',
  fontSize: '12.5px',
  color: '#102b2b',
}

export default function ServiceDistributionChart({
  rows = [],
  total = 0,
  activeType = 'all',
  topInsight = null,
  onSelectType,
}) {
  const [hoverKey, setHoverKey] = useState('')
  const highlightKey = hoverKey || (activeType !== 'all' ? activeType : '')

  function toggleType(name) {
    if (!onSelectType) return
    onSelectType(activeType === name ? 'all' : name)
  }

  return (
    <section className="mis-chart-card" aria-labelledby="mis-dist-heading">
      <div className="mis-chart-head">
        <div>
          <h2 id="mis-dist-heading" className="mis-chart-title">
            Service distribution
          </h2>
          <p className="mis-chart-sub">Click a type to filter report metrics</p>
        </div>

        {activeType !== 'all' && onSelectType && (
          <button
            type="button"
            className="mis-inline-clear"
            onClick={() => onSelectType('all')}
          >
            <X size={12} aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {total === 0 || rows.length === 0 ? (
        <div className="mis-chart-empty">
          <p>No service requests to distribute for the selected filters.</p>
        </div>
      ) : (
        <>
          <div className="mis-donut-wrap">
            <ResponsiveContainer width="100%" height={206}>
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={88}
                  paddingAngle={rows.length > 1 ? 2 : 0}
                  isAnimationActive={false}
                  style={{ cursor: onSelectType ? 'pointer' : 'default' }}
                  onMouseEnter={(_, idx) => setHoverKey(rows[idx]?.key || '')}
                  onMouseLeave={() => setHoverKey('')}
                  onClick={(_, idx) => {
                    const entry = rows[idx]
                    if (entry) toggleType(entry.name)
                  }}
                >
                  {rows.map((entry) => {
                    const dimmed = Boolean(highlightKey && highlightKey !== entry.key)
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

            <div className="mis-donut-center" aria-hidden="true">
              <strong className="tabular-nums">{total}</strong>
              <span>Total tickets</span>
            </div>
          </div>

          <ul className="mis-dist-legend" aria-label="Service type legend">
            {rows.map((item) => {
              const isSelected = activeType === item.name
              const isHighlighted = highlightKey === item.key
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    className={
                      'mis-legend-row' +
                      (isHighlighted ? ' is-highlighted' : '') +
                      (isSelected ? ' is-selected' : '')
                    }
                    onMouseEnter={() => setHoverKey(item.key)}
                    onMouseLeave={() => setHoverKey('')}
                    onClick={() => toggleType(item.name)}
                  >
                    <span className="mis-legend-left">
                      <i style={{ background: item.color }} aria-hidden="true" />
                      <span>{item.name}</span>
                    </span>
                    <span className="mis-legend-right tabular-nums">
                      <strong>{item.value}</strong>
                      <small>{item.pct}%</small>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          {topInsight && <p className="mis-panel-insight">{topInsight}</p>}
        </>
      )}
    </section>
  )
}
