import { AlertTriangle, ArrowRight } from 'lucide-react'

export default function PriorityAttentionBanner({
  count = 0,
  isActive = false,
  onViewRequests,
  onClearFilter,
}) {
  if (!count && !isActive) return null

  return (
    <div className={'crq-urgent-banner' + (isActive ? ' is-active' : '')} role="status">
      <div className="crq-urgent-left">
        <AlertTriangle size={18} className="crq-urgent-icon" aria-hidden="true" />
        <span>
          {isActive
            ? `Showing ${count} urgent ${count === 1 ? 'request' : 'requests'} awaiting assignment.`
            : `${count} urgent ${count === 1 ? 'request is' : 'requests are'} awaiting assignment.`}
        </span>
      </div>

      {isActive ? (
        <button type="button" className="crq-urgent-btn" onClick={onClearFilter}>
          <span>Show all requests</span>
        </button>
      ) : (
        <button type="button" className="crq-urgent-btn" onClick={onViewRequests}>
          <span>View requests</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
