import { Check } from 'lucide-react'
import {
  COMPLAINT_TIMELINE_STEPS,
  formatShortDate,
  getComplaintProgressIndex,
} from '../../../utils/corporateComplaints'

export default function ComplaintProgressTimeline({ complaint }) {
  const reachedIdx = getComplaintProgressIndex(complaint?.status)
  const isResolved = complaint?.status === 'resolved'

  return (
    <ol className="cc-timeline" aria-label="Resolution progress">
      {COMPLAINT_TIMELINE_STEPS.map((step, idx) => {
        const done = idx < reachedIdx || (isResolved && idx === reachedIdx)
        const current = idx === reachedIdx && !isResolved

        let timestamp = ''
        if (idx === 0 && typeof complaint?.createdAt === 'number') {
          timestamp = formatShortDate(complaint.createdAt)
        } else if (
          idx === 2 &&
          isResolved &&
          typeof complaint?.updatedAt === 'number'
        ) {
          timestamp = formatShortDate(complaint.updatedAt)
        }

        return (
          <li
            key={step.key}
            className={'cc-tl-step' + (done ? ' is-done' : current ? ' is-current' : '')}
            aria-current={current ? 'step' : undefined}
          >
            <span className="cc-tl-dot" aria-hidden="true">
              {done ? <Check size={12} strokeWidth={3} /> : current ? <span className="cc-tl-core" /> : null}
            </span>
            <div className="cc-tl-body">
              <strong>{step.label}</strong>
              {timestamp && <small className="tabular-nums">{timestamp}</small>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
