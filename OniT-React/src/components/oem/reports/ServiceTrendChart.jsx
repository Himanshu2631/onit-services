import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const GRANULARITY_OPTIONS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
]

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #dce8e5',
  borderRadius: '12px',
  boxShadow: '0 8px 20px rgba(16, 43, 43, 0.08)',
  fontSize: '12.5px',
  color: '#102b2b',
}

export default function ServiceTrendChart({
  data = [],
  granularity,
  onGranularityChange,
}) {
  const hasActivity = data.some((d) => d.created > 0 || d.completed > 0)

  return (
    <section className="mis-chart-card" aria-labelledby="mis-trend-heading">
      <div className="mis-chart-head">
        <div>
          <h2 id="mis-trend-heading" className="mis-chart-title">
            Service request trends
          </h2>
          <p className="mis-chart-sub">
            Created vs completed timestamps across the selected period
          </p>
        </div>

        <div className="mis-seg" role="tablist" aria-label="Trend chart grouping">
          {GRANULARITY_OPTIONS.map((opt) => {
            const active = granularity === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={'mis-seg-btn' + (active ? ' is-active' : '')}
                onClick={() => onGranularityChange(opt.id)}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mis-trend-legend" aria-hidden="true">
        <span>
          <i style={{ background: '#00766C' }} />
          Created tickets
        </span>
        <span>
          <i style={{ background: '#4387C7' }} />
          Completed tickets
        </span>
      </div>

      {!hasActivity ? (
        <div className="mis-chart-empty">
          <p>No timestamped ticket activity found for the selected period.</p>
        </div>
      ) : (
        <div className="mis-trend-canvas">
          <ResponsiveContainer width="100%" height={276}>
            <AreaChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="misCreatedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00766C" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#00766C" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="misCompletedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4387C7" stopOpacity={0.16} />
                  <stop offset="95%" stopColor="#4387C7" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7efed" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#526460' }}
                axisLine={false}
                tickLine={false}
                minTickGap={18}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 12, fill: '#526460' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="created"
                name="Tickets created"
                stroke="#00766C"
                strokeWidth={2.2}
                fill="url(#misCreatedFill)"
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="completed"
                name="Tickets completed"
                stroke="#4387C7"
                strokeWidth={2.2}
                fill="url(#misCompletedFill)"
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
