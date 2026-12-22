import { ArrowRight, Check } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { StatusBadge } from '../../common/DashboardUI'

export default function AllocationTicketCard({ item, selected, onSelect }) {
  const { job, productSku, categoryName, priority, tat, tatText, eligibleCount } = item
  const tatTone =
    tat.state === 'overdue'
      ? 'is-overdue'
      : tat.state === 'at_risk'
        ? 'is-amber'
        : 'is-muted'

  return (
    <button
      type="button"
      aria-pressed={selected}
      className={'oal-ticket-card' + (selected ? ' is-selected' : '')}
      onClick={() => onSelect(item.id)}
    >
      <div className="oal-tc-left">
        <span className="oal-thumb" aria-hidden="true">
          <ServiceThumbnail
            serviceId={job.serviceId}
            size={32}
            className="oal-thumb-img"
            fallbackClassName="oal-thumb-fallback"
          />
        </span>
      </div>

      <div className="oal-tc-body">
        <div className="oal-tc-top">
          <strong className="oal-tc-title">
            {categoryName} {job.serviceType || 'Repair'}
          </strong>
          <span className={`oal-prio is-${priority.toLowerCase()}`}>{priority}</span>
        </div>

        <p className="oal-tc-ref tabular-nums">
          #{job.ref}
          {productSku ? ` · ${productSku}` : ''}
        </p>

        <p className="oal-tc-loc">
          {job.siteLabel} · PIN <span className="tabular-nums">{job.pincode}</span>
        </p>

        <div className="oal-tc-foot">
          <div className="oal-tc-meta">
            <StatusBadge status={job.status} />
            <span className={'oal-tc-elig' + (eligibleCount === 0 ? ' is-none' : '')}>
              {eligibleCount > 0
                ? `${eligibleCount} eligible ${eligibleCount === 1 ? 'technician' : 'technicians'}`
                : 'No eligible technician'}
            </span>
            {tatText && <span className={`oal-tc-tat tabular-nums ${tatTone}`}>{tatText}</span>}
          </div>

          <span className="oal-tc-cta">
            {selected ? (
              <>
                <Check size={13} aria-hidden="true" />
                <span>Selected</span>
              </>
            ) : (
              <>
                <span>View technicians</span>
                <ArrowRight size={13} aria-hidden="true" />
              </>
            )}
          </span>
        </div>
      </div>
    </button>
  )
}
