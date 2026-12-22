import { Check } from 'lucide-react'
import {
  REQUEST_FLOW_STEPS,
  formatShortDate,
  getRequestProgressIndex,
} from '../../../utils/corporateRequests'

export default function RequestProgressTimeline({ job }) {
  if (!job) return null

  if (job.status === 'cancelled') {
    return (
      <div className="crq-cancelled-box">
        <strong>Request cancelled</strong>
        {job.cancelReason && <p>{job.cancelReason}</p>}
      </div>
    )
  }

  const reachedIdx = getRequestProgressIndex(job.status)
  const isCompleted = job.status === 'completed'

  return (
    <ol className="crq-timeline" aria-label="Job progress timeline">
      {REQUEST_FLOW_STEPS.map((step, idx) => {
        const done = idx < reachedIdx || (isCompleted && idx === reachedIdx)
        const current = idx === reachedIdx && !isCompleted
        const ts = step.tsKey && typeof job[step.tsKey] === 'number' ? formatShortDate(job[step.tsKey]) : ''
        const label = idx === 0 && job.status === 'under_review' ? 'Under review' : step.label

        return (
          <li
            key={step.key}
            className={'crq-tl-step' + (done ? ' is-done' : current ? ' is-current' : '')}
            aria-current={current ? 'step' : undefined}
          >
            <span className="crq-tl-dot" aria-hidden="true">
              {done ? (
                <Check size={12} strokeWidth={3} />
              ) : current ? (
                <span className="crq-tl-core" />
              ) : null}
            </span>
            <div className="crq-tl-body">
              <strong>{label}</strong>
              {ts && <small className="tabular-nums">{ts}</small>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
