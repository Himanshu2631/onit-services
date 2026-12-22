import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Info, ShieldCheck, X } from 'lucide-react'
import {
  getProductCategoryName,
  validateProductDraft,
  WARRANTY_SHORTCUTS,
} from '../../../utils/oemProducts'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function ProductFormDrawer({
  open,
  editingProduct = null,
  existingProducts = [],
  allowedCategories = [],
  onClose,
  onSave,
}) {
  const titleId = useId()
  const closeRef = useRef(null)
  const submitLockRef = useRef(false)
  const isEdit = Boolean(editingProduct)

  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [serviceId, setServiceId] = useState(allowedCategories[0] || 'ac-services')
  const [warrantyMonths, setWarrantyMonths] = useState(12)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return undefined
    setName(editingProduct?.name || '')
    setSku(editingProduct?.sku || '')
    setServiceId(editingProduct?.serviceId || allowedCategories[0] || 'ac-services')
    setWarrantyMonths(editingProduct?.warrantyMonths ?? 12)
    setErrors({})
    submitLockRef.current = false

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingProduct?.id])

  if (!open) return null

  function handleSubmit(e) {
    e.preventDefault()
    if (submitLockRef.current) return
    const check = validateProductDraft(
      { name, sku, serviceId, warrantyMonths },
      {
        existingProducts,
        editingId: editingProduct?.id || '',
        allowedCategories,
      },
    )
    if (!check.valid) {
      setErrors(check.errors)
      return
    }
    submitLockRef.current = true
    onSave(check.normalized, editingProduct?.id || '')
    onClose()
  }

  const previewName = name.trim() || 'Product name preview'
  const previewSku = sku.trim().toUpperCase() || 'MODEL-SKU'

  return (
    <div className="opr-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="opr-drawer-backdrop"
        aria-label="Close product form"
        onClick={onClose}
      />
      <aside className="opr-drawer-panel is-narrow">
        <header className="opr-drawer-head">
          <div>
            <h2 id={titleId}>{isEdit ? 'Edit product model' : 'Add product model'}</h2>
            <p className="opr-drawer-sub">
              {isEdit
                ? 'Update product identity or configured warranty duration.'
                : 'Register a product model and configure its warranty details.'}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="opr-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <form className="opr-form-wrap" onSubmit={handleSubmit} noValidate>
          <div className="opr-drawer-body">
            {/* Live Preview */}
            <div className="opr-live-preview">
              <span className="opr-preview-art" aria-hidden="true">
                <ServiceThumbnail
                  serviceId={serviceId}
                  size={44}
                  className="opr-stage-img"
                  fallbackClassName="opr-stage-fallback"
                />
              </span>
              <div className="min-w-0">
                <span className="opr-card-cat">{getProductCategoryName(serviceId)}</span>
                <strong>{previewName}</strong>
                <small className="tabular-nums">
                  {previewSku} · <ShieldCheck size={11} aria-hidden="true" />{' '}
                  {Number(warrantyMonths) > 0 ? `${warrantyMonths} mo` : 'No policy'}
                </small>
              </div>
            </div>

            {isEdit && (
              <div className="opr-info-note" role="note">
                <Info size={14} aria-hidden="true" />
                <span>
                  Existing service tickets retain the product details recorded when they were
                  created.
                </span>
              </div>
            )}

            <label className="opr-field">
              <span>Product name</span>
              <input
                type="text"
                className={'opr-input' + (errors.name ? ' is-invalid' : '')}
                placeholder="Breezeline Split AC 1.5T Inverter"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setErrors((prev) => ({ ...prev, name: '' }))
                }}
              />
              {errors.name && <small className="opr-err">{errors.name}</small>}
            </label>

            <label className="opr-field">
              <span>Model / SKU</span>
              <input
                type="text"
                className={'opr-input tabular-nums' + (errors.sku ? ' is-invalid' : '')}
                placeholder="BL-AC15-INV"
                value={sku}
                onChange={(e) => {
                  setSku(e.target.value)
                  setErrors((prev) => ({ ...prev, sku: '' }))
                }}
              />
              {errors.sku && <small className="opr-err">{errors.sku}</small>}
            </label>

            <label className="opr-field">
              <span>Product category</span>
              <select
                className={'opr-input' + (errors.serviceId ? ' is-invalid' : '')}
                disabled={isEdit}
                value={serviceId}
                onChange={(e) => {
                  setServiceId(e.target.value)
                  setErrors((prev) => ({ ...prev, serviceId: '' }))
                }}
              >
                {allowedCategories.map((cid) => (
                  <option key={cid} value={cid}>
                    {getProductCategoryName(cid)}
                  </option>
                ))}
              </select>
              {errors.serviceId && <small className="opr-err">{errors.serviceId}</small>}
            </label>

            <div className="opr-field">
              <label htmlFor="opr-wty-input">Warranty duration (months)</label>
              <input
                id="opr-wty-input"
                type="number"
                min="0"
                step="1"
                className={'opr-input tabular-nums' + (errors.warrantyMonths ? ' is-invalid' : '')}
                value={warrantyMonths}
                onChange={(e) => {
                  setWarrantyMonths(e.target.value)
                  setErrors((prev) => ({ ...prev, warrantyMonths: '' }))
                }}
              />
              <div className="opr-shortcuts">
                {WARRANTY_SHORTCUTS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={'opr-shortcut' + (Number(warrantyMonths) === m ? ' is-active' : '')}
                    onClick={() => setWarrantyMonths(m)}
                  >
                    {m} months
                  </button>
                ))}
              </div>
              {errors.warrantyMonths && <small className="opr-err">{errors.warrantyMonths}</small>}
            </div>
          </div>

          <footer className="opr-drawer-foot">
            <button type="button" className="opr-btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="opr-btn-primary">
              <span>{isEdit ? 'Save changes' : 'Add product'}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </footer>
        </form>
      </aside>
    </div>
  )
}
