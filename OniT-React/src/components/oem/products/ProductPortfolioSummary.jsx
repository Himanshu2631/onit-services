import { Link } from 'react-router-dom'
import { Boxes, CircleCheck, ClipboardList, Package } from 'lucide-react'

export default function ProductPortfolioSummary({ summary }) {
  return (
    <section className="opr-summary-strip" aria-label="Product portfolio summary">
      <div className="opr-sum-col">
        <span className="opr-sum-icon" aria-hidden="true">
          <Package size={18} strokeWidth={2} />
        </span>
        <div>
          <strong className="tabular-nums">{summary.productModels}</strong>
          <span>Product models</span>
        </div>
      </div>

      <div className="opr-sum-col">
        <span className="opr-sum-icon" aria-hidden="true">
          <Boxes size={18} strokeWidth={2} />
        </span>
        <div>
          <strong className="tabular-nums">{summary.registeredUnits}</strong>
          <span>Registered units</span>
        </div>
      </div>

      <Link to="/oem/tickets?status=active" className="opr-sum-col is-link">
        <span className="opr-sum-icon" aria-hidden="true">
          <ClipboardList size={18} strokeWidth={2} />
        </span>
        <div>
          <strong className="tabular-nums">{summary.openTickets}</strong>
          <span>Open tickets</span>
        </div>
      </Link>

      <Link to="/oem/tickets?status=completed" className="opr-sum-col is-link">
        <span className="opr-sum-icon" aria-hidden="true">
          <CircleCheck size={18} strokeWidth={2} />
        </span>
        <div>
          <strong className="tabular-nums">{summary.completedTickets}</strong>
          <span>Completed tickets</span>
        </div>
      </Link>
    </section>
  )
}
