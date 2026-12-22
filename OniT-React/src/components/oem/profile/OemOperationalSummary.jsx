import { Link } from 'react-router-dom'
import { ClipboardList, MapPin, Package, ShieldCheck } from 'lucide-react'

export default function OemOperationalSummary({ glance }) {
  const items = [
    {
      label: 'Registered product models',
      value: glance.productModels,
      to: '/oem/products',
      Icon: Package,
    },
    {
      label: 'Active service tickets',
      value: glance.activeTickets,
      to: '/oem/tickets',
      Icon: ClipboardList,
    },
    {
      label: 'In-warranty tickets',
      value: glance.inWarrantyTickets,
      to: '/oem/warranty',
      Icon: ShieldCheck,
    },
    {
      label: 'Covered service areas',
      value: glance.coveredAreas,
      to: '/oem/coverage',
      Icon: MapPin,
    },
  ]

  return (
    <section className="omp-glance-card" aria-labelledby="omp-glance-heading">
      <div className="omp-glance-head">
        <h2 id="omp-glance-heading">Business at a glance</h2>
        <span className="omp-scope-tag">
          {glance.isCategoryScoped ? `Filtered: ${glance.scopeLabel}` : 'All categories'}
        </span>
      </div>

      <div className="omp-glance-grid">
        {items.map(({ label, value, to, Icon }) => (
          <Link key={label} to={to} className="omp-glance-item">
            <span className="omp-glance-icon" aria-hidden="true">
              <Icon size={17} strokeWidth={2} />
            </span>
            <strong className="tabular-nums">{value}</strong>
            <span className="omp-glance-label">{label}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
