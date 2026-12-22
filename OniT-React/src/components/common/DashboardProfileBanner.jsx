import { Fragment } from 'react'
import { MapPin, Pencil } from 'lucide-react'
import './dashboardProfileBanner.css'

export default function DashboardProfileBanner({
  name,
  initials,
  ariaLabel = 'Profile identity',
  badge = '',
  roleLabel = '',
  metaItems = [],
  locationLabel = '',
  onEdit,
  editLabel = 'Edit profile',
  showEdit = Boolean(onEdit),
}) {
  const parts = []
  if (roleLabel) parts.push({ key: 'role', node: <span>{roleLabel}</span> })
  metaItems.filter(Boolean).forEach((item, index) => {
    parts.push({ key: `meta-${index}`, node: <span className="tabular-nums">{item}</span> })
  })
  if (locationLabel) {
    parts.push({
      key: 'loc',
      node: (
        <span className="dpb-banner-loc">
          <MapPin size={13} aria-hidden="true" />
          <span className="tabular-nums">{locationLabel}</span>
        </span>
      ),
    })
  }

  return (
    <section className="dpb-banner" aria-label={ariaLabel}>
      <svg
        className="dpb-banner-arcs"
        viewBox="0 0 320 200"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="290" cy="12" r="95" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="12" r="146" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="12" r="198" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="dpb-banner-left">
        <div className="dpb-banner-avatar" aria-hidden="true">
          {initials}
        </div>
        <div className="dpb-banner-text">
          <div className="dpb-banner-name-row">
            <h2 className="dpb-banner-name">{name}</h2>
            {badge && <span className="dpb-banner-badge">{badge}</span>}
          </div>
          {parts.length > 0 && (
            <p className="dpb-banner-meta">
              {parts.map((part, idx) => (
                <Fragment key={part.key}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  {part.node}
                </Fragment>
              ))}
            </p>
          )}
        </div>
      </div>

      {showEdit && onEdit && (
        <button
          type="button"
          className="dpb-banner-edit-btn"
          onClick={onEdit}
        >
          <Pencil size={15} aria-hidden="true" />
          <span>{editLabel}</span>
        </button>
      )}
    </section>
  )
}
