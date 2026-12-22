import { useEffect, useRef } from 'react'
import { FileText, Info, Mail, Pencil, Phone, UserRound } from 'lucide-react'
import { PROFILE_LIMITS } from '../../../utils/providerProfile'

export default function PersonalInfoCard({
  saved,
  draft,
  isEditing,
  focusBioTrigger = 0,
  isDirty,
  validation,
  onStartEdit,
  onFieldChange,
  onCancel,
  onSave,
}) {
  const bioRef = useRef(null)

  useEffect(() => {
    if (isEditing && focusBioTrigger > 0) {
      bioRef.current?.focus()
    }
  }, [isEditing, focusBioTrigger])

  function handleSubmit(e) {
    e.preventDefault()
    if (!isDirty || !validation.valid) return
    onSave()
  }

  return (
    <section className="ppr-card" aria-labelledby="ppr-personal-heading">
      <div className="ppr-card-head">
        <div className="ppr-head-left">
          <span className="ppr-head-icon" aria-hidden="true">
            <UserRound size={18} strokeWidth={2} />
          </span>
          <div>
            <h2 id="ppr-personal-heading">Personal information</h2>
            <p>Keep your contact information up to date.</p>
          </div>
        </div>

        {!isEditing && (
          <button
            type="button"
            className="ppr-btn-outline"
            onClick={() => onStartEdit(false)}
          >
            <Pencil size={14} aria-hidden="true" />
            <span>Edit profile</span>
          </button>
        )}
      </div>

      {!isEditing ? (
        <dl className="ppr-readonly-grid">
          <div className="ppr-ro-item">
            <dt>
              <UserRound size={14} aria-hidden="true" />
              <span>Display name</span>
            </dt>
            <dd>{saved.name || 'Not added'}</dd>
          </div>

          <div className="ppr-ro-item">
            <dt>
              <Phone size={14} aria-hidden="true" />
              <span>Phone number</span>
            </dt>
            <dd className="tabular-nums">{saved.phone || 'Not added'}</dd>
          </div>

          <div className="ppr-ro-item is-full">
            <dt>
              <Mail size={14} aria-hidden="true" />
              <span>Email address</span>
            </dt>
            <dd>{saved.email || 'Not added'}</dd>
          </div>

          <div className="ppr-ro-item is-full">
            <dt>
              <FileText size={14} aria-hidden="true" />
              <span>Short bio</span>
            </dt>
            <dd className={saved.bio ? 'ppr-bio-text' : 'ppr-empty-val'}>
              {saved.bio ||
                'No professional bio added yet. Share your expertise and approach to service.'}
            </dd>
          </div>
        </dl>
      ) : (
        <form className="ppr-edit-form" onSubmit={handleSubmit} noValidate>
          <div className="ppr-form-grid">
            <label className="ppr-field">
              <span>Display name</span>
              <input
                type="text"
                className={'ppr-input' + (validation.errors.name ? ' is-invalid' : '')}
                value={draft.name}
                maxLength={PROFILE_LIMITS.nameMax}
                placeholder="Your full name"
                onChange={(e) => onFieldChange('name', e.target.value)}
              />
              {validation.errors.name && (
                <small className="ppr-field-err" role="alert">
                  {validation.errors.name}
                </small>
              )}
            </label>

            <label className="ppr-field">
              <span>Phone number</span>
              <input
                type="tel"
                className={'ppr-input tabular-nums' + (validation.errors.phone ? ' is-invalid' : '')}
                value={draft.phone}
                maxLength={PROFILE_LIMITS.phoneMax}
                placeholder="+91 98400 40001"
                onChange={(e) => onFieldChange('phone', e.target.value)}
              />
              {validation.errors.phone && (
                <small className="ppr-field-err" role="alert">
                  {validation.errors.phone}
                </small>
              )}
            </label>

            <label className="ppr-field is-full">
              <span>Email address</span>
              <input
                type="email"
                className={'ppr-input' + (validation.errors.email ? ' is-invalid' : '')}
                value={draft.email}
                maxLength={PROFILE_LIMITS.emailMax}
                placeholder="name@example.com"
                onChange={(e) => onFieldChange('email', e.target.value)}
              />
              {validation.errors.email && (
                <small className="ppr-field-err" role="alert">
                  {validation.errors.email}
                </small>
              )}
            </label>

            <label className="ppr-field is-full">
              <div className="ppr-label-row">
                <span>Short bio</span>
                <small className="ppr-char-count tabular-nums">
                  {draft.bio.length} / {PROFILE_LIMITS.bioMax}
                </small>
              </div>
              <textarea
                ref={bioRef}
                rows={3}
                className={'ppr-input ppr-textarea' + (validation.errors.bio ? ' is-invalid' : '')}
                value={draft.bio}
                maxLength={PROFILE_LIMITS.bioMax}
                placeholder="Tell customers about your expertise, specialisations and approach to service."
                onChange={(e) => onFieldChange('bio', e.target.value)}
              />
              {validation.errors.bio && (
                <small className="ppr-field-err" role="alert">
                  {validation.errors.bio}
                </small>
              )}
            </label>
          </div>

          <div className="ppr-local-note" role="note">
            <Info size={14} aria-hidden="true" />
            <span>Changes are saved locally in this browser prototype. Please use sample details only.</span>
          </div>

          <div className="ppr-form-actions">
            <button type="button" className="ppr-btn-outline" onClick={onCancel}>
              Cancel
            </button>
            <button
              type="submit"
              className="ppr-btn-primary"
              disabled={!isDirty || !validation.valid}
            >
              Save changes
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
