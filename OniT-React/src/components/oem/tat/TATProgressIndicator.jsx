export default function TATProgressIndicator({
  state,
  barPct = 0,
  consumptionPct = null,
  targetHours = null,
}) {
  if (state === 'unknown' || consumptionPct === null) {
    return <span className="otat-dash">—</span>
  }

  const tone =
    state === 'overdue'
      ? 'is-overdue'
      : state === 'at_risk' || state === 'resolved_late'
        ? 'is-at-risk'
        : state === 'resolved_within_target'
          ? 'is-completed'
          : 'is-on-track'

  return (
    <div className="otat-prog-wrap">
      <div
        className="otat-prog-track"
        role="progressbar"
        aria-valuenow={Math.round(barPct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Turnaround allowance consumed: ${consumptionPct}% of ${targetHours || '—'} hour target`}
      >
        <span className={`otat-prog-fill ${tone}`} style={{ width: `${barPct}%` }} />
      </div>
      <span className={'otat-prog-meta tabular-nums ' + tone}>
        {consumptionPct}% allowance
      </span>
    </div>
  )
}
