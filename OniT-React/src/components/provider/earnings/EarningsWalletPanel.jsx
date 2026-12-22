import { CheckCircle2, Clock, Eye, EyeOff, Wallet } from 'lucide-react'
import { formatInr } from '../../../utils/providerEarnings'

export default function EarningsWalletPanel({
  totals,
  rangeDays,
  hideAmounts,
  onTogglePrivacy,
}) {
  return (
    <section className="pea-wallet" aria-label="Total earnings wallet">
      <svg className="pea-wallet-arcs" viewBox="0 0 360 220" fill="none" aria-hidden="true">
        <circle cx="310" cy="40" r="120" stroke="rgba(101, 224, 204, 0.09)" strokeWidth="1.5" />
        <circle cx="310" cy="40" r="175" stroke="rgba(101, 224, 204, 0.05)" strokeWidth="1" />
      </svg>

      <div className="pea-wallet-inner">
        <div className="pea-wallet-top">
          <div className="pea-wallet-label">
            <Wallet size={17} aria-hidden="true" />
            <span>Total earnings</span>
          </div>

          <button
            type="button"
            className="pea-eye-btn"
            aria-label={hideAmounts ? 'Show amounts' : 'Hide amounts'}
            aria-pressed={hideAmounts}
            onClick={onTogglePrivacy}
          >
            {hideAmounts ? <Eye size={17} aria-hidden="true" /> : <EyeOff size={17} aria-hidden="true" />}
          </button>
        </div>

        <div className="pea-wallet-main">
          <strong className="tabular-nums">{formatInr(totals.totalAmount, hideAmounts)}</strong>
          <span>Last {rangeDays} days</span>
        </div>

        <div className="pea-wallet-divider" />

        <div className="pea-wallet-split">
          <div className="pea-ws-item">
            <span className="pea-ws-lbl">
              <CheckCircle2 size={14} className="is-mint" aria-hidden="true" />
              Payment received
            </span>
            <strong className="tabular-nums">{formatInr(totals.settledAmount, hideAmounts)}</strong>
          </div>

          <div className="pea-ws-item">
            <span className="pea-ws-lbl">
              <Clock size={14} className="is-amber" aria-hidden="true" />
              Pending payment
            </span>
            <strong className="tabular-nums">{formatInr(totals.pendingAmount, hideAmounts)}</strong>
          </div>
        </div>

        {totals.totalAmount > 0 && (
          <div className="pea-dist-wrap">
            <div
              className="pea-dist-bar"
              role="img"
              aria-label={`${totals.settledPct}% received, ${totals.pendingPct}% pending`}
            >
              {totals.settledPct > 0 && (
                <span className="is-settled" style={{ width: `${totals.settledPct}%` }} />
              )}
              {totals.pendingPct > 0 && (
                <span className="is-pending" style={{ width: `${totals.pendingPct}%` }} />
              )}
            </div>
            <div className="pea-dist-meta tabular-nums">
              <span>{totals.settledPct}% settled</span>
              <span>{totals.pendingPct}% pending</span>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
