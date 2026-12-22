import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  ChevronRight,
  Circle,
  Clock,
  IdCard,
  MapPin,
  MapPinHouse,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { buildKycChecklist } from '../../../utils/providerKyc'
import ServiceThumbnail from '../../common/ServiceThumbnail'

const DOC_ROW_ICONS = {
  identity: IdCard,
  address: MapPinHouse,
  skills: Award,
}

function getDocTrackerMeta(status) {
  if (status === 'demo_verified') {
    return { tone: 'is-verified', label: 'Verified', Icon: Check }
  }
  if (status === 'needs_correction') {
    return { tone: 'is-error', label: 'Correction required', Icon: AlertCircle }
  }
  if (status === 'sample_submitted' || status === 'under_review') {
    return { tone: 'is-pending', label: 'Under review', Icon: Clock }
  }
  return { tone: 'is-missing', label: 'Not submitted', Icon: Circle }
}

export function SkillsExpertiseCard({ skills = [], onNavigate }) {
  return (
    <section className="ppr-card" aria-labelledby="ppr-skills-heading">
      <div className="ppr-card-head is-compact">
        <div className="ppr-head-left">
          <span className="ppr-head-icon" aria-hidden="true">
            <Wrench size={17} strokeWidth={2} />
          </span>
          <h2 id="ppr-skills-heading">Skills &amp; expertise</h2>
        </div>

        <button
          type="button"
          className="ppr-link-btn"
          onClick={() => onNavigate('/provider/skills')}
        >
          <span>Manage skills</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>

      {skills.length === 0 ? (
        <p className="ppr-empty-inline">No skills registered yet.</p>
      ) : (
        <ul className="ppr-skill-chips" aria-label="Registered skills">
          {skills.map((skill) => (
            <li key={skill.id} className="ppr-skill-chip">
              <span className="ppr-skill-thumb" aria-hidden="true">
                <ServiceThumbnail
                  serviceId={skill.id}
                  size={22}
                  className="ppr-skill-img"
                  fallbackClassName="ppr-skill-fallback"
                />
              </span>
              <span>{skill.name}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function ServiceAreasCard({ areas = [], onNavigate }) {
  return (
    <section className="ppr-card" aria-labelledby="ppr-areas-heading">
      <div className="ppr-card-head is-compact">
        <div className="ppr-head-left">
          <span className="ppr-head-icon" aria-hidden="true">
            <MapPin size={17} strokeWidth={2} />
          </span>
          <div className="ppr-title-count">
            <h2 id="ppr-areas-heading">Service areas</h2>
            <span className="ppr-count-pill tabular-nums">{areas.length}</span>
          </div>
        </div>

        <button
          type="button"
          className="ppr-link-btn"
          onClick={() => onNavigate('/provider/areas')}
        >
          <span>Manage areas</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>

      {areas.length === 0 ? (
        <p className="ppr-empty-inline">No service areas configured yet.</p>
      ) : (
        <div className="ppr-area-chips" aria-label="Selected service areas">
          {areas.map((area) => (
            <button
              key={area.pincode}
              type="button"
              className="ppr-area-chip is-interactive"
              onClick={() => onNavigate(`/provider/areas?pin=${encodeURIComponent(area.pincode)}`)}
              aria-label={`View ${area.areaName} (${area.pincode}) on Service Areas map`}
            >
              <MapPin size={13} aria-hidden="true" />
              <span className="ppr-area-name">{area.areaName}</span>
              <span className="ppr-area-pin tabular-nums">{area.pincode}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export function KycStatusCard({ kycRecord = {}, kycSummary, onNavigate }) {
  const docs = buildKycChecklist(kycRecord, 'en')
  const verifiedPct = Math.max(0, Math.min(100, Number(kycSummary?.verifiedPct) || 0))
  const hasCorrection = (kycSummary?.needsCorrectionCount || 0) > 0
  const isAllVerified = kycSummary?.stage === 'verified'
  const hasMissing = (kycSummary?.remainingCount || 0) > 0

  let badgeTone = 'is-pending'
  let badgeLabel = 'Under review'
  let ctaLabel = 'Track verification'

  if (hasCorrection) {
    badgeTone = 'is-error'
    badgeLabel = 'Action required'
    ctaLabel = 'Resolve issues'
  } else if (isAllVerified) {
    badgeTone = 'is-verified'
    badgeLabel = 'Verified'
    ctaLabel = 'View documents'
  } else if (hasMissing) {
    badgeTone = 'is-missing'
    badgeLabel = 'Incomplete'
    ctaLabel = 'Complete KYC'
  }

  const segSummary = docs
    .map((d) => `${d.name}: ${getDocTrackerMeta(d.status).label}`)
    .join(', ')

  return (
    <section className="ppr-card ppr-kyc-card" aria-labelledby="ppr-kyc-heading">
      {/* Header */}
      <div className="ppr-card-head is-compact">
        <div className="ppr-head-left">
          <span className="ppr-head-icon" aria-hidden="true">
            <ShieldCheck size={17} strokeWidth={2} />
          </span>
          <h2 id="ppr-kyc-heading">KYC Verification</h2>
        </div>

        <span className={`ppr-kyc-pill ${badgeTone}`}>{badgeLabel}</span>
      </div>

      {/* Segmented Verification Progress */}
      <div className="ppr-kyc-progress-wrap">
        <div className="ppr-kyc-progress-meta tabular-nums">
          <span>
            {kycSummary.verifiedCount} of {kycSummary.total} documents verified
          </span>
          <strong>{verifiedPct}%</strong>
        </div>

        <div
          className="ppr-kyc-segments"
          role="img"
          aria-label={`Verification progress ${verifiedPct}%. ${segSummary}`}
        >
          {docs.map((doc) => {
            const meta = getDocTrackerMeta(doc.status)
            return (
              <span
                key={doc.key}
                className={`ppr-kyc-seg ${meta.tone}`}
                title={`${doc.name}: ${meta.label}`}
              />
            )
          })}
        </div>
      </div>

      {/* Compact Individual Document Tracker */}
      <ul className="ppr-kyc-tracker" aria-label="Document verification tracker">
        {docs.map((doc) => {
          const DocIcon = DOC_ROW_ICONS[doc.key] || IdCard
          const meta = getDocTrackerMeta(doc.status)
          const StatusIcon = meta.Icon
          const docLabel =
            doc.key === 'identity'
              ? 'Identity proof'
              : doc.key === 'address'
                ? 'Address proof'
                : 'Skill certificate'

          return (
            <li key={doc.key}>
              <button
                type="button"
                className="ppr-kyc-doc-row"
                onClick={() => onNavigate(`/provider/kyc?doc=${encodeURIComponent(doc.key)}`)}
              >
                <span className="ppr-kyc-row-left">
                  <DocIcon size={15} className="ppr-kyc-row-ico" aria-hidden="true" />
                  <span className="ppr-kyc-row-name">{docLabel}</span>
                </span>

                <span className="ppr-kyc-row-right">
                  <span className={`ppr-kyc-row-state ${meta.tone}`}>
                    <StatusIcon size={13} strokeWidth={2.3} aria-hidden="true" />
                    <span>{meta.label}</span>
                  </span>
                  <ChevronRight size={14} className="ppr-kyc-row-chev" aria-hidden="true" />
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {/* Contextual Full-Width Mint Action Button */}
      <button
        type="button"
        className="ppr-kyc-cta-btn"
        onClick={() => onNavigate('/provider/kyc')}
      >
        <span>{ctaLabel}</span>
        <ArrowRight size={15} className="ppr-cta-arrow" aria-hidden="true" />
      </button>
    </section>
  )
}
