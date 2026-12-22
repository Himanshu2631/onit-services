import { useEffect, useId, useRef, useState } from 'react'
import { Info, Mail, PenLine, Pencil, Phone, Plus, UserRound, X } from 'lucide-react'
import { PROFILE_LIMITS } from '../../../utils/providerProfile'

export default function PersonalInfoCard({ saved, onStartEdit }) {
  return (
    <section className="ppr-card" aria-labelledby="ppr-personal-heading">
      <div className="ppr-card-head">
        <div className="ppr-head-left">
          <span className="ppr-head-icon" aria-hidden="true">
            <UserRound size={18} strokeWidth={2} />
          </span>
          <div>
            <h2 id="ppr-personal-heading">Personal information</h2>
            <p>Your contact details for job coordination.</p>
          </div>
        </div>

        <button type="button" className="ppr-btn-outline" onClick={onStartEdit}>
          <Pencil size={14} aria-hidden="true" />
          <span>Edit profile</span>
        </button>
      </div>

      <dl className="ppr-readonly-grid">
        <div className="ppr-ro-item">
          <dt>
            <UserRound size={13} aria-hidden="true" />
            <span>Display name</span>
          </dt>
          <dd>{saved.name || 'Not added'}</dd>
        </div>

        <div className="ppr-ro-item">
          <dt>
            <Phone size={13} aria-hidden="true" />
            <span>Phone number</span>
          </dt>
          <dd className="tabular-nums">{saved.phone || 'Not added'}</dd>
        </div>

        <div className="ppr-ro-item is-full">
          <dt>
            <Mail size={13} aria-hidden="true" />
            <span>Email address</span>
          </dt>
          <dd>{saved.email || 'Not added'}</dd>
        </div>
      </dl>
    </section>
  )
}

export function ProfileBioCard({
  bio = '',
  editRequestKey = 0,
  onSaveBio,
}) {
  const [editing, setEditing] = useState(false)
  const [draftBio, setDraftBio] = useState(bio)
  const [error, setError] = useState('')
  const textareaRef = useRef(null)

  useEffect(() => {
    setDraftBio(bio)
    setEditing(false)
    setError('')
  }, [bio])

  useEffect(() => {
    if (editRequestKey > 0) {
      setDraftBio(bio)
      setError('')
      setEditing(true)
      window.setTimeout(() => textareaRef.current?.focus(), 20)
    }
  }, [editRequestKey, bio])

  function handleSave(e) {
    e.preventDefault()
    const trimmed = String(draftBio || '').trim()
    if (trimmed.length > PROFILE_LIMITS.bioMax) {
      setError(`Bio must be ${PROFILE_LIMITS.bioMax} characters or fewer.`)
      return
    }
    onSaveBio?.(trimmed)
    setEditing(false)
    setError('')
  }

  const isEmpty = !String(bio || '').trim()

  return (
    <section
      className={'ppr-card ppr-bio-card' + (isEmpty && !editing ? ' is-empty' : '')}
      aria-labelledby="ppr-bio-heading"
    >
      <div className="ppr-card-head is-compact">
        <div className="ppr-head-left">
          <span className="ppr-head-icon" aria-hidden="true">
            <PenLine size={17} strokeWidth={2} />
          </span>
          <h2 id="ppr-bio-heading">Professional bio</h2>
        </div>

        {!editing && (
          isEmpty ? (
            <button
              type="button"
              className="ppr-btn-primary ppr-btn-sm"
              onClick={() => {
                setDraftBio('')
                setEditing(true)
                window.setTimeout(() => textareaRef.current?.focus(), 20)
              }}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Add bio</span>
            </button>
          ) : (
            <button
              type="button"
              className="ppr-btn-outline ppr-btn-sm"
              onClick={() => {
                setDraftBio(bio)
                setError('')
                setEditing(true)
                window.setTimeout(() => textareaRef.current?.focus(), 20)
              }}
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit bio</span>
            </button>
          )
        )}
      </div>

      {editing ? (
        <form className="ppr-bio-form" onSubmit={handleSave} noValidate>
          <div className="ppr-label-row">
            <label htmlFor="ppr-inline-bio" className="ppr-bio-lbl">
              Expertise &amp; service approach
            </label>
            <small className="ppr-char-count tabular-nums">
              {draftBio.length} / {PROFILE_LIMITS.bioMax}
            </small>
          </div>
          <textarea
            id="ppr-inline-bio"
            ref={textareaRef}
            rows={3}
            className={'ppr-input ppr-textarea' + (error ? ' is-invalid' : '')}
            value={draftBio}
            maxLength={PROFILE_LIMITS.bioMax}
            placeholder="Introduce yourself and highlight your experience."
            onChange={(e) => {
              setDraftBio(e.target.value)
              if (error) setError('')
            }}
          />
          {error && (
            <small className="ppr-field-err" role="alert">
              {error}
            </small>
          )}
          <div className="ppr-form-actions">
            <button
              type="button"
              className="ppr-btn-outline ppr-btn-sm"
              onClick={() => {
                setDraftBio(bio)
                setError('')
                setEditing(false)
              }}
            >
              Cancel
            </button>
            <button type="submit" className="ppr-btn-primary ppr-btn-sm">
              Save bio
            </button>
          </div>
        </form>
      ) : isEmpty ? (
        <p className="ppr-bio-empty-copy">
          Introduce yourself and highlight your experience.
        </p>
      ) : (
        <p className="ppr-bio-text">{bio}</p>
      )}
    </section>
  )
}

export function EditProfileDrawer({
  open,
  draft,
  isDirty,
  validation,
  onFieldChange,
  onCancel,
  onSave,
}) {
  const titleId = useId()
  const nameRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => nameRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onCancel])

  if (!open) return null

  function handleSubmit(e) {
    e.preventDefault()
    if (!isDirty || !validation.valid) return
    onSave()
  }

  return (
    <div className="ppr-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="ppr-drawer-backdrop"
        aria-label="Close edit profile drawer"
        onClick={onCancel}
      />
      <aside className="ppr-drawer-panel">
        <header className="ppr-drawer-head">
          <div>
            <h2 id={titleId}>Edit profile</h2>
            <p>Update your personal details and professional bio.</p>
          </div>
          <button
            type="button"
            className="ppr-drawer-close"
            aria-label="Close"
            onClick={onCancel}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <form className="ppr-drawer-form" onSubmit={handleSubmit} noValidate>
          <div className="ppr-drawer-body">
            <label className="ppr-field">
              <span>Display name</span>
              <input
                ref={nameRef}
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

            <label className="ppr-field">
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

            <label className="ppr-field">
              <div className="ppr-label-row">
                <span>Professional bio</span>
                <small className="ppr-char-count tabular-nums">
                  {draft.bio.length} / {PROFILE_LIMITS.bioMax}
                </small>
              </div>
              <textarea
                rows={4}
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

            <div className="ppr-local-note" role="note">
              <Info size={14} aria-hidden="true" />
              <span>Changes are saved locally in this browser prototype. Use sample details only.</span>
            </div>
          </div>

          <footer className="ppr-drawer-foot">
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
          </footer>
        </form>
      </aside>
    </div>
  )
}
