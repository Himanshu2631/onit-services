import { useState } from 'react'
import { ArrowRight, Calendar, ChevronDown, Package, RotateCcw, ShieldCheck } from 'lucide-react'
import { runStandaloneWarrantyCheck, toLocalIsoDate } from '../../../utils/oemWarranty'
import WarrantyCheckResult from './WarrantyCheckResult'

export default function WarrantyChecker({ models = [] }) {
  const todayIso = toLocalIsoDate(new Date())
  const [productId, setProductId] = useState(models[0]?.id || '')
  const [purchaseDate, setPurchaseDate] = useState('')
  const [requestDate, setRequestDate] = useState(todayIso)
  const [outcome, setOutcome] = useState(null)
  const [errors, setErrors] = useState({})
  const [mobileOpen, setMobileOpen] = useState(false)

  const selectedProduct = models.find((m) => m.id === productId) || models[0] || null

  function clearResult() {
    if (outcome) setOutcome(null)
    if (Object.keys(errors).length) setErrors({})
  }

  function handleCheck(e) {
    e.preventDefault()
    const check = runStandaloneWarrantyCheck({
      product: selectedProduct,
      purchaseDate,
      requestDate,
    })
    setErrors(check.fieldError || {})
    setOutcome(check.result || null)
  }

  function handleReset() {
    setPurchaseDate('')
    setRequestDate(todayIso)
    setOutcome(null)
    setErrors({})
  }

  return (
    <section className="owm-checker-panel" aria-labelledby="owm-checker-heading">
      <svg
        className="owm-checker-arcs"
        viewBox="0 0 320 200"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="290" cy="14" r="95" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="14" r="145" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="owm-checker-head">
        <div>
          <span className="owm-checker-eyebrow">
            <ShieldCheck size={13} aria-hidden="true" />
            <span>READ-ONLY CHECK</span>
          </span>
          <h2 id="owm-checker-heading">Check product warranty</h2>
          <p>Select a product and enter purchase details to check warranty eligibility.</p>
        </div>

        <button
          type="button"
          className="owm-mob-toggle"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          <span>{mobileOpen ? 'Hide checker' : 'Open checker'}</span>
          <ChevronDown
            size={15}
            className={mobileOpen ? 'is-rotated' : ''}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className={'owm-checker-body' + (mobileOpen ? ' is-open' : '')}>
        <form className="owm-checker-form" onSubmit={handleCheck} noValidate>
          <label className="owm-c-field">
            <span>
              <Package size={12} aria-hidden="true" />
              Product model
            </span>
            <select
              className={'owm-c-input' + (errors.product ? ' is-invalid' : '')}
              value={selectedProduct?.id || ''}
              onChange={(e) => {
                setProductId(e.target.value)
                clearResult()
              }}
            >
              {models.length === 0 && <option value="">No active models</option>}
              {models.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku ? `${p.name} — ${p.sku}` : p.name}
                </option>
              ))}
            </select>
            {errors.product && <small className="owm-c-err">{errors.product}</small>}
          </label>

          <label className="owm-c-field">
            <span>
              <Calendar size={12} aria-hidden="true" />
              Purchase date
            </span>
            <input
              type="date"
              className={'owm-c-input' + (errors.purchaseDate ? ' is-invalid' : '')}
              value={purchaseDate}
              onChange={(e) => {
                setPurchaseDate(e.target.value)
                clearResult()
              }}
            />
            {errors.purchaseDate && <small className="owm-c-err">{errors.purchaseDate}</small>}
          </label>

          <label className="owm-c-field">
            <span>
              <Calendar size={12} aria-hidden="true" />
              Service request date
            </span>
            <input
              type="date"
              className={'owm-c-input' + (errors.requestDate ? ' is-invalid' : '')}
              value={requestDate}
              onChange={(e) => {
                setRequestDate(e.target.value)
                clearResult()
              }}
            />
            {errors.requestDate && <small className="owm-c-err">{errors.requestDate}</small>}
          </label>

          <div className="owm-c-actions">
            <button type="submit" className="owm-check-btn">
              <span>Check warranty</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
            {(outcome || purchaseDate) && (
              <button
                type="button"
                className="owm-reset-btn"
                onClick={handleReset}
                aria-label="Reset warranty check"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </form>

        {outcome && <WarrantyCheckResult result={outcome} />}

        <p className="owm-checker-note">
          Checks are read-only and never alter historical ticket records or create warranty claims.
        </p>
      </div>
    </section>
  )
}
