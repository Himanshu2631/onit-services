import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const RANGES = [7, 30, 90]

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="oo-chart-tip">
      <strong>{label}</strong>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="oo-tip-row">
          <i style={{ background: entry.color }} aria-hidden="true" />
          <span>{entry.name}</span>
          <strong className="tabular-nums">{entry.value}</strong>
        </div>
      ))}
    </div>
  )
}

export default function ServiceTrendChart({
  data = [],
  rangeDays = 30,
  onRangeDaysChange,
}) {
  const hasAny = data.some((d) => d.created > 0 || d.resolved > 0)

  return (
    <section className="oo-card oo-trend-panel" aria-labelledby="oo-trend-heading">
      <div className="oo-section-head">
        <div>
          <h2 id="oo-trend-heading">Service request trends</h2>
          <p>Compare incoming and resolved service requests.</p>
        </div>
        <div className="oo-seg-control" role="group" aria-label="Trend reporting range">
          {RANGES.map((d) => (
            <button
              key={d}
              type="button"
              className={'oo-seg-btn' + (rangeDays === d ? ' is-active' : '')}
              aria-pressed={rangeDays === d}
              onClick={() => onRangeDaysChange(d)}
            >
              {d}D
            </button>
          ))}
        </div>
      </div>

      <div className="oo-trend-legend" aria-hidden="true">
        <span>
          <i style={{ background: '#4387C7' }} />
          Created tickets
        </span>
        <span>
          <i style={{ background: '#00766C' }} />
          Resolved tickets
        </span>
      </div>

      {!hasAny ? (
        <div className="oo-chart-empty">
          No tickets created or resolved in the selected {rangeDays}-day window.
        </div>
      ) : (
        <div
          className="oo-chart-box"
          role="img"
          aria-label={`Line chart comparing created and resolved service requests over the last ${rangeDays} days`}
        >
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="ooGradCreated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4387C7" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#4387C7" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="ooGradResolved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00766C" stopOpacity={0.16} />
                  <stop offset="100%" stopColor="#00766C" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#E8F0EE" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#526460' }}
                dy={6}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#526460' }}
              />
              <Tooltip content={<TrendTooltip />} />
              <Area
                type="monotone"
                dataKey="created"
                name="Created"
                stroke="#4387C7"
                strokeWidth={2.2}
                fill="url(#ooGradCreated)"
                dot={false}
                activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#00766C"
                strokeWidth={2.2}
                fill="url(#ooGradResolved)"
                dot={false}
                activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="oo-panel-foot">
        <span className="oo-foot-note">Chart range applies to trends only</span>
        <Link to="/oem/reports" className="oo-text-link">
          <span>View MIS Reports</span>
          <ArrowRight size={14} className="oo-cta-arrow" aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
