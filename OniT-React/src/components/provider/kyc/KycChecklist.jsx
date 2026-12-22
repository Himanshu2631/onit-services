import { useState } from 'react'
import {
  AlertCircle,
  Award,
  Check,
  ChevronDown,
  Clock,
  FileCheck,
  IdCard,
  MapPinHouse,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'

const DOC_ICONS = {
  identity: IdCard,
  address: MapPinHouse,
  skills: Award,
}

const STATUS_ICONS = {
  not_submitted: Plus,
  sample_submitted: FileCheck,
  under_review: Clock,
  demo_verified: ShieldCheck,
  needs_correction: AlertCircle,
}

export default function KycChecklist({
  items = [],
  copy,
  onOpenSubmit,
  onOpenView,
}) {
  const [expandedKey, setExpandedKey] = useState('')

  return (
    <section className="pkyc-card" aria-labelledby="pkyc-list-heading">
      <div className="pkyc-sec-head">
        <h2 id="pkyc-list-heading">{copy.checklistTitle}</h2>
        <p>{copy.checklistSubtitle}</p>
      </div>

      <ol className="pkyc-steps">
        {items.map((item, idx) => {
          const DocIcon = DOC_ICONS[item.key] || IdCard
          const StatusIcon = STATUS_ICONS[item.status] || Plus
          const isExpanded = expandedKey === item.key
          const isLast = idx === items.length - 1

          return (
            <li
              key={item.key}
              className={
                'pkyc-step' +
                (item.isNext ? ' is-next' : '') +
                (item.isSubmitted ? ' is-done' : '') +
                (item.status === 'needs_correction' ? ' is-error' : '')
              }
            >
              <div className="pkyc-step-rail" aria-hidden="true">
                <span className={'pkyc-step-num' + (item.isSubmitted ? ' is-done' : item.isNext ? ' is-next' : '')}>
                  {item.isSubmitted ? <Check size={16} strokeWidth={2.5} /> : item.stepNumber}
                </span>
                {!isLast && <span className={'pkyc-rail-line' + (item.isSubmitted ? ' is-done' : '')} />}
              </div>

              <article className="pkyc-step-card">
                <div className="pkyc-step-top">
                  <span className="pkyc-doc-icon" aria-hidden="true">
                    <DocIcon size={22} strokeWidth={1.9} />
                  </span>

                  <div className="pkyc-step-copy">
                    <div className="pkyc-step-title-row">
                      <div>
                        <span className="pkyc-step-kicker tabular-nums">
                          {copy.stepWord(item.stepNumber)}
                        </span>
                        <h3>{item.name}</h3>
                      </div>

                      <span className={`pkyc-status-pill is-${item.status}`}>
                        <StatusIcon size={13} aria-hidden="true" />
                        <span>{item.statusLabel}</span>
                      </span>
                    </div>

                    <p className="pkyc-step-desc">{item.desc}</p>

                    {item.status === 'needs_correction' && item.issueNote && (
                      <div className="pkyc-issue-note" role="alert">
                        <AlertCircle size={15} aria-hidden="true" />
                        <span>{item.issueNote}</span>
                      </div>
                    )}

                    {item.fileName && (
                      <small className="pkyc-file-meta">
                        {item.fileName}
                        {item.updatedAtText ? ` · ${item.updatedAtText}` : ''}
                      </small>
                    )}
                  </div>
                </div>

                <div className="pkyc-step-actions">
                  {!item.isSubmitted ? (
                    <button
                      type="button"
                      className="pkyc-btn-primary"
                      onClick={() => onOpenSubmit(item.key)}
                    >
                      <Plus size={16} aria-hidden="true" />
                      <span>{item.addAction}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="pkyc-btn-outline"
                        onClick={() => onOpenView(item.key)}
                      >
                        <FileCheck size={16} aria-hidden="true" />
                        <span>{copy.viewSampleDoc}</span>
                      </button>
                      <button
                        type="button"
                        className="pkyc-btn-ghost"
                        onClick={() => onOpenSubmit(item.key)}
                      >
                        <RefreshCw size={15} aria-hidden="true" />
                        <span>{copy.replaceSample}</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    className="pkyc-expand-btn"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedKey(isExpanded ? '' : item.key)}
                  >
                    <span>{isExpanded ? copy.hideDetails : copy.showDetails}</span>
                    <ChevronDown size={15} className={isExpanded ? 'is-rot' : ''} aria-hidden="true" />
                  </button>
                </div>

                {isExpanded && (
                  <div className="pkyc-expand-body">
                    <p>{item.instructions}</p>
                  </div>
                )}
              </article>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
