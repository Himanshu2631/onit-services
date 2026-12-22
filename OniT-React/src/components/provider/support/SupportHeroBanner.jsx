import { ArrowRight, Headset, Plus } from 'lucide-react'
import { getFirstName } from '../../../utils/providerSupport'

export default function SupportHeroBanner({
  providerName,
  onRaiseRequest,
  onScrollToRequests,
}) {
  const firstName = getFirstName(providerName)

  return (
    <section className="psp-hero" aria-label="Partner Support">
      <div className="psp-hero-left">
        <span className="psp-eyebrow">PARTNER SUPPORT</span>
        <h1>How can we help you, {firstName}?</h1>
        <p>Get assistance with your jobs, payments, parts and service-related issues.</p>

        <div className="psp-hero-actions">
          <button type="button" className="psp-btn-white" onClick={onRaiseRequest}>
            <Plus size={16} aria-hidden="true" />
            <span>Raise a support request</span>
          </button>
          <button type="button" className="psp-hero-link" onClick={onScrollToRequests}>
            <span>View my requests</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="psp-hero-art" aria-hidden="true">
        <svg viewBox="0 0 220 200" fill="none" className="psp-hero-rings">
          <circle cx="110" cy="100" r="90" stroke="rgba(101, 224, 204, 0.14)" strokeWidth="1.2" />
          <circle cx="110" cy="100" r="68" stroke="rgba(101, 224, 204, 0.2)" strokeWidth="1.2" />
          <circle cx="110" cy="100" r="46" fill="rgba(101, 224, 204, 0.08)" />
        </svg>
        <Headset size={54} strokeWidth={1.5} className="psp-hero-headset" />
      </div>
    </section>
  )
}
