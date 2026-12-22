import { MapPin, Pencil } from 'lucide-react'
import { deriveOemLocationLabel, getCompanyInitials } from '../../../utils/oemProfile'

export default function OemIdentityBanner({ oem, categoryCount = 0, onEdit }) {
  const companyName = oem?.companyName || 'OEM Account'
  const initials = getCompanyInitials(companyName)
  const locationLabel = deriveOemLocationLabel(oem)
  const catLabel = `${categoryCount} product ${categoryCount === 1 ? 'category' : 'categories'}`

  return (
    <section className="omp-banner" aria-label="Manufacturer identity">
      <svg
        className="omp-banner-arcs"
        viewBox="0 0 320 200"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="290" cy="12" r="95" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="12" r="146" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="12" r="198" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="omp-banner-left">
        <div className="omp-banner-avatar" aria-hidden="true">
          {initials}
        </div>
        <div className="omp-banner-text">
          <h2 className="omp-banner-name">{companyName}</h2>
          <p className="omp-banner-meta">
            <span>OEM &amp; Manufacturer</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{catLabel}</span>
            {locationLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="omp-banner-loc">
                  <MapPin size={13} aria-hidden="true" />
                  <span className="tabular-nums">{locationLabel}</span>
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      <button
        type="button"
        className="omp-banner-edit-btn"
        onClick={() => onEdit('company')}
      >
        <Pencil size={15} aria-hidden="true" />
        <span>Edit profile</span>
      </button>
    </section>
  )
}
