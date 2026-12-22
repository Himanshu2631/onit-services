import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ClipboardList,
  Clock,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { formatDurationHm } from '../../../utils/oemOverview'

export default function OEMOverviewMetrics({ kpis }) {
  const avgTat = kpis.avgTatHours !== null ? formatDurationHm(kpis.avgTatHours) : '—'

  return (
    <section className="oo-kpi-grid" aria-label="Key operational metrics">
      <Link to="/oem/tickets?status=active" className="oo-kpi-card is-active">
        <div className="oo-kpi-top">
          <span className="oo-kpi-label">Active service tickets</span>
          <span className="oo-kpi-icon" aria-hidden="true">
            <ClipboardList size={18} strokeWidth={2} />
          </span>
        </div>
        <strong className="oo-kpi-val tabular-nums">{kpis.active}</strong>
        <span className="oo-kpi-foot is-action">
          <span>View tickets</span>
          <ArrowRight size={13} className="oo-cta-arrow" aria-hidden="true" />
        </span>
      </Link>

      <Link to="/oem/warranty" className="oo-kpi-card is-warranty">
        <div className="oo-kpi-top">
          <span className="oo-kpi-label">In-warranty calls</span>
          <span className="oo-kpi-icon" aria-hidden="true">
            <ShieldCheck size={18} strokeWidth={2} />
          </span>
        </div>
        <strong className="oo-kpi-val tabular-nums">{kpis.warrantyCalls}</strong>
        <span className="oo-kpi-foot tabular-nums">
          {kpis.warrantyCalls} of {kpis.total} total calls
        </span>
      </Link>

      <Link to="/oem/tat" className="oo-kpi-card is-tat">
        <div className="oo-kpi-top">
          <span className="oo-kpi-label">Average turnaround time</span>
          <span className="oo-kpi-icon" aria-hidden="true">
            <Clock size={18} strokeWidth={2} />
          </span>
        </div>
        <strong className="oo-kpi-val tabular-nums">{avgTat}</strong>
        <span className="oo-kpi-foot">Based on completed tickets</span>
      </Link>

      <Link to="/oem/tat?filter=overdue" className="oo-kpi-card is-overdue">
        <div className="oo-kpi-top">
          <span className="oo-kpi-label">Overdue tickets</span>
          <span className="oo-kpi-icon" aria-hidden="true">
            <TriangleAlert size={18} strokeWidth={2} />
          </span>
        </div>
        <strong className="oo-kpi-val tabular-nums">{kpis.overdue}</strong>
        <span className="oo-kpi-foot is-action">
          <span>Review delays</span>
          <ArrowRight size={13} className="oo-cta-arrow" aria-hidden="true" />
        </span>
      </Link>
    </section>
  )
}
