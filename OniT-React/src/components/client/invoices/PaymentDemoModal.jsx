import { useEffect, useId, useState } from 'react'
import { ArrowRight, CheckCircle2, CreditCard, Landmark, Smartphone, X } from 'lucide-react'
import { formatInrExact } from '../../../utils/corporateInvoices'

const DEMO_METHODS = [
  { id: 'upi', label: 'UPI', hint: 'Instant demonstration', Icon: Smartphone },
  { id: 'card', label: 'Debit or credit card', hint: 'No card details collected', Icon: CreditCard },
  { id: 'netbanking', label: 'Net banking', hint: 'Simulated bank checkout', Icon: Landmark },
]

export default function PaymentDemoModal({ invoice, companyName, onClose }) {
  const titleId = useId()
  const [method, setMethod] = useState('upi')
  const [confirmed, setConfirmed] = useState(false)

  useEffect(() => {
    setMethod('upi')
    setConfirmed(false)
  }, [invoice?.id])

  useEffect(() => {
    if (!invoice) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [invoice, onClose])

  if (!invoice) return null

  return (
    <div className="civ-modal-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="civ-drawer-backdrop"
        aria-label="Close payment preview"
        onClick={onClose}
      />
      <div className="civ-modal-panel">
        <header className="civ-modal-head">
          <div>
            <span className="civ-modal-tag">PROTOTYPE ONLY</span>
            <h2 id={titleId} className="civ-drawer-title">
              {confirmed ? 'Payment simulation complete' : 'Preview payment'}
            </h2>
          </div>
          <button type="button" className="civ-drawer-close" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {confirmed ? (
          <div className="civ-modal-body civ-demo-success" role="status" aria-live="polite">
            <span className="civ-demo-check" aria-hidden="true">
              <CheckCircle2 size={36} />
            </span>
            <h3>Payment simulation successful.</h3>
            <p>No real money has been transferred.</p>
            <small>
              This isolated demonstration does not modify invoice balances, payment records or
              reports.
            </small>
            <button type="button" className="civ-btn-primary mt-2" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <div className="civ-modal-body">
            {/* Step 1: Review Payment */}
            <div className="civ-demo-review">
              <div>
                <span>Invoice</span>
                <strong className="tabular-nums">{invoice.refLabel}</strong>
              </div>
              <div>
                <span>Company</span>
                <strong>{companyName || 'Corporate Client'}</strong>
              </div>
              <div>
                <span>Service</span>
                <strong>{invoice.serviceName || 'Corporate service'}</strong>
              </div>
              <div>
                <span>Outstanding amount</span>
                <strong className="civ-demo-amt tabular-nums">
                  {formatInrExact(invoice.balanceAmount)}
                </strong>
              </div>
            </div>

            {/* Step 2: Select Demo Method */}
            <div className="civ-demo-methods">
              <span className="civ-doc-label">Select demo payment method</span>
              <div className="civ-method-list" role="radiogroup" aria-label="Demo payment method">
                {DEMO_METHODS.map(({ id, label, hint, Icon }) => {
                  const selected = method === id
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={'civ-method-card' + (selected ? ' is-selected' : '')}
                      onClick={() => setMethod(id)}
                    >
                      <span className="civ-method-icon" aria-hidden="true">
                        <Icon size={18} />
                      </span>
                      <span className="min-w-0 text-left">
                        <strong>{label}</strong>
                        <small>{hint}</small>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <p className="civ-demo-note">
              No card numbers, UPI PINs, OTPs or bank credentials are collected.
            </p>

            <footer className="civ-modal-foot">
              <button type="button" className="civ-btn-outline" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="civ-btn-primary"
                onClick={() => setConfirmed(true)}
              >
                <span>Simulate payment</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </footer>
          </div>
        )}
      </div>
    </div>
  )
}
