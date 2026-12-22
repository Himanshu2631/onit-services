import { Mail, Pencil, Phone, UserRound } from 'lucide-react'
import { getPersonInitials } from '../../../utils/oemProfile'
import CopyValueButton from '../../client/profile/CopyValueButton'

export default function OemPrimaryContactCard({ oem, onEditContact }) {
  const contactName = oem?.contactName || 'Primary contact'
  const initials = getPersonInitials(oem?.contactName)

  return (
    <section className="omp-card" aria-labelledby="omp-contact-heading">
      <div className="omp-card-head">
        <div className="omp-card-title-wrap">
          <span className="omp-card-icon" aria-hidden="true">
            <UserRound size={18} strokeWidth={2} />
          </span>
          <h2 id="omp-contact-heading" className="omp-card-title">
            Primary contact
          </h2>
        </div>

        <button type="button" className="omp-edit-link" onClick={() => onEditContact('contact')}>
          <Pencil size={14} aria-hidden="true" />
          <span>Edit</span>
        </button>
      </div>

      <div className="omp-contact-person">
        <span className="omp-contact-avatar" aria-hidden="true">
          {initials}
        </span>
        <div className="min-w-0">
          <strong className="omp-contact-name">{contactName}</strong>
          <span className="omp-contact-role">Primary business contact</span>
        </div>
      </div>

      <div className="omp-contact-channels">
        <div className="omp-channel-row">
          <span className="omp-channel-icon" aria-hidden="true">
            <Mail size={16} />
          </span>
          <div className="omp-channel-body">
            <span className="omp-channel-label">Business email</span>
            <span className="omp-channel-value">{oem?.email || '—'}</span>
          </div>
          {oem?.email && (
            <CopyValueButton
              value={oem.email}
              label="Copy business email"
              copiedLabel="Email copied"
            />
          )}
        </div>

        <div className="omp-channel-row">
          <span className="omp-channel-icon" aria-hidden="true">
            <Phone size={16} />
          </span>
          <div className="omp-channel-body">
            <span className="omp-channel-label">Contact number</span>
            <span className="omp-channel-value tabular-nums">{oem?.phone || '—'}</span>
          </div>
          {oem?.phone && (
            <CopyValueButton
              value={oem.phone}
              label="Copy contact number"
              copiedLabel="Number copied"
            />
          )}
        </div>
      </div>
    </section>
  )
}
