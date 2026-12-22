import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { formatDurationHm } from '../../../utils/oemOverview'

const RING_RADIUS = 52
const RING_CIRC = 2 * Math.PI * RING_RADIUS

export default function ResolutionPerformance({ tatPerf, avgTatHours = null }) {
  const hasResolved = tatPerf.resolvedTotal > 0 && tatPerf.withinPct !== null
  const pct = hasResolved ? Math.min(100, Math.max(0, tatPerf.withinPct)) : 0
  const dashOffset = RING_CIRC * (1 - pct / 100)

  return (
    <section className="oo-card oo-res-panel" aria-labelledby="oo-res-heading">
      <div className="oo-section-head">
        <div>
          <h2 id="oo-res-heading">Resolution performance</h2>
          <p>Historical completed-ticket turnaround results.</p>
        </div>
      </div>

      {!hasResolved ? (
        <div className="oo-chart-empty">
          No completed tickets with valid turnaround timestamps yet.
        </div>
      ) : (
        <div className="oo-res-body">
          <div
            className="oo-ring-wrap"
            role="img"
            aria-label={`${pct}% of completed tickets resolved within turnaround target`}
          >
            <svg width="132" height="132" viewBox="0 0 132 132">
              <circle
                cx="66"
                cy="66"
                r={RING_RADIUS}
                fill="none"
                stroke="#E6F0ED"
                strokeWidth="12"
              />
              <circle
                className="oo-ring-arc"
                cx="66"
                cy="66"
                r={RING_RADIUS}
                fill="none"
                stroke="#00766C"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={RING_CIRC}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 66 66)"
              />
            </svg>
            <div className="oo-ring-center">
              <strong className="tabular-nums">{pct}%</strong>
              <span>within target</span>
            </div>
          </div>

          <dl className="oo-res-metrics">
            <div>
              <dt>Resolved within target</dt>
              <dd className="is-teal tabular-nums">{tatPerf.within}</dd>
            </div>
            <div>
              <dt>Resolved outside target</dt>
              <dd className={tatPerf.late > 0 ? 'is-red tabular-nums' : 'tabular-nums'}>
                {tatPerf.late}
              </dd>
            </div>
            <div>
              <dt>Average turnaround time</dt>
              <dd className="tabular-nums">
                {avgTatHours !== null ? formatDurationHm(avgTatHours) : '—'}
              </dd>
            </div>
            <div>
              <dt>Completed tickets evaluated</dt>
              <dd className="tabular-nums">{tatPerf.resolvedTotal}</dd>
            </div>
          </dl>
        </div>
      )}

      <div className="oo-panel-foot">
        <span className="oo-foot-note">Excludes missing timestamps</span>
        <Link to="/oem/tat" className="oo-text-link">
          <span>View TAT monitoring</span>
          <ArrowRight size={14} className="oo-cta-arrow" aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
