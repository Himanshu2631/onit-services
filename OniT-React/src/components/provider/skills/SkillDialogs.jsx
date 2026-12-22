import { useEffect, useId, useRef, useState } from 'react'
import { Check, Plus, Star, X } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export function AddSkillModal({ skill, onCancel, onConfirm }) {
  const titleId = useId()
  const cancelRef = useRef(null)

  useEffect(() => {
    if (!skill) return undefined
    window.setTimeout(() => cancelRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [skill, onCancel])

  if (!skill) return null

  return (
    <div className="psk-modal-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="psk-backdrop" aria-label="Cancel" onClick={onCancel} />
      <div className="psk-modal-card">
        <div className="psk-modal-art" aria-hidden="true">
          <span className="psk-thumb-box is-lg">
            <ServiceThumbnail
              serviceId={skill.id}
              size={64}
              className="psk-thumb-img"
              fallbackClassName="psk-thumb-fallback"
            />
          </span>
        </div>

        <h2 id={titleId}>Add {skill.name}?</h2>

        {skill.taskNames?.length > 0 && (
          <div className="psk-modal-tasks">
            <span>This category includes</span>
            <ul>
              {skill.taskNames.map((t) => (
                <li key={t}>
                  <Check size={14} aria-hidden="true" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="psk-modal-note">
          Add this skill only if you are trained to perform these services.
        </p>

        <div className="psk-modal-actions">
          <button ref={cancelRef} type="button" className="psk-btn-outline" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="psk-btn-primary" onClick={() => onConfirm(skill)}>
            <Plus size={15} aria-hidden="true" />
            <span>Add skill</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export function RemoveSkillDialog({
  skill,
  otherSelected = [],
  onKeep,
  onConfirmRemove,
}) {
  const titleId = useId()
  const keepRef = useRef(null)
  const [replacementId, setReplacementId] = useState('')

  useEffect(() => {
    setReplacementId(otherSelected[0]?.id || '')
  }, [skill?.id, otherSelected])

  useEffect(() => {
    if (!skill) return undefined
    window.setTimeout(() => keepRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onKeep()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [skill, onKeep])

  if (!skill) return null

  const isOnlySkill = otherSelected.length === 0
  const needsNewPrimary = skill.isPrimary && !isOnlySkill

  return (
    <div className="psk-modal-layer" role="alertdialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="psk-backdrop" aria-label="Keep skill" onClick={onKeep} />
      <div className="psk-modal-card">
        <h2 id={titleId}>
          {isOnlySkill ? 'Keep at least one skill' : `Remove ${skill.name}?`}
        </h2>

        <p className="psk-modal-note">
          {isOnlySkill
            ? `You must keep at least one service skill on your profile. Add another skill before removing ${skill.name}.`
            : `Removing this skill may affect your eligibility for future ${skill.name} requests. Your existing jobs will remain unchanged.`}
        </p>

        {needsNewPrimary && (
          <label className="psk-pick-primary">
            <span>Choose a new primary skill</span>
            <select
              value={replacementId}
              onChange={(e) => setReplacementId(e.target.value)}
            >
              {otherSelected.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="psk-modal-actions">
          <button ref={keepRef} type="button" className="psk-btn-outline" onClick={onKeep}>
            {isOnlySkill ? 'OK, keep skill' : 'Keep skill'}
          </button>
          {!isOnlySkill && (
            <button
              type="button"
              className="psk-btn-danger"
              onClick={() => onConfirmRemove(skill, needsNewPrimary ? replacementId : '')}
            >
              Remove skill
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function SkillDetailsDrawer({
  skill,
  onClose,
  onAddPrompt,
  onMakePrimary,
}) {
  const titleId = useId()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!skill) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [skill, onClose])

  if (!skill) return null

  return (
    <div className="psk-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="psk-backdrop" aria-label="Close" onClick={onClose} />
      <aside className="psk-drawer-panel">
        <header className="psk-drawer-head">
          <div className="psk-drawer-id">
            <span className="psk-thumb-box is-sm" aria-hidden="true">
              <ServiceThumbnail
                serviceId={skill.id}
                size={46}
                className="psk-thumb-img"
                fallbackClassName="psk-thumb-fallback"
              />
            </span>
            <div>
              <h2 id={titleId}>{skill.name}</h2>
              <p>{skill.isPrimary ? 'Primary skill' : skill.isSelected ? 'Added to your profile' : 'Available category'}</p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="psk-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="psk-drawer-body">
          <p className="psk-drawer-desc">{skill.description}</p>

          <section className="psk-drawer-card">
            <h3>Included services</h3>
            <ul className="psk-task-list">
              {(skill.tasks || []).map((task) => (
                <li key={task.id}>
                  <span>{task.name}</span>
                  <strong className="tabular-nums">₹{task.price}</strong>
                </li>
              ))}
            </ul>
            <small>Prices shown are standard catalogue visit/task reference rates.</small>
          </section>
        </div>

        <footer className="psk-drawer-foot">
          <button type="button" className="psk-btn-outline" onClick={onClose}>
            Close
          </button>
          {!skill.isSelected ? (
            <button
              type="button"
              className="psk-btn-primary"
              onClick={() => {
                onClose()
                onAddPrompt(skill)
              }}
            >
              <Plus size={15} aria-hidden="true" />
              <span>Add skill</span>
            </button>
          ) : !skill.isPrimary ? (
            <button
              type="button"
              className="psk-btn-primary"
              onClick={() => {
                onMakePrimary(skill)
                onClose()
              }}
            >
              <Star size={14} aria-hidden="true" />
              <span>Make primary</span>
            </button>
          ) : null}
        </footer>
      </aside>
    </div>
  )
}
