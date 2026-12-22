import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ShieldCheck,
  Star,
} from 'lucide-react'
import InlineReviewStars from './InlineReviewStars'

const ITEM_ICONS = {
  complaint: AlertCircle,
  followup: ShieldCheck,
  review: Star,
}

export default function AttentionPanel({
  items = [],
  onFollowUp,
  onSelectReviewRating,
}) {
  const [expandedId, setExpandedId] = useState('')

  if (!Array.isArray(items) || items.length === 0) return null

  return (
    <section aria-labelledby="co-attention-heading">
      <div className="co-sec-head">
        <h2 id="co-attention-heading">
          <span>Needs your attention</span>
          <span className="co-count-pill tabular-nums">{items.length}</span>
        </h2>
      </div>

      <div className="customer-attention-panel">
        {items.map((item) => {
          const Icon = ITEM_ICONS[item.kind] || AlertCircle
          const isReview = item.kind === 'review'
          const isExpanded = expandedId === item.id

          if (isReview) {
            return (
              <div key={item.id} className="co-attn-item is-review">
                <div className="co-attn-row-static">
                  <span className="co-attn-icon is-gold" aria-hidden="true">
                    <Icon size={17} strokeWidth={2} />
                  </span>
                  <div className="co-attn-body">
                    <div className="co-attn-headline">
                      <strong>{item.title}</strong>
                      <span className="co-attn-meta">{item.meta}</span>
                    </div>
                    <InlineReviewStars
                      serviceLabel={item.title}
                      onSelectRating={(stars) => onSelectReviewRating?.(item.job, stars)}
                    />
                  </div>
                </div>
              </div>
            )
          }

          return (
            <div
              key={item.id}
              className={'co-attn-item' + (isExpanded ? ' is-expanded' : '')}
            >
              <button
                type="button"
                className="co-attn-trigger"
                aria-expanded={isExpanded}
                aria-controls={`${item.id}-panel`}
                onClick={() => setExpandedId((prev) => (prev === item.id ? '' : item.id))}
              >
                <span
                  className={'co-attn-icon' + (item.tone === 'amber' ? ' is-amber' : '')}
                  aria-hidden="true"
                >
                  <Icon size={17} strokeWidth={2} />
                </span>
                <span className="co-attn-body">
                  <strong className="co-attn-title">{item.title}</strong>
                  <span className={'co-attn-meta' + (item.tone === 'amber' ? ' is-amber-text' : '')}>
                    {item.meta}
                  </span>
                </span>
                <ChevronDown
                  size={16}
                  className="co-attn-chevron"
                  aria-hidden="true"
                />
              </button>

              <div
                id={`${item.id}-panel`}
                className={'co-attn-collapse' + (isExpanded ? ' is-open' : '')}
                aria-hidden={!isExpanded}
              >
                <div className="co-attn-collapse-inner">
                  <p className="co-attn-desc">{item.description}</p>
                  {item.refLabel && (
                    <span className="co-attn-ref tabular-nums">
                      Service ref: {item.refLabel} · Status: {item.status}
                    </span>
                  )}
                  {item.kind === 'followup' && onFollowUp && item.job ? (
                    <button
                      type="button"
                      className="co-attn-action"
                      tabIndex={isExpanded ? 0 : -1}
                      onClick={() => onFollowUp(item.job)}
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRight size={13} className="co-cta-arrow" aria-hidden="true" />
                    </button>
                  ) : (
                    <Link
                      to={item.to}
                      className="co-attn-action"
                      tabIndex={isExpanded ? 0 : -1}
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRight size={13} className="co-cta-arrow" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
