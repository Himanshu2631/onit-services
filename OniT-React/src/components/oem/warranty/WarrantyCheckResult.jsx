import { Clock, ShieldCheck, ShieldOff } from 'lucide-react'
import { formatWarrantyDate } from '../../../utils/oemWarranty'

export default function WarrantyCheckResult({ result }) {
  if (!result) return null

  const isIn = result.status === 'in_warranty'
  const isOut = result.status === 'out_of_warranty'
  const tone = isIn ? 'is-in' : isOut ? 'is-out' : 'is-pending'
  const Icon = isIn ? ShieldCheck : isOut ? ShieldOff : Clock
  const heading = isIn
    ? 'In warranty'
    : isOut
      ? 'Outside warranty coverage'
      : 'Warranty verification required'

  return (
    <div className={`owm-result-panel ${tone}`} role="status" aria-live="polite">
      <div className="owm-result-top">
        <span className="owm-result-icon" aria-hidden="true">
          <Icon size={20} />
        </span>
        <div>
          <strong>{heading}</strong>
          <p>{result.reason}</p>
        </div>
      </div>

      {result.productName && (
        <dl className="owm-result-meta">
          <div>
            <dt>Product</dt>
            <dd>
              {result.productName} {result.productSku ? `(${result.productSku})` : ''}
            </dd>
          </div>
          <div>
            <dt>Duration</dt>
            <dd className="tabular-nums">{result.warrantyMonths} months</dd>
          </div>
          <div>
            <dt>Purchase date</dt>
            <dd className="tabular-nums">{formatWarrantyDate(result.purchaseDate)}</dd>
          </div>
          <div>
            <dt>Request date</dt>
            <dd className="tabular-nums">{formatWarrantyDate(result.requestDate)}</dd>
          </div>
          {result.expiresAt && (
            <div>
              <dt>Expiry date</dt>
              <dd className="tabular-nums">{formatWarrantyDate(result.expiresAt)}</dd>
            </div>
          )}
          {result.remainingLabel && (
            <div>
              <dt>Remaining</dt>
              <dd className="tabular-nums">{result.remainingLabel}</dd>
            </div>
          )}
        </dl>
      )}

      {isIn && (
        <small className="owm-result-disclaimer">
          Subject to inspection and applicable warranty conditions.
        </small>
      )}
    </div>
  )
}
