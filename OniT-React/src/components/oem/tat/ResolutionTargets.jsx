import { forwardRef } from 'react'
import { DEFAULT_TAT_TARGETS, PRIORITY_META, PRIORITY_ORDER } from '../../../utils/oemTat'

const ResolutionTargets = forwardRef(function ResolutionTargets(
  { highlighted = false },
  ref,
) {
  return (
    <section
      ref={ref}
      tabIndex={-1}
      className={'otat-panel otat-targets-panel' + (highlighted ? ' is-highlighted' : '')}
      aria-labelledby="otat-targets-heading"
    >
      <div className="otat-panel-head">
        <div>
          <h2 id="otat-targets-heading">Resolution targets</h2>
          <p className="otat-panel-sub">Priority-based turnaround allowances</p>
        </div>
        <span className="otat-demo-pill">Demo targets</span>
      </div>

      <ul className="otat-targets-list">
        {PRIORITY_ORDER.map((prio) => {
          const meta = PRIORITY_META[prio]
          const hrs = DEFAULT_TAT_TARGETS[prio]
          return (
            <li key={prio} className="otat-target-row">
              <span className="otat-target-name">
                <i style={{ background: meta.color }} aria-hidden="true" />
                <span>{meta.label}</span>
              </span>
              <strong className="tabular-nums">{hrs} hours</strong>
            </li>
          )
        })}
      </ul>

      <p className="otat-targets-note">
        Completed tickets retain their final turnaround time and are not affected by at-risk
        threshold changes.
      </p>
    </section>
  )
})

export default ResolutionTargets
