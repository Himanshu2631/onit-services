import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Headset,
  HelpCircle,
  Lightbulb,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import SampleDocumentIllustration from './SampleDocumentIllustration'

const FAQ_ICONS = {
  shield: ShieldCheck,
  clock: Clock,
  refresh: RefreshCw,
  alert: AlertCircle,
}

export function KycGuidelinesSection({ copy, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  const examples = copy.guidelineExamples || []

  return (
    <section className="pkyc-guidelines-card" aria-labelledby="pkyc-guide-heading">
      <button
        type="button"
        className="pkyc-guide-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="pkyc-guide-title-wrap">
          <span className="pkyc-tip-icon" aria-hidden="true">
            <Lightbulb size={18} />
          </span>
          <span className="pkyc-guide-copy">
            <strong id="pkyc-guide-heading">{copy.tipsTitle}</strong>
            <small>{copy.tipsSubtitle}</small>
          </span>
        </span>
        <ChevronDown
          size={18}
          className={'pkyc-chev' + (open ? ' is-rot' : '')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="pkyc-guide-body">
          <div className="pkyc-guide-grid">
            {examples.map((ex) => (
              <figure
                key={ex.key}
                className={'pkyc-guide-ex ' + (ex.good ? 'is-good' : 'is-bad')}
              >
                <div className="pkyc-guide-frame">
                  <SampleDocumentIllustration docKey="identity" compact variant={ex.variant} />
                </div>
                <figcaption>
                  {ex.good ? (
                    <CheckCircle2 size={15} aria-hidden="true" />
                  ) : (
                    <XCircle size={15} aria-hidden="true" />
                  )}
                  <span>{ex.label}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <small className="pkyc-tips-note">{copy.tipsDemoNote}</small>
        </div>
      )}
    </section>
  )
}

export function KycHelpAndFaq({ copy }) {
  const [openKey, setOpenKey] = useState('')

  return (
    <section className="pkyc-faq-banner" aria-labelledby="pkyc-faq-heading">
      <div className="pkyc-faq-grid">
        {/* Left: Help icon, heading, description & integrated Contact support button */}
        <div className="pkyc-faq-intro">
          <span className="pkyc-faq-badge" aria-hidden="true">
            <HelpCircle size={20} strokeWidth={1.9} />
          </span>
          {copy.faqEyebrow && <span className="pkyc-faq-eyebrow">{copy.faqEyebrow}</span>}
          <h2 id="pkyc-faq-heading">{copy.helpTitle}</h2>
          <p>{copy.helpDesc}</p>
          <Link to="/provider/support" className="pkyc-support-btn">
            <Headset size={15} aria-hidden="true" />
            <span>{copy.helpBtn}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {/* Right: 4 compact accordion questions (all collapsed by default, one open at a time) */}
        <div className="pkyc-faq-list">
          {copy.faqs.map((faq) => {
            const isOpen = openKey === faq.key
            const Icon = FAQ_ICONS[faq.icon] || HelpCircle
            const panelId = `pkyc-faq-panel-${faq.key}`
            const triggerId = `pkyc-faq-trigger-${faq.key}`

            return (
              <div key={faq.key} className={'pkyc-faq-item' + (isOpen ? ' is-open' : '')}>
                <button
                  id={triggerId}
                  type="button"
                  className="pkyc-faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenKey((prev) => (prev === faq.key ? '' : faq.key))}
                >
                  <span className="pkyc-faq-q-group">
                    <span className="pkyc-faq-cat-icon" aria-hidden="true">
                      <Icon size={16} strokeWidth={1.9} />
                    </span>
                    <span className="pkyc-faq-q-text">{faq.q}</span>
                  </span>
                  <span className="pkyc-faq-toggle" aria-hidden="true">
                    {isOpen ? (
                      <Minus size={14} strokeWidth={2.25} />
                    ) : (
                      <Plus size={14} strokeWidth={2.25} />
                    )}
                  </span>
                </button>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  className="pkyc-faq-panel"
                  aria-hidden={!isOpen}
                  inert={!isOpen ? '' : undefined}
                >
                  <div className="pkyc-faq-panel-inner">
                    <p>{faq.a}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
