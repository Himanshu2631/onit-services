import { Building2, MapPin, Pencil } from 'lucide-react'
import { deriveProfilePincode } from '../../../utils/clientProfile'
import CopyValueButton from './CopyValueButton'

export default function CompanyInfoCard({
  client,
  activeSites,
  defaultSite,
  editing,
  draft,
  errors,
  dirty,
  saving,
  companyNameInputRef,
  contactNameInputRef,
  onStartEdit,
  onFieldChange,
  onCancel,
  onSave,
}) {
  const pincode = deriveProfilePincode(client)

  return (
    <section className="cp-card" aria-labelledby="cp-info-heading">
      <div className="cp-card-head">
        <div className="cp-card-title-wrap">
          <span className="cp-card-icon" aria-hidden="true">
            <Building2 size={18} strokeWidth={2} />
          </span>
          <h2 id="cp-info-heading" className="cp-card-title">
            Company information
          </h2>
        </div>

        {!editing ? (
          <button
            type="button"
            className="cp-edit-link"
            onClick={() => onStartEdit?.('company')}
          >
            <Pencil size={14} aria-hidden="true" />
            <span>Edit</span>
          </button>
        ) : dirty ? (
          <span className="cp-unsaved-pill" role="status">
            Unsaved changes
          </span>
        ) : null}
      </div>

      {!editing ? (
        <div className="cp-readonly">
          <dl className="cp-info-grid">
            <div className="cp-info-item">
              <dt>Company name</dt>
              <dd>{client?.companyName || '—'}</dd>
            </div>

            <div className="cp-info-item">
              <dt>Default business site</dt>
              <dd>
                {defaultSite ? (
                  <span className="cp-inline-site">
                    <span>{defaultSite.name}</span>
                    {defaultSite.pincode && (
                      <span className="cp-site-sub tabular-nums">
                        {defaultSite.city ? `${defaultSite.city} · ` : ''}
                        {defaultSite.pincode}
                      </span>
                    )}
                  </span>
                ) : (
                  '—'
                )}
              </dd>
            </div>

            {pincode && (
              <div className="cp-info-item">
                <dt>Registered PIN code</dt>
                <dd className="tabular-nums">{pincode}</dd>
              </div>
            )}
          </dl>

          {/* Subtle Light Mint Registered Office Address Presentation */}
          <div className="cp-address-box">
            <div className="cp-address-head">
              <span className="cp-address-label">
                <MapPin size={15} aria-hidden="true" />
                Registered office
              </span>
              {client?.registeredAddress && (
                <CopyValueButton
                  value={client.registeredAddress}
                  label="Copy registered address"
                  copiedLabel="Address copied"
                />
              )}
            </div>
            <p className="cp-address-text">
              {client?.registeredAddress || 'No registered office address recorded yet.'}
            </p>
          </div>
        </div>
      ) : (
        <form className="cp-form" onSubmit={onSave} noValidate>
          <div className="cp-form-grid">
            <label className="cp-field">
              <span className="cp-field-label">Company name</span>
              <input
                ref={companyNameInputRef}
                type="text"
                className={'cp-input' + (errors.companyName ? ' is-invalid' : '')}
                value={draft.companyName}
                maxLength={100}
                autoComplete="organization"
                aria-invalid={Boolean(errors.companyName)}
                onChange={(e) => onFieldChange('companyName', e.target.value)}
              />
              {errors.companyName && (
                <small className="cp-field-error" role="alert">
                  {errors.companyName}
                </small>
              )}
            </label>

            <label className="cp-field">
              <span className="cp-field-label">Contact person</span>
              <input
                ref={contactNameInputRef}
                type="text"
                className={'cp-input' + (errors.contactName ? ' is-invalid' : '')}
                value={draft.contactName}
                maxLength={80}
                autoComplete="name"
                aria-invalid={Boolean(errors.contactName)}
                onChange={(e) => onFieldChange('contactName', e.target.value)}
              />
              {errors.contactName && (
                <small className="cp-field-error" role="alert">
                  {errors.contactName}
                </small>
              )}
            </label>

            <label className="cp-field">
              <span className="cp-field-label">Business email</span>
              <input
                type="email"
                className={'cp-input' + (errors.email ? ' is-invalid' : '')}
                value={draft.email}
                maxLength={120}
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                onChange={(e) => onFieldChange('email', e.target.value)}
              />
              {errors.email && (
                <small className="cp-field-error" role="alert">
                  {errors.email}
                </small>
              )}
            </label>

            <label className="cp-field">
              <span className="cp-field-label">Contact number</span>
              <input
                type="tel"
                className={'cp-input tabular-nums' + (errors.phone ? ' is-invalid' : '')}
                value={draft.phone}
                maxLength={20}
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
                onChange={(e) => onFieldChange('phone', e.target.value)}
              />
              {errors.phone && (
                <small className="cp-field-error" role="alert">
                  {errors.phone}
                </small>
              )}
            </label>

            <label className="cp-field is-full">
              <span className="cp-field-label">Registered address</span>
              <input
                type="text"
                className={'cp-input' + (errors.registeredAddress ? ' is-invalid' : '')}
                value={draft.registeredAddress}
                maxLength={240}
                autoComplete="street-address"
                aria-invalid={Boolean(errors.registeredAddress)}
                onChange={(e) => onFieldChange('registeredAddress', e.target.value)}
              />
              {errors.registeredAddress && (
                <small className="cp-field-error" role="alert">
                  {errors.registeredAddress}
                </small>
              )}
            </label>

            <label className="cp-field is-full">
              <span className="cp-field-label">Default business site</span>
              <select
                className={'cp-input' + (errors.defaultSiteId ? ' is-invalid' : '')}
                value={draft.defaultSiteId}
                aria-invalid={Boolean(errors.defaultSiteId)}
                onChange={(e) => onFieldChange('defaultSiteId', e.target.value)}
              >
                {activeSites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name} ({site.pincode})
                  </option>
                ))}
              </select>
              <small className="cp-field-hint">
                Saved organisation default. Does not change your temporary navbar site filter.
              </small>
              {errors.defaultSiteId && (
                <small className="cp-field-error" role="alert">
                  {errors.defaultSiteId}
                </small>
              )}
            </label>
          </div>

          <div className="cp-form-actions">
            <button
              type="button"
              className="cp-btn-cancel"
              onClick={onCancel}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cp-btn-save"
              disabled={!dirty || saving}
            >
              Save changes
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
