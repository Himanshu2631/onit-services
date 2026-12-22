import { Briefcase, MapPin, ShieldCheck, Star, Wrench } from 'lucide-react'
import { getPersonInitials } from '../../../utils/providerProfile'

export default function ProfileBanner({
  provider,
  specialisation,
  locationLabel,
  kycStatus,
  reviewStats,
  totalCompleted = 0,
}) {
  const isOnline = provider?.availability === 'available'
  const initials = getPersonInitials(provider?.name)
  const skillCount = Array.isArray(provider?.skills) ? provider.skills.length : 0
  const areaCount = Array.isArray(provider?.pincodes) ? provider.pincodes.length : 0
  const ratingText =
    reviewStats?.average !== null && reviewStats?.average !== undefined
      ? `${reviewStats.average}/5`
      : '—'
  const ratingSub =
    reviewStats?.count > 0
      ? `${reviewStats.count} approved ${reviewStats.count === 1 ? 'review' : 'reviews'}`
      : 'No reviews yet'

  return (
    <section className="ppr-banner" aria-label="Professional profile summary">
      <svg className="ppr-banner-arcs" viewBox="0 0 360 200" fill="none" aria-hidden="true">
        <circle cx="320" cy="30" r="120" stroke="rgba(101, 224, 204, 0.09)" strokeWidth="1.5" />
        <circle cx="320" cy="30" r="175" stroke="rgba(101, 224, 204, 0.05)" strokeWidth="1" />
        <circle cx="40" cy="210" r="95" stroke="rgba(101, 224, 204, 0.05)" strokeWidth="1" />
      </svg>

      <div className="ppr-banner-inner">
        <div className="ppr-banner-id">
          <div className="ppr-avatar-lg" aria-hidden="true">
            {initials}
          </div>

          <div className="ppr-id-meta">
            <div className="ppr-name-row">
              <h2>{provider?.name || 'Service Professional'}</h2>
              {kycStatus?.badgeLabel && (
                <span className="ppr-verify-pill">
                  <ShieldCheck size={13} aria-hidden="true" />
                  <span>{kycStatus.badgeLabel}</span>
                </span>
              )}
            </div>

            <p className="ppr-spec">{specialisation}</p>

            <div className="ppr-sub-row">
              <span className="ppr-loc">
                <MapPin size={14} aria-hidden="true" />
                <span>{locationLabel}</span>
              </span>
              <span className={'ppr-status-pill' + (isOnline ? ' is-online' : ' is-offline')}>
                <i aria-hidden="true" />
                <span>{isOnline ? 'Online · Accepting jobs' : 'Offline · Paused'}</span>
              </span>
            </div>
          </div>
        </div>

        <dl className="ppr-metrics">
          <div className="ppr-metric">
            <dt>
              <Star size={14} aria-hidden="true" />
              <span>Avg rating</span>
            </dt>
            <dd className="tabular-nums">{ratingText}</dd>
            <small className="tabular-nums">{ratingSub}</small>
          </div>

          <div className="ppr-metric">
            <dt>
              <Briefcase size={14} aria-hidden="true" />
              <span>Completed jobs</span>
            </dt>
            <dd className="tabular-nums">{totalCompleted}</dd>
            <small>Recorded visits</small>
          </div>

          <div className="ppr-metric">
            <dt>
              <Wrench size={14} aria-hidden="true" />
              <span>Registered skills</span>
            </dt>
            <dd className="tabular-nums">{skillCount}</dd>
            <small>{skillCount === 1 ? 'Category' : 'Categories'}</small>
          </div>

          <div className="ppr-metric">
            <dt>
              <MapPin size={14} aria-hidden="true" />
              <span>Service areas</span>
            </dt>
            <dd className="tabular-nums">{areaCount}</dd>
            <small>{areaCount === 1 ? 'PIN code' : 'PIN codes'}</small>
          </div>
        </dl>
      </div>
    </section>
  )
}
