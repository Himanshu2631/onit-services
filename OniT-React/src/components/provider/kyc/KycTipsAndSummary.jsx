import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileCheck,
  Headset,
  Lightbulb,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import SampleDocumentIllustration from './SampleDocumentIllustration'

export function KycSummaryCard({ summary, copy, correctionItem, onOpenDoc }) {
  return (
    <section className="pkyc-card pkyc-summary-card" aria-labelledby="pkyc-sum-heading">
      <h2 id="pkyc-sum-heading" className="pkyc-side-title">{copy.summaryTitle}</h2>
      <dl className="pkyc-sum-list">
        <div>
          <dt><FileCheck size={16} className="is-blue" aria-hidden="true" />{copy.summarySubmitted}</dt>
          <dd className="tabular-nums">{summary.submittedCount}/{summary.total}</dd>
        </div>
        <div>
          <dt><ShieldCheck size={16} className="is-green" aria-hidden="true" />{copy.summaryVerified}</dt>
          <dd className="tabular-nums">{summary.verifiedCount}/{summary.total}</dd>
        </div>
        <div>
          <dt><Clock size={16} className="is-amber" aria-hidden="true" />{copy.summaryAwaiting}</dt>
          <dd className="tabular-nums">{summary.awaitingCount}</dd>
        </div>
        <div>
          <dt><AlertCircle size={16} className={summary.needsCorrectionCount > 0 ? 'is-red' : 'is-muted'} aria-hidden="true" />{copy.summaryCorrection}</dt>
          <dd className={'tabular-nums' + (summary.needsCorrectionCount > 0 ? ' is-red' : '')}>
            {summary.needsCorrectionCount}
          </dd>
        </div>
      </dl>

      {correctionItem && (
        <button
          type="button"
          className="pkyc-fix-btn"
          onClick={() => onOpenDoc(correctionItem.key)}
        >
          <span>{correctionItem.name}</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      )}
    </section>
  )
}

export function KycTipsCard({ copy }) {
  return (
    <section className="pkyc-card pkyc-tips-card" aria-labelledby="pkyc-tips-heading">
      <div className="pkyc-tips-head">
        <span className="pkyc-tip-icon" aria-hidden="true">
          <Lightbulb size={18} />
        </span>
        <h2 id="pkyc-tips-heading" className="pkyc-side-title">{copy.tipsTitle}</h2>
      </div>

      <div className="pkyc-compare-grid">
        <figure className="pkyc-compare-item is-good">
          <SampleDocumentIllustration docKey="identity" compact variant="clear" />
          <figcaption>
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{copy.clearLabel}</span>
          </figcaption>
        </figure>
        <figure className="pkyc-compare-item is-bad">
          <SampleDocumentIllustration docKey="identity" compact variant="unclear" />
          <figcaption>
            <XCircle size={15} aria-hidden="true" />
            <span>{copy.unclearLabel}</span>
          </figcaption>
        </figure>
      </div>

      <ul className="pkyc-tips-list">
        {copy.tips.map((tip, idx) => (
          <li key={idx}>{tip}</li>
        ))}
      </ul>

      <small className="pkyc-tips-note">{copy.tipsDemoNote}</small>
    </section>
  )
}

export function KycHelpAndFaq({ copy }) {
  const [openKey, setOpenKey] = useState('')

  return (
    <div className="pkyc-help-stack">
      <section className="pkyc-help-card" aria-labelledby="pkyc-help-heading">
        <span className="pkyc-help-icon" aria-hidden="true">
          <Headset size={20} />
        </span>
        <h2 id="pkyc-help-heading">{copy.helpTitle}</h2>
        <p>{copy.helpDesc}</p>
        <Link to="/provider/support" className="pkyc-btn-outline pkyc-help-btn">
          <span>{copy.helpBtn}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </section>

      <section className="pkyc-card pkyc-faq-card" aria-labelledby="pkyc-faq-heading">
        <h2 id="pkyc-faq-heading" className="pkyc-side-title">{copy.faqTitle}</h2>
        <ul className="pkyc-faq-list">
          {copy.faqs.map((faq) => {
            const isOpen = openKey === faq.key
            return (
              <li key={faq.key} className={isOpen ? 'is-open' : ''}>
                <button
                  type="button"
                  className="pkyc-faq-q"
                  aria-expanded={isOpen}
                  onClick={() => setOpenKey(isOpen ? '' : faq.key)}
                >
                  <span>{faq.q}</span>
                  <ChevronDown size={16} className={isOpen ? 'is-rot' : ''} aria-hidden="true" />
                </button>
                {isOpen && <p className="pkyc-faq-a">{faq.a}</p>}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
