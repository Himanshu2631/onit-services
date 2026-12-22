import { ArrowRight, ShieldCheck } from 'lucide-react'

const RING_R = 40
const RING_C = 2 * Math.PI * RING_R

export default function KycProgressBanner({ summary, copy, onContinue }) {
  const offset = RING_C * (1 - summary.submittedPct / 100)

  let title = copy.bannerIncompleteTitle
  let primaryLine = copy.bannerDocsSubmitted(summary.submittedCount, summary.total)
  let bodyLine = copy.bannerRemaining(summary.remainingCount)

  if (summary.stage === 'verified') {
    title = copy.bannerVerifiedTitle
    primaryLine = copy.bannerDocsSubmitted(summary.submittedCount, summary.total)
    bodyLine = copy.bannerAllVerifiedBody
  } else if (summary.stage === 'submitted') {
    title = copy.bannerSubmittedTitle
    primaryLine = copy.bannerAwaitingSub(summary.verifiedCount, summary.awaitingCount)
    bodyLine = copy.bannerAllSubmittedBody
  }

  return (
    <section className="pkyc-banner" aria-label={copy.bannerSubmittedLabel}>
      <svg className="pkyc-banner-arcs" viewBox="0 0 360 200" fill="none" aria-hidden="true">
        <circle cx="315" cy="40" r="115" stroke="rgba(101, 224, 204, 0.09)" strokeWidth="1.4" />
        <circle cx="315" cy="40" r="165" stroke="rgba(101, 224, 204, 0.05)" strokeWidth="1" />
      </svg>

      <div className="pkyc-banner-left">
        <div className="pkyc-banner-head">
          <span className="pkyc-banner-icon" aria-hidden="true">
            <ShieldCheck size={22} strokeWidth={2} />
          </span>
          <h2>{title}</h2>
        </div>

        <strong className="pkyc-banner-stat tabular-nums">{primaryLine}</strong>
        <p className="pkyc-banner-body">{bodyLine}</p>

        {summary.nextIncompleteKey && (
          <button type="button" className="pkyc-btn-white" onClick={onContinue}>
            <span>{copy.bannerContinue}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="pkyc-banner-ring-box">
        <div
          className="pkyc-ring-wrap"
          role="progressbar"
          aria-label={copy.bannerSubmittedLabel}
          aria-valuemin={0}
          aria-valuemax={summary.total}
          aria-valuenow={summary.submittedCount}
        >
          <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
            <circle cx="48" cy="48" r={RING_R} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="8" />
            <circle
              cx="48"
              cy="48"
              r={RING_R}
              fill="none"
              stroke="#65E0CC"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={RING_C}
              strokeDashoffset={offset}
              transform="rotate(-90 48 48)"
            />
          </svg>
          <span className="pkyc-ring-frac tabular-nums">
            {summary.submittedCount}/{summary.total}
          </span>
        </div>
        <small className="pkyc-ring-label">{copy.bannerSubmittedLabel}</small>
      </div>
    </section>
  )
}
