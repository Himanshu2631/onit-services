import {
  CheckCircle2,
  CircleCheck,
  CircleX,
  ClipboardList,
  Wrench,
} from 'lucide-react'
import { getJobStatusMeta } from '../../../utils/providerJobs'

const STATUS_ICONS = {
  assigned: ClipboardList,
  accepted: CheckCircle2,
  in_progress: Wrench,
  completed: CircleCheck,
  cancelled: CircleX,
}

export default function JobStatusPill({ status, dark = false }) {
  const meta = getJobStatusMeta(status)
  const Icon = STATUS_ICONS[meta.key] || ClipboardList

  return (
    <span className={`pjb-status is-${meta.tone}${dark ? ' is-dark' : ''}`}>
      <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  )
}
