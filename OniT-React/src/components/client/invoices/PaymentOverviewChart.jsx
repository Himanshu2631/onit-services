import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { buildPaymentDistribution } from '../../../utils/corporateInvoices'

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #dce8e5',
  borderRadius: '11px',
  boxShadow: '0 8px 20px rgba(16, 43, 43, 0.08)',
  fontSize: '12.5px',
  color: '#102b2b',
}

export default function PaymentOverviewChart({
  summary,
  activeStatus = 'all',
  onSelectStatus,
}) {
  const segments = buildPaymentDistribution(summary)
  const nonZero = segments.filter((s) => s.value > 0)

  function handleToggle(key) {
    onSelectStatus(activeStatus === key ? 'all' : key)
  }

  return (
    <section className="civ-overview-card" aria-labelledby="civ-overview-heading">
      <div className="civ-ov-head">
        <h2 id="civ-overview-heading">Payment overview</h2>
        <span className="civ-ov-sub tabular-nums">
          {summary.totalCount} {summary.totalCount === 1 ? 'invoice' : 'invoices'}
        </span>
      </div>

      {summary.totalCount === 0 || nonZero.length === 0 ? (
        <div className="civ-ov-empty">
          <p>No invoice records available yet.</p>
        </div>
      ) : (
        <div className="civ-ov-grid">
          <div className="civ-donut-wrap">
            <ResponsiveContainer width="100%" height={178}>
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
                >
                  {nonZero.map((entry) => {
                    const dimmed =
                      activeStatus !== 'all' &&
                      activeStatus !== 'outstanding' &&
                      activeStatus !== entry.key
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
                    `${value} (${item?.payload?.pct ?? 0}%)`,
                    name,
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="civ-donut-center" aria-hidden="true">
              <strong className="tabular-nums">{summary.paidPct}%</strong>
              <span>Invoices paid</span>
            </div>
          </div>

          <ul className="civ-legend" aria-label="Filter invoices by status">
            {segments.map((item) => {
              const selected = activeStatus === item.key
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    className={'civ-legend-btn' + (selected ? ' is-active' : '')}
                    onClick={() => handleToggle(item.key)}
                  >
                    <span className="civ-legend-left">
                      <i style={{ background: item.color }} aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    <span className="civ-legend-right tabular-nums">
                      <strong>{item.value}</strong>
                      <small>{item.pct}%</small>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
