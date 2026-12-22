import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import FractionalStars from './FractionalStars'

export default function ReviewCard({ review, onOpenJob }) {
  const [expanded, setExpanded] = useState(false)
  const isLong = String(review.comment || '').length > 180

  return (
    <article className="prv-card">
      <div className="prv-card-top">
        <div className="prv-card-svc">
          <span className="prv-thumb-box" aria-hidden="true">
            <ServiceThumbnail
              serviceId={review.serviceId}
              size={44}
              className="prv-thumb-img"
              fallbackClassName="prv-thumb-fallback"
            />
          </span>
          <div className="min-w-0">
            <h3>{review.serviceName}</h3>
            <small className="tabular-nums">
              {review.jobRef ? `#${review.jobRef}` : ''}
              {review.jobRef && review.dateText ? ' · ' : ''}
              {review.dateText || ''}
            </small>
          </div>
        </div>

        <div className="prv-card-rating">
          <FractionalStars value={review.starValue} size={15} />
          <strong className="tabular-nums">{review.starText}</strong>
        </div>
      </div>

      <div className="prv-card-body">
        <p className={'prv-quote' + (isLong && !expanded ? ' is-clamped' : '')}>
          &ldquo;{review.comment}&rdquo;
        </p>
        {isLong && (
          <button
            type="button"
            className="prv-read-more"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>

      <div className="prv-card-foot">
        <div className="prv-tags">
          {review.tags.map((tag) => (
            <span key={tag.key} className="prv-tag">
              {tag.label}
            </span>
          ))}
        </div>

        {review.job && onOpenJob && (
          <button
            type="button"
            className="prv-job-link"
            onClick={() => onOpenJob(review.job.id)}
          >
            <span>View job details</span>
            <ArrowRight size={13} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  )
}
