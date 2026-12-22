import { BriefcaseBusiness, Grid2x2, Star } from 'lucide-react'

export default function SkillsSummaryPanel({ summary }) {
  return (
    <section className="psk-summary" aria-label="Skills summary">
      <div className="psk-sum-grid">
        <div className="psk-sum-cell">
          <span className="psk-sum-icon" aria-hidden="true">
            <BriefcaseBusiness size={20} strokeWidth={2} />
          </span>
          <div>
            <strong className="tabular-nums">{summary.selectedCount}</strong>
            <span>Selected skills</span>
          </div>
        </div>

        <div className="psk-sum-cell">
          <span className="psk-sum-icon is-star" aria-hidden="true">
            <Star size={20} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <strong className="psk-sum-text">
              {summary.primarySkill?.name || 'Not set'}
            </strong>
            <span>Primary skill</span>
          </div>
        </div>

        <div className="psk-sum-cell">
          <span className="psk-sum-icon" aria-hidden="true">
            <Grid2x2 size={20} strokeWidth={2} />
          </span>
          <div>
            <strong className="tabular-nums">{summary.availableCount}</strong>
            <span>Available skills</span>
          </div>
        </div>
      </div>

      <p className="psk-sum-note">
        Your selected skills help determine which job requests you can receive. Existing jobs will
        remain unchanged.
      </p>
    </section>
  )
}
