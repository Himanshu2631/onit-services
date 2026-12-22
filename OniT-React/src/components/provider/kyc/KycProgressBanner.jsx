import { ArrowRight, ShieldCheck } from 'lucide-react'

const RING_R = 36
const RING_C = 2 * Math.PI * RING_R

export default function KycProgressBanner({ summary, copy, onContinue }) {
  const verifiedPct = Math.max(0, Math.min(100, Number(summary.verifiedPct) || 0))
  const offset = RING_C * (1 - verifiedPct / 100)

  let title = copy.bannerIncompleteTitle
  let desc = copy.bannerRemaining(summary.remainingCount)

  if (summary.stage === 'verified') {
    title = copy.bannerVerifiedTitle
    desc = copy.bannerAllVerifiedBody
  } else if (summary.stage === 'submitted') {
    title = copy.bannerSubmittedTitle
    desc = copy.bannerAllSubmittedBody
  }

  return (
    <section className="pkyc-banner" aria-label={copy.bannerProgressLabel}>
      <svg className="pkyc-banner-arcs" viewBox="0 0 360 180" fill="none" aria-hidden="true">
        <circle cx="320" cy="30" r="110" stroke="rgba(101, 224, 204, 0.09)" strokeWidth="1.4" />
        <circle cx="320" cy="30" r="160" stroke="rgba(101, 224, 204, 0.05)" strokeWidth="1" />
      </svg>

      {/* Left: Icon + Dynamic Heading + Short Description */}
      <div className="pkyc-banner-left">
        <span className="pkyc-banner-icon" aria-hidden="true">
          <ShieldCheck size={24} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <h2>{title}</h2>
          <p className="pkyc-banner-body">{desc}</p>
          {summary.nextIncompleteKey && (
            <button type="button" className="pkyc-btn-white" onClick={onContinue}>
              <span>{copy.bannerContinue}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Centre: Compact Live Stats */}
      <dl className="pkyc-banner-stats">
        <div>
          <dt>{copy.bannerSubmittedLabel}</dt>
          <dd className="tabular-nums">
            {summary.submittedCount}/{summary.total}
          </dd>
        </div>
        <div>
          <dt>{copy.bannerVerifiedShort}</dt>
          <dd className="tabular-nums">{summary.verifiedCount}</dd>
        </div>
        <div>
          <dt>{copy.bannerAwaitingShort}</dt>
          <dd className="tabular-nums">{summary.awaitingCount}</dd>
        </div>
      </dl>

      {/* Right: Circular Verification Progress Ring (Verified Documents Only) */}
      <div className="pkyc-banner-ring-box">
        <div
          className="pkyc-ring-wrap"
          role="progressbar"
          aria-label={copy.bannerProgressLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={verifiedPct}
        >
          <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden="true">
            <circle
              cx="44"
              cy="44"
              r={RING_R}
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="7"
            />
            <circle
              className="pkyc-ring-progress"
              cx="44"
              cy="44"
              r={RING_R}
              fill="none"
              stroke="#65E0CC"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={RING_C}
              strokeDashoffset={offset}
              transform="rotate(-90 44 44)"
            />
          </svg>
          <span className="pkyc-ring-pct tabular-nums">{verifiedPct}%</span>
        </div>
        <small className="pkyc-ring-label">{copy.bannerProgressLabel}</small>
      </div>
    </section>
  )
}
