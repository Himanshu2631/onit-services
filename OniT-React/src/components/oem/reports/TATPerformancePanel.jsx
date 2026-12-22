import { Link } from 'react-router-dom'
import { ArrowRight, Clock } from 'lucide-react'
import { DEFAULT_TAT_TARGETS, formatMisTatHours } from '../../../utils/oemReports'

export default function TATPerformancePanel({ tat, longestTatInsight = null }) {
  const hasResolved = tat.resolvedTotal > 0
  const withinShare = hasResolved ? (tat.resolvedWithin / tat.resolvedTotal) * 100 : 0
  const lateShare = hasResolved ? (tat.resolvedLate / tat.resolvedTotal) * 100 : 0

  return (
    <section className="mis-panel-card" aria-labelledby="mis-tat-heading">
      <div className="mis-panel-head">
        <div className="mis-panel-title-wrap">
          <span className="mis-panel-icon is-purple" aria-hidden="true">
            <Clock size={17} strokeWidth={2} />
          </span>
          <div>
            <h2 id="mis-tat-heading" className="mis-chart-title">
              Turnaround time performance
            </h2>
            <p className="mis-chart-sub">
              Completed tickets frozen at completion · active &amp; missing data shown separately
            </p>
          </div>
        </div>
      </div>

      {/* Headline TAT stats */}
      <div className="mis-tat-hero">
        <div className="mis-tat-stat">
          <span className="mis-tat-stat-label">Average TAT</span>
          <strong className="mis-tat-stat-val tabular-nums">
            {formatMisTatHours(tat.avgTatHours)}
          </strong>
        </div>
        <div className="mis-tat-stat">
          <span className="mis-tat-stat-label">Within target</span>
          <strong className="mis-tat-stat-val is-teal tabular-nums">
            {tat.withinTargetPct !== null ? `${tat.withinTargetPct}%` : '—'}
          </strong>
        </div>
        <div className="mis-tat-stat">
          <span className="mis-tat-stat-label">Applicable resolved</span>
          <strong className="mis-tat-stat-val tabular-nums">{tat.resolvedTotal}</strong>
        </div>
      </div>

      {/* Horizontal stacked bar ONLY for resolved tickets with valid timestamps */}
      {hasResolved ? (
        <div className="mis-tat-bar-block">
          <div className="mis-tat-bar-meta">
            <span className="tabular-nums">
              {tat.withinTargetPct}% completed within target ({tat.resolvedWithin} of{' '}
              {tat.resolvedTotal})
            </span>
            <span className="tabular-nums">{tat.resolvedLate} outside target</span>
          </div>
          <div
            className="mis-stacked-bar"
            role="img"
            aria-label={`${tat.resolvedWithin} completed within target and ${tat.resolvedLate} completed outside target`}
          >
            {withinShare > 0 && (
              <span
                className="mis-bar-seg is-teal"
                style={{ width: `${withinShare}%` }}
                title={`Within target: ${tat.resolvedWithin}`}
              />
            )}
            {lateShare > 0 && (
              <span
                className="mis-bar-seg is-amber"
                style={{ width: `${lateShare}%` }}
                title={`Outside target: ${tat.resolvedLate}`}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="mis-inline-empty">
          No completed tickets with valid creation and completion timestamps.
        </div>
      )}

      {/* Clear separation of all ticket states */}
      <dl className="mis-tat-grid">
        <div className="mis-tat-chip">
          <dt>
            <i style={{ background: '#00766C' }} aria-hidden="true" />
            Completed within target
          </dt>
          <dd className="tabular-nums">{tat.resolvedWithin}</dd>
        </div>
        <div className="mis-tat-chip">
          <dt>
            <i style={{ background: '#D97706' }} aria-hidden="true" />
            Completed outside target
          </dt>
          <dd className="tabular-nums">{tat.resolvedLate}</dd>
        </div>
        <div className="mis-tat-chip">
          <dt>
            <i style={{ background: '#E6A23C' }} aria-hidden="true" />
            Active at risk
          </dt>
          <dd className="tabular-nums">{tat.activeAtRisk}</dd>
        </div>
        <div className="mis-tat-chip">
          <dt>
            <i style={{ background: '#B91C1C' }} aria-hidden="true" />
            Active overdue
          </dt>
          <dd className="tabular-nums">{tat.activeOverdue}</dd>
        </div>
        <div className="mis-tat-chip">
          <dt>
            <i style={{ background: '#4387C7' }} aria-hidden="true" />
            Active on track
          </dt>
          <dd className="tabular-nums">{tat.activeOnTrack}</dd>
        </div>
        <div className="mis-tat-chip">
          <dt>
            <i style={{ background: '#94A3B8' }} aria-hidden="true" />
            Missing / unavailable TAT
          </dt>
          <dd className="tabular-nums">{tat.missingData}</dd>
        </div>
      </dl>

      {longestTatInsight && <p className="mis-panel-insight">{longestTatInsight}</p>}

      <div className="mis-panel-foot">
        <small className="mis-foot-note">
          Demo targets: Urgent {DEFAULT_TAT_TARGETS.Urgent}h · High {DEFAULT_TAT_TARGETS.High}h ·
          Medium {DEFAULT_TAT_TARGETS.Medium}h · Low {DEFAULT_TAT_TARGETS.Low}h
        </small>
        <Link to="/oem/tat" className="mis-panel-link">
          <span>View TAT monitoring</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
