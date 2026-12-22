import { Link } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, Star, X } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import TechnicianWorkloadIndicator from './TechnicianWorkloadIndicator'

export default function TechnicianRecommendationPanel({
  item,
  selectedCandidateId,
  onSelectCandidate,
  onAssignClick,
  onViewTicket,
  onCloseMobile,
}) {
  if (!item) {
    return (
      <section className="oal-rec-card oal-rec-empty" aria-label="Technician recommendations">
        <h3>Select a ticket to review recommendations</h3>
        <p>
          Choose an unassigned ticket from the queue to inspect eligible technicians, current
          workloads and verified matching criteria.
        </p>
      </section>
    )
  }

  const { job, productSku, categoryName, priority, rankedCandidates, ineligibilityReasons } = item
  const activeCandidate =
    rankedCandidates.find((c) => c.provider.id === selectedCandidateId) ||
    rankedCandidates[0] ||
    null
  const otherCandidates = rankedCandidates.filter(
    (c) => c.provider.id !== activeCandidate?.provider.id,
  )

  return (
    <section className="oal-rec-card" aria-labelledby="oal-rec-heading">
      {onCloseMobile && (
        <div className="oal-rec-mob-bar">
          <h2 id="oal-rec-heading">Technician recommendations</h2>
          <button
            type="button"
            className="oal-close-btn"
            aria-label="Close recommendations"
            onClick={onCloseMobile}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Dark Teal Selected Ticket Header */}
      <div className="oal-rec-hero">
        <div className="oal-rec-hero-copy">
          <span className="oal-rec-eyebrow">SELECTED TICKET</span>
          <strong className="oal-rec-ref tabular-nums">#{job.ref}</strong>
          <p className="oal-rec-sub">
            {categoryName} {job.serviceType || 'Repair'}
            {productSku ? ` · ${productSku}` : ''}
          </p>
          <small className="oal-rec-loc tabular-nums">
            {job.siteLabel} · {job.pincode} · {priority} priority
          </small>
        </div>
        <span className="oal-rec-hero-thumb" aria-hidden="true">
          <ServiceThumbnail
            serviceId={job.serviceId}
            size={36}
            className="oal-thumb-img"
            fallbackClassName="oal-thumb-fallback"
          />
        </span>
      </div>

      {!activeCandidate ? (
        <div className="oal-no-tech">
          <span className="oal-no-tech-icon" aria-hidden="true">
            <AlertCircle size={20} />
          </span>
          <h3>No eligible technician found</h3>
          <p>No technician currently meets the requirements for this service request.</p>

          {ineligibilityReasons.length > 0 && (
            <ul className="oal-reason-list">
              {ineligibilityReasons.slice(0, 4).map(({ reason, count }) => (
                <li key={reason}>
                  <span>{reason}</span>
                  <small className="tabular-nums">({count})</small>
                </li>
              ))}
            </ul>
          )}

          <div className="oal-no-tech-actions">
            <Link to="/oem/coverage" className="oal-btn-outline">
              <span>Check service coverage</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="oal-btn-outline"
              onClick={() => onViewTicket(job)}
            >
              <span>View service ticket</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="oal-rec-body">
          {/* Active / Top-Ranked Technician Card */}
          <article className="oal-cand-card">
            <div className="oal-cand-head">
              <div className="oal-cand-id">
                <span className="oal-avatar is-lg" aria-hidden="true">
                  {activeCandidate.provider.initials}
                </span>
                <div className="min-w-0">
                  <strong className="oal-cand-name">{activeCandidate.provider.name}</strong>
                  <small className="oal-cand-role">
                    {categoryName} service professional
                    {activeCandidate.provider.sampleRating !== null && (
                      <span className="oal-cand-rating tabular-nums">
                        {' '}· <Star size={11} aria-hidden="true" />{' '}
                        {activeCandidate.provider.sampleRating} sample
                      </span>
                    )}
                  </small>
                </div>
              </div>

              {activeCandidate.isTopRanked && (
                <span className="oal-rec-badge">Recommended</span>
              )}
            </div>

            <TechnicianWorkloadIndicator
              openJobs={activeCandidate.openJobs}
              maxJobs={activeCandidate.maxOpenJobs}
            />
          </article>

          {/* Explainable Eligibility */}
          <div className="oal-why-box">
            <h4>Why this technician?</h4>
            <ul>
              {activeCandidate.reasons.map((reason) => (
                <li key={reason}>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Primary Assign CTA */}
          <button
            type="button"
            className="oal-assign-btn"
            onClick={() => onAssignClick(item, activeCandidate)}
          >
            <span>Assign technician</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>

          {/* Alternative Eligible Technicians */}
          {otherCandidates.length > 0 && (
            <div className="oal-alt-section">
              <h4>Other eligible technicians ({otherCandidates.length})</h4>
              <ul className="oal-alt-list">
                {otherCandidates.map((cand) => (
                  <li key={cand.provider.id}>
                    <button
                      type="button"
                      className="oal-alt-row"
                      onClick={() => onSelectCandidate(cand.provider.id)}
                    >
                      <span className="oal-avatar" aria-hidden="true">
                        {cand.provider.initials}
                      </span>
                      <div className="oal-alt-info">
                        <strong>{cand.provider.name}</strong>
                        <small className="tabular-nums">
                          {cand.openJobs}/{cand.maxOpenJobs} active jobs
                        </small>
                      </div>
                      <span className="oal-alt-pick">Select</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
