import { Link } from 'react-router-dom'
import { ArrowRight, Clock, Eye, EyeOff, Wallet } from 'lucide-react'
import { formatInr } from '../../../utils/providerOverview'

export default function OverviewWalletCard({
  earningsSnapshot,
  pendingAmount = 0,
  hideAmounts = false,
  onTogglePrivacy,
}) {
  return (
    <section className="pov-card pov-wallet-card" aria-labelledby="pov-earn-heading">
      <div className="pov-wallet-head">
        <h2 id="pov-earn-heading">
          <Wallet size={17} aria-hidden="true" />
          <span>Your earnings</span>
        </h2>

        <button
          type="button"
          className="pov-eye-btn"
          aria-label={hideAmounts ? 'Show monetary values' : 'Hide monetary values'}
          aria-pressed={hideAmounts}
          onClick={onTogglePrivacy}
        >
          {hideAmounts ? <Eye size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}
        </button>
      </div>

      <div className="pov-wallet-main">
        <strong className="tabular-nums">
          {formatInr(earningsSnapshot.thisWeek, hideAmounts)}
        </strong>
        <span>This week&apos;s earnings (demo)</span>
      </div>

      <dl className="pov-wallet-split">
        <div>
          <dt>Today&apos;s earnings</dt>
          <dd className="tabular-nums">{formatInr(earningsSnapshot.today, hideAmounts)}</dd>
        </div>
        <div>
          <dt>
            <Clock size={12} className="is-amber" aria-hidden="true" />
            Pending payment
          </dt>
          <dd className={pendingAmount > 0 ? 'is-amber tabular-nums' : 'tabular-nums'}>
            {formatInr(pendingAmount, hideAmounts)}
          </dd>
        </div>
      </dl>

      <Link to="/provider/earnings" className="pov-link-cta">
        <span>View earnings</span>
        <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  )
}
