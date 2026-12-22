import { useState } from 'react'
import {
  AlertCircle,
  Award,
  ChevronDown,
  Clock,
  Eye,
  FileText,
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
  not_submitted: Clock,
  sample_submitted: Clock,
  under_review: Clock,
  demo_verified: ShieldCheck,
  needs_correction: AlertCircle,
}

export default function KycChecklist({
  items = [],
  copy,
  focusedKey = '',
  onOpenSubmit,
  onOpenView,
}) {
  const [expandedKey, setExpandedKey] = useState('')

  return (
    <section className="pkyc-docs-section" aria-label={copy.checklistTitle}>
      <div className="pkyc-docs-grid">
        {items.map((item) => {
          const DocIcon = DOC_ICONS[item.key] || IdCard
          const StatusIcon = STATUS_ICONS[item.status] || Clock
          const isExpanded = expandedKey === item.key
          const isCorrection = item.status === 'needs_correction'
          const isVerified = item.status === 'demo_verified'
          const isFocused = focusedKey === item.key

          return (
            <article
              key={item.key}
              className={
                'pkyc-doc-card' +
                (isVerified ? ' is-verified' : '') +
                (isCorrection ? ' is-error' : '') +
                (isFocused ? ' is-focused' : '')
              }
            >
              {/* Top: Icon + Status Badge */}
              <div className="pkyc-dc-top">
                <span className="pkyc-doc-icon" aria-hidden="true">
                  <DocIcon size={20} strokeWidth={1.9} />
                </span>
                <span className={`pkyc-status-pill is-${item.status}`}>
                  <StatusIcon size={13} aria-hidden="true" />
                  <span>{item.statusLabel}</span>
                </span>
              </div>

              {/* Middle: Title, Short Description & Compact Preview */}
              <div className="pkyc-dc-body">
                <h3>{item.name}</h3>
                <p className="pkyc-dc-desc">{item.desc}</p>

                {isCorrection && item.issueNote && (
                  <div className="pkyc-issue-note" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{item.issueNote}</span>
                  </div>
                )}

                {item.fileName ? (
                  <div className="pkyc-file-chip">
                    <span className="pkyc-pdf-icon" aria-hidden="true">
                      <FileText size={16} strokeWidth={2} />
                    </span>
                    <div className="pkyc-file-copy">
                      <strong title={item.fileName}>{item.fileName}</strong>
                      {item.updatedAtText && (
                        <small className="tabular-nums">{item.updatedAtText}</small>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="pkyc-file-chip is-empty">
                    <span className="pkyc-pdf-icon is-muted" aria-hidden="true">
                      <FileText size={16} strokeWidth={1.8} />
                    </span>
                    <div className="pkyc-file-copy">
                      <strong>{item.sampleFileName}</strong>
                      <small>{copy.statuses.not_submitted}</small>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom: Action Buttons + Expandable Instructions */}
              <div className="pkyc-dc-foot">
                <div className="pkyc-dc-actions">
                  {!item.isSubmitted ? (
                    <button
                      type="button"
                      className={isCorrection ? 'pkyc-btn-danger-soft' : 'pkyc-btn-primary'}
                      onClick={() => onOpenSubmit(item.key)}
                    >
                      {isCorrection ? (
                        <RefreshCw size={15} aria-hidden="true" />
                      ) : (
                        <Plus size={15} aria-hidden="true" />
                      )}
                      <span>{isCorrection ? copy.resubmitBtn : copy.submitDocBtn}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="pkyc-btn-outline"
                        onClick={() => onOpenView(item.key)}
                      >
                        <Eye size={15} aria-hidden="true" />
                        <span>{copy.previewBtn}</span>
                      </button>
                      <button
                        type="button"
                        className="pkyc-btn-ghost"
                        onClick={() => onOpenSubmit(item.key)}
                      >
                        <RefreshCw size={14} aria-hidden="true" />
                        <span>{copy.replaceBtn}</span>
                      </button>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  className="pkyc-expand-btn"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedKey(isExpanded ? '' : item.key)}
                >
                  <span>{isExpanded ? copy.hideDetails : copy.showDetails}</span>
                  <ChevronDown
                    size={14}
                    className={'pkyc-chev' + (isExpanded ? ' is-rot' : '')}
                    aria-hidden="true"
                  />
                </button>

                {isExpanded && (
                  <div className="pkyc-expand-body">
                    <p>{item.instructions}</p>
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
