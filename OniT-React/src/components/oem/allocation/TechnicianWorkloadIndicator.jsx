import { getWorkloadTone } from '../../../utils/oemAllocation'

export default function TechnicianWorkloadIndicator({
  openJobs = 0,
  maxJobs = 4,
  compact = false,
}) {
  const { pct, tone } = getWorkloadTone(openJobs, maxJobs)
  const remaining = Number.isFinite(maxJobs) && maxJobs > 0 ? Math.max(0, maxJobs - openJobs) : null

  return (
    <div className={'oal-wl-wrap' + (compact ? ' is-compact' : '')}>
      {!compact && (
        <div className="oal-wl-head">
          <span>Current workload</span>
          <strong className="tabular-nums">
            {openJobs} of {maxJobs} active {maxJobs === 1 ? 'job' : 'jobs'}
          </strong>
        </div>
      )}

      {maxJobs > 0 && maxJobs <= 6 ? (
        <div
          className="oal-wl-segments"
          role="img"
          aria-label={`Workload: ${openJobs} of ${maxJobs} active jobs (${pct}%)`}
        >
          {Array.from({ length: maxJobs }, (_, idx) => (
            <span
              key={idx}
              className={'oal-wl-seg' + (idx < openJobs ? ` is-filled is-${tone}` : '')}
            />
          ))}
        </div>
      ) : (
        <div
          className="oal-wl-track"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span className={`oal-wl-fill is-${tone}`} style={{ width: `${pct}%` }} />
        </div>
      )}

      {!compact && remaining !== null && (
        <small className="oal-wl-sub tabular-nums">
          {remaining} remaining job {remaining === 1 ? 'slot' : 'slots'} · {pct}% capacity used
        </small>
      )}
    </div>
  )
}
