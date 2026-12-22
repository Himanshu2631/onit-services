import { Link } from 'react-router-dom'
import { ArrowRight, Lightbulb } from 'lucide-react'

export default function ReportInsights({ insights = [] }) {
  if (!Array.isArray(insights) || insights.length === 0) return null

  return (
    <section className="cr-insights-panel" aria-labelledby="cr-insights-heading">
      <div className="cr-insights-head">
        <span className="cr-insights-icon" aria-hidden="true">
          <Lightbulb size={17} strokeWidth={2} />
        </span>
        <h2 id="cr-insights-heading" className="cr-insights-title">
          Key insights
        </h2>
      </div>

      <div className={'cr-insights-grid is-cols-' + Math.min(3, insights.length)}>
        {insights.map((item) => (
          <div key={item.id} className="cr-insight-col">
            <span className="cr-insight-label">{item.label}</span>
            <strong className="cr-insight-headline">{item.headline}</strong>
            {item.detail && <span className="cr-insight-detail">{item.detail}</span>}
            {item.to && item.actionLabel && (
              <Link to={item.to} className="cr-insight-link">
                <span>{item.actionLabel}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
