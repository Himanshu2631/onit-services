import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FlaskConical, Info, X } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { formatInr } from '../../../utils/providerEarnings'

export default function PaymentDetailsDrawer({
  record,
  hideAmounts,
  onClose,
  onOpenJob,
  onSimulateSettle,
}) {
  const titleId = useId()
  const closeRef = useRef(null)
  const [confirmSettle, setConfirmSettle] = useState(false)

  useEffect(() => {
    setConfirmSettle(false)
  }, [record?.id])

  useEffect(() => {
    if (!record) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (confirmSettle) setConfirmSettle(false)
        else onClose()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [record, confirmSettle, onClose])

  if (!record) return null

  return (
    <div className="pea-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="pea-drawer-backdrop"
        aria-label="Close payment details"
        onClick={onClose}
      />

      <aside className="pea-drawer-panel">
        <header className="pea-drawer-head">
          <div>
            <h2 id={titleId}>Payment details</h2>
            <p className="tabular-nums">#{record.jobRef}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="pea-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="pea-drawer-body">
          {/* Identity */}
          <div className="pea-d-hero">
            <span className="pea-thumb is-lg" aria-hidden="true">
              <ServiceThumbnail
                serviceId={record.serviceId}
                size={46}
                className="pea-thumb-img"
                fallbackClassName="pea-thumb-fallback"
              />
            </span>
            <div className="min-w-0">
              <strong>{record.serviceName}</strong>
              <small className="tabular-nums">
                #{record.jobRef}
                {record.dateText ? ` · ${record.dateText}` : ''}
              </small>
              <span className={`pea-status-pill is-${record.status}`}>{record.statusLabel}</span>
            </div>
          </div>

          {/* Receipt-style breakdown */}
          <section className="pea-d-card">
            <h3>Earnings breakdown</h3>
            <dl className="pea-receipt">
              <div>
                <dt>Customer charge</dt>
                <dd className="tabular-nums">{formatInr(record.grossAmount, hideAmounts)}</dd>
              </div>
              <div>
                <dt>Sample calculation difference</dt>
                <dd className="tabular-nums">− {formatInr(record.calcDiff, hideAmounts)}</dd>
              </div>
              <div className="is-total">
                <dt>Your earnings</dt>
                <dd className="tabular-nums">{formatInr(record.payoutAmount, hideAmounts)}</dd>
              </div>
            </dl>
            <p className="pea-receipt-note">
              <Info size={14} aria-hidden="true" />
              <span>
                These amounts illustrate the prototype&apos;s earnings calculation. Actual payment
                terms may differ.
              </span>
            </p>
          </section>

          {/* Settlement Information */}
          <section className="pea-d-card">
            <h3>Payment information</h3>
            <dl className="pea-meta-dl">
              <div>
                <dt>Settlement status</dt>
                <dd>{record.statusLabel}</dd>
              </div>
              <div>
                <dt>Entry reference</dt>
                <dd className="tabular-nums">{record.id}</dd>
              </div>
              {record.settledDateText && (
                <div>
                  <dt>Settled on</dt>
                  <dd className="tabular-nums">{record.settledDateText}</dd>
                </div>
              )}
            </dl>
          </section>

          {/* Contextual Links */}
          <div className="pea-d-links">
            {record.job && onOpenJob && (
              <button
                type="button"
                className="pea-btn-outline"
                onClick={() => {
                  onClose()
                  onOpenJob(record.job.id)
                }}
              >
                <span>View job details</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
            <Link to="/provider/support" className="pea-btn-outline">
              <span>Get payment help</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {/* Isolated Demo Controls for settlement simulation */}
          {record.status === 'pending' && (
            <section className="pea-demo-box" aria-label="Demo controls">
              <div className="pea-demo-head">
                <FlaskConical size={15} aria-hidden="true" />
                <strong>Demo controls</strong>
              </div>
              <p>
                Service professionals cannot settle their own payouts. Use this simulation control
                only to test the prototype settlement state.
              </p>
              {!confirmSettle ? (
                <button
                  type="button"
                  className="pea-btn-demo"
                  onClick={() => setConfirmSettle(true)}
                >
                  Simulate payout settlement
                </button>
              ) : (
                <div className="pea-confirm-inline">
                  <span>Mark #{record.jobRef} as received in this demo?</span>
                  <div>
                    <button
                      type="button"
                      className="pea-btn-outline"
                      onClick={() => setConfirmSettle(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="pea-btn-primary"
                      onClick={() => {
                        onSimulateSettle(record)
                        setConfirmSettle(false)
                      }}
                    >
                      Confirm settlement
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </aside>
    </div>
  )
}
