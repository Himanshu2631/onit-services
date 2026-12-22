import { ArrowRight } from 'lucide-react'

export default function TicketHealthPanel({
  summary,
  activeStateFilter,
  onSelectSegment,
  onReviewOverdue,
}) {
  const hasActive = summary.activeValidTotal > 0

  return (
    <section className="otat-panel" aria-labelledby="otat-health-heading">
      <div className="otat-panel-head">
        <div>
          <h2 id="otat-health-heading">Active ticket health</h2>
          <p className="otat-panel-sub tabular-nums">
            {summary.activeValidTotal} active{' '}
            {summary.activeValidTotal === 1 ? 'ticket' : 'tickets'} with valid TAT classification
          </p>
        </div>
        {summary.overdue > 0 && (
          <button
            type="button"
            className="otat-link-btn"
            onClick={onReviewOverdue}
          >
            <span>Review overdue tickets</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {!hasActive ? (
        <div className="otat-inline-empty">
          No active tickets currently require turnaround monitoring.
        </div>
      ) : (
        <>
          <div
            className="otat-health-bar"
            role="img"
            aria-label={`Active ticket health: ${summary.onTrack} on track, ${summary.atRisk} at risk, ${summary.overdue} overdue`}
          >
            {summary.healthSegments.map((seg) =>
              seg.value > 0 ? (
                <button
                  key={seg.key}
                  type="button"
                  className="otat-health-seg"
                  style={{ width: `${seg.pct}%`, background: seg.color }}
                  title={`${seg.label}: ${seg.value} (${seg.pct}%)`}
                  aria-label={`Filter by ${seg.label}: ${seg.value} tickets`}
                  onClick={() => onSelectSegment(seg.key)}
                />
              ) : null,
            )}
          </div>

          <ul className="otat-health-legend" aria-label="Active ticket health legend">
            {summary.healthSegments.map((seg) => {
              const selected = activeStateFilter === seg.key
              return (
                <li key={seg.key}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    className={'otat-legend-chip' + (selected ? ' is-selected' : '')}
                    onClick={() => onSelectSegment(seg.key)}
                  >
                    <i style={{ background: seg.color }} aria-hidden="true" />
                    <span className="otat-leg-label">{seg.label}:</span>
                    <strong className="tabular-nums">
                      {seg.value} {seg.value === 1 ? 'ticket' : 'tickets'}
                    </strong>
                    <small className="tabular-nums">({seg.pct}%)</small>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {summary.healthInsight && <p className="otat-insight">{summary.healthInsight}</p>}

      {summary.unknownActive > 0 && (
        <p className="otat-excluded-note tabular-nums">
          Note: {summary.unknownActive} active{' '}
          {summary.unknownActive === 1 ? 'ticket has' : 'tickets have'} missing or invalid
          timestamps and {summary.unknownActive === 1 ? 'is' : 'are'} excluded from health counts.
        </p>
      )}
    </section>
  )
}
