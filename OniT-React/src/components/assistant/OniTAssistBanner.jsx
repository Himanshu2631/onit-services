import { ArrowRight } from 'lucide-react'
import OniTAssistMascot from './OniTAssistMascot'
import './onitAssistBanner.css'

export default function OniTAssistBanner({
  variant = 'default',
  heading = 'Not sure which service you need?',
  description,
  ctaLabel = 'Ask OniT Assist',
  onAsk,
}) {
  const isCompact = variant === 'compact'
  const resolvedDescription =
    description ||
    (isCompact
      ? 'Describe your problem in English or Hinglish and let OniT Assist help.'
      : 'Describe your problem in English or Hinglish and let OniT Assist find the right service.')

  return (
    <section
      className={'oab-banner' + (isCompact ? ' is-compact' : '')}
      aria-label="OniT Assist"
    >
      <div className="oab-main">
        <button
          type="button"
          className="oab-mascot-trigger"
          aria-label="Open OniT Assist"
          onClick={onAsk}
        >
          <OniTAssistMascot size={isCompact ? 'compact' : 'banner'} />
        </button>

        <div className="oab-copy">
          <h2 className="oab-heading">{heading}</h2>
          <p className="oab-desc">{resolvedDescription}</p>
        </div>
      </div>

      <button type="button" className="btn oab-cta" onClick={onAsk}>
        <span>{ctaLabel}</span>
        <ArrowRight size={15} aria-hidden="true" />
      </button>
    </section>
  )
}
