import { Factory, MapPin, Pencil } from 'lucide-react'
import CopyValueButton from '../../client/profile/CopyValueButton'

export default function OemInfoCard({ oem, categoryCount = 0, onEdit }) {
  return (
    <section className="omp-card" aria-labelledby="omp-info-heading">
      <div className="omp-card-head">
        <div className="omp-card-title-wrap">
          <span className="omp-card-icon" aria-hidden="true">
            <Factory size={18} strokeWidth={2} />
          </span>
          <h2 id="omp-info-heading" className="omp-card-title">
            Manufacturer information
          </h2>
        </div>

        <button type="button" className="omp-edit-link" onClick={() => onEdit('company')}>
          <Pencil size={14} aria-hidden="true" />
          <span>Edit</span>
        </button>
      </div>

      <dl className="omp-info-grid">
        <div className="omp-info-item">
          <dt>Manufacturer name</dt>
          <dd>{oem?.companyName || '—'}</dd>
        </div>

        <div className="omp-info-item">
          <dt>Organisation type</dt>
          <dd>OEM &amp; Manufacturer</dd>
        </div>

        <div className="omp-info-item">
          <dt>Registered product categories</dt>
          <dd className="tabular-nums">
            {categoryCount} {categoryCount === 1 ? 'category' : 'categories'}
          </dd>
        </div>
      </dl>

      <div className="omp-address-box">
        <div className="omp-address-head">
          <span className="omp-address-label">
            <MapPin size={15} aria-hidden="true" />
            Business address
          </span>
          {oem?.address && (
            <CopyValueButton
              value={oem.address}
              label="Copy business address"
              copiedLabel="Address copied"
            />
          )}
        </div>
        <p className="omp-address-text">
          {oem?.address || 'No business address recorded yet.'}
        </p>
      </div>
    </section>
  )
}
