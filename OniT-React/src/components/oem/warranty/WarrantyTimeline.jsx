import { buildWarrantyTimeline } from '../../../utils/oemWarranty'

export default function WarrantyTimeline({
  purchaseDate,
  requestDateMs,
  expiresAt,
}) {
  const timeline = buildWarrantyTimeline(purchaseDate, requestDateMs, expiresAt)
  if (!timeline) return null

  return (
    <div className={'owm-timeline' + (timeline.isWithin ? ' is-in' : ' is-out')}>
      <div className="owm-tl-line" aria-hidden="true">
        <span className="owm-tl-track" />
      </div>
      <ol className="owm-tl-list">
        {timeline.events.map((ev) => (
          <li key={ev.key} className={`owm-tl-item is-${ev.tone}`}>
            <span className="owm-tl-dot" aria-hidden="true" />
            <div>
              <strong>{ev.label}</strong>
              <small className="tabular-nums">{ev.dateText}</small>
            </div>
          </li>
        ))}
      </ol>
      <p className="owm-tl-note">
        Timeline reflects warranty eligibility at the time of the service request.
      </p>
    </div>
  )
}
