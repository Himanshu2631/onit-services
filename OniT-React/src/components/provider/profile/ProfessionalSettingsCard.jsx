import { ChevronRight, FileCheck2, MapPin, Star, Wrench } from 'lucide-react'

export default function ProfessionalSettingsCard({
  skillCount = 0,
  areaCount = 0,
  kycSummaryLabel,
  reviewStats,
  onNavigate,
}) {
  const rows = [
    {
      key: 'skills',
      Icon: Wrench,
      title: 'Skills & expertise',
      subtitle: `${skillCount} registered ${skillCount === 1 ? 'skill' : 'skills'}`,
      to: '/provider/skills',
    },
    {
      key: 'areas',
      Icon: MapPin,
      title: 'Service areas',
      subtitle: `${areaCount} configured service ${areaCount === 1 ? 'location' : 'locations'}`,
      to: '/provider/areas',
    },
    {
      key: 'kyc',
      Icon: FileCheck2,
      title: 'KYC & documents',
      subtitle: kycSummaryLabel || 'Review sample documents',
      to: '/provider/kyc',
    },
    {
      key: 'reviews',
      Icon: Star,
      title: 'Ratings & reviews',
      subtitle:
        reviewStats?.count > 0
          ? `${reviewStats.average}/5 · ${reviewStats.count} approved ${reviewStats.count === 1 ? 'review' : 'reviews'}`
          : 'No approved reviews yet',
      to: '/provider/reviews',
    },
  ]

  return (
    <section className="ppr-card" aria-labelledby="ppr-settings-heading">
      <div className="ppr-card-head is-compact">
        <h2 id="ppr-settings-heading">Professional settings</h2>
      </div>

      <ul className="ppr-settings-list">
        {rows.map(({ key, Icon, title, subtitle, to }) => (
          <li key={key}>
            <button
              type="button"
              className="ppr-setting-row"
              onClick={() => onNavigate(to)}
            >
              <span className="ppr-setting-icon" aria-hidden="true">
                <Icon size={17} strokeWidth={2} />
              </span>
              <span className="ppr-setting-copy">
                <strong>{title}</strong>
                <small>{subtitle}</small>
              </span>
              <ChevronRight size={16} className="ppr-setting-chev" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
