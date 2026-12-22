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

export default function RequestTrendChart({
  data = [],
  granularity,
  onGranularityChange,
}) {
  const hasActivity = data.some((d) => d.created > 0 || d.completed > 0)

  return (
    <section className="cr-chart-card" aria-labelledby="cr-trend-heading">
      <div className="cr-chart-head">
        <div>
          <h2 id="cr-trend-heading" className="cr-chart-title">
            Service request trends
          </h2>
          <p className="cr-chart-sub">Requests created vs completed over time</p>
        </div>

        <div className="cr-seg" role="tablist" aria-label="Trend chart grouping">
          {GRANULARITY_OPTIONS.map((opt) => {
            const active = granularity === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={'cr-seg-btn' + (active ? ' is-active' : '')}
                onClick={() => onGranularityChange(opt.id)}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="cr-trend-legend" aria-hidden="true">
        <span>
          <i style={{ background: '#00766C' }} />
          Created
        </span>
        <span>
          <i style={{ background: '#4387C7' }} />
          Completed
        </span>
      </div>

      {!hasActivity ? (
        <div className="cr-chart-empty">
          <p>No timestamped request activity in the selected period.</p>
        </div>
      ) : (
        <div className="cr-trend-canvas">
          <ResponsiveContainer width="100%" height={272}>
            <AreaChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="crCreatedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00766C" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#00766C" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="crCompletedFill" x1="0" y1="0" x2="0" y2="1">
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
                name="Requests created"
                stroke="#00766C"
                strokeWidth={2.2}
                fill="url(#crCreatedFill)"
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="completed"
                name="Requests completed"
                stroke="#4387C7"
                strokeWidth={2.2}
                fill="url(#crCompletedFill)"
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
