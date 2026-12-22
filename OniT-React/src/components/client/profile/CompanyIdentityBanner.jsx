import { MapPin, Pencil } from 'lucide-react'
import {
  buildActiveSiteCountLabel,
  getBannerLocationLabel,
  getCompanyInitials,
} from '../../../utils/clientProfile'

export default function CompanyIdentityBanner({
  companyName,
  defaultSite,
  client,
  activeSiteCount,
  editing,
  onEdit,
}) {
  const initials = getCompanyInitials(companyName)
  const siteCountLabel = buildActiveSiteCountLabel(activeSiteCount)
  const locationLabel = getBannerLocationLabel(client, defaultSite)

  return (
    <section className="cp-banner" aria-label="Company identity">
      <svg
        className="cp-banner-arcs"
        viewBox="0 0 320 200"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="290" cy="12" r="95" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="12" r="146" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="12" r="198" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="cp-banner-left">
        <div className="cp-banner-avatar" aria-hidden="true">
          {initials}
        </div>
        <div className="cp-banner-text">
          <h2 className="cp-banner-name">{companyName || 'Corporate Account'}</h2>
          <p className="cp-banner-meta">
            <span>Corporate Client</span>
            <span aria-hidden="true">·</span>
            <span>{siteCountLabel}</span>
            {locationLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="cp-banner-loc">
                  <MapPin size={13} aria-hidden="true" />
                  <span className="tabular-nums">{locationLabel}</span>
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      {!editing && (
        <div className="cp-banner-right">
          <button
            type="button"
            className="cp-banner-edit-btn"
            onClick={() => onEdit?.('company')}
          >
            <Pencil size={15} aria-hidden="true" />
            <span>Edit profile</span>
          </button>
        </div>
      )}
    </section>
  )
}
