import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

const DARK_SEG_COLORS = {
  on_track: '#36B59C',
  at_risk: '#E6A23C',
  overdue: '#DC6262',
}

const SEG_FILTER_MAP = {
  on_track: '/oem/tat?filter=on_track',
  at_risk: '/oem/tat?filter=at_risk',
  overdue: '/oem/tat?filter=overdue',
}

const SEG_LABELS = {
  on_track: 'On track',
  at_risk: 'Approaching deadline',
  overdue: 'Overdue',
}

export default function ServiceOperationsPanel({ tatSummary }) {
  const validTotal = tatSummary.activeValidTotal || 0
  const hasActive = validTotal > 0

  let headline = 'No active service tickets require attention.'
  if (hasActive) {
    if (tatSummary.overdue > 0) {
      headline = `${tatSummary.overdue} of ${validTotal} active ${validTotal === 1 ? 'ticket is' : 'tickets are'} overdue.`
    } else if (tatSummary.atRisk > 0) {
      headline = `${tatSummary.atRisk} of ${validTotal} active ${validTotal === 1 ? 'ticket is' : 'tickets are'} approaching deadline.`
    } else {
      headline = `All ${validTotal} active ${validTotal === 1 ? 'ticket is' : 'tickets are'} currently on track.`
    }
  }

  return (
    <section className="oo-ops-panel" aria-labelledby="oo-ops-heading">
      {/* Subtle geometric arc watermark */}
      <svg className="oo-ops-arcs" viewBox="0 0 320 220" fill="none" aria-hidden="true">
        <circle cx="290" cy="40" r="110" stroke="rgba(101, 224, 204, 0.08)" strokeWidth="1.5" />
        <circle cx="290" cy="40" r="165" stroke="rgba(101, 224, 204, 0.05)" strokeWidth="1" />
      </svg>

      <div className="oo-ops-content">
        <div className="oo-ops-head">
          <span className="oo-ops-eyebrow">Active ticket health</span>
          <h2 id="oo-ops-heading">Service operations</h2>
          <p className="oo-ops-headline">{headline}</p>
        </div>

        {hasActive ? (
          <div className="oo-health-wrap">
            <div
              className="oo-health-bar"
              role="img"
              aria-label={`Active ticket health: ${tatSummary.onTrack} on track, ${tatSummary.atRisk} approaching deadline, ${tatSummary.overdue} overdue`}
            >
              {tatSummary.healthSegments.map((seg) =>
                seg.value > 0 ? (
                  <Link
                    key={seg.key}
                    to={SEG_FILTER_MAP[seg.key] || '/oem/tat'}
                    className="oo-health-seg"
                    style={{
                      width: `${Math.max(4, seg.pct)}%`,
                      background: DARK_SEG_COLORS[seg.key] || seg.color,
                    }}
                    title={`${SEG_LABELS[seg.key] || seg.label}: ${seg.value} (${seg.pct}%)`}
                    aria-label={`View ${SEG_LABELS[seg.key] || seg.label}: ${seg.value} tickets`}
                  />
                ) : null,
              )}
            </div>

            <ul className="oo-health-legend">
              {tatSummary.healthSegments.map((seg) => (
                <li key={seg.key}>
                  <Link to={SEG_FILTER_MAP[seg.key] || '/oem/tat'} className="oo-health-leg-item">
                    <i style={{ background: DARK_SEG_COLORS[seg.key] || seg.color }} aria-hidden="true" />
                    <span>{SEG_LABELS[seg.key] || seg.label}</span>
                    <strong className="tabular-nums">{seg.value}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="oo-ops-empty">
            New active requests will appear here with real-time turnaround health.
          </p>
        )}

        {tatSummary.unknownActive > 0 && (
          <p className="oo-ops-note tabular-nums">
            {tatSummary.unknownActive} active{' '}
            {tatSummary.unknownActive === 1 ? 'ticket is' : 'tickets are'} unclassified due to
            missing turnaround timestamps.
          </p>
        )}

        <div className="oo-ops-actions">
          <Link to="/oem/tat" className="oo-ops-btn-white">
            <span>Monitor turnaround</span>
            <ArrowRight size={15} className="oo-cta-arrow" aria-hidden="true" />
          </Link>
          <Link to="/oem/tickets?status=active" className="oo-ops-link">
            <span>View active tickets</span>
            <ArrowRight size={14} className="oo-cta-arrow" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
