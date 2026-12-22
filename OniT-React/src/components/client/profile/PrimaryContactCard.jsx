import { Mail, Pencil, Phone, UserRound } from 'lucide-react'
import { getPersonInitials } from '../../../utils/clientProfile'
import CopyValueButton from './CopyValueButton'

export default function PrimaryContactCard({ client, onEditContact }) {
  const contactName = client?.contactName || 'Primary contact'
  const initials = getPersonInitials(client?.contactName)

  return (
    <section className="cp-card" aria-labelledby="cp-contact-heading">
      <div className="cp-card-head">
        <div className="cp-card-title-wrap">
          <span className="cp-card-icon" aria-hidden="true">
            <UserRound size={18} strokeWidth={2} />
          </span>
          <h2 id="cp-contact-heading" className="cp-card-title">
            Primary contact
          </h2>
        </div>

        <button
          type="button"
          className="cp-edit-link"
          onClick={() => onEditContact?.('contact')}
        >
          <Pencil size={14} aria-hidden="true" />
          <span>Edit</span>
        </button>
      </div>

      <div className="cp-contact-person">
        <span className="cp-contact-avatar" aria-hidden="true">
          {initials}
        </span>
        <div className="min-w-0">
          <strong className="cp-contact-name">{contactName}</strong>
          <span className="cp-contact-role">Primary business contact</span>
        </div>
      </div>

      <div className="cp-contact-channels">
        <div className="cp-channel-row">
          <span className="cp-channel-icon" aria-hidden="true">
            <Mail size={16} />
          </span>
          <div className="cp-channel-body">
            <span className="cp-channel-label">Business email</span>
            <span className="cp-channel-value">{client?.email || '—'}</span>
          </div>
          {client?.email && (
            <CopyValueButton
              value={client.email}
              label="Copy business email"
              copiedLabel="Email copied"
            />
          )}
        </div>

        <div className="cp-channel-row">
          <span className="cp-channel-icon" aria-hidden="true">
            <Phone size={16} />
          </span>
          <div className="cp-channel-body">
            <span className="cp-channel-label">Contact number</span>
            <span className="cp-channel-value tabular-nums">{client?.phone || '—'}</span>
          </div>
          {client?.phone && (
            <CopyValueButton
              value={client.phone}
              label="Copy contact number"
              copiedLabel="Number copied"
            />
          )}
        </div>
      </div>
    </section>
  )
}
