import { Plus } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function AvailableSkillCard({ skill, onAddPrompt, onViewDetails }) {
  return (
    <article className="psk-avail-card">
      <button
        type="button"
        className="psk-avail-main"
        onClick={() => onViewDetails(skill)}
        aria-label={`View ${skill.name} services`}
      >
        <span className="psk-thumb-box is-sm" aria-hidden="true">
          <ServiceThumbnail
            serviceId={skill.id}
            size={48}
            className="psk-thumb-img"
            fallbackClassName="psk-thumb-fallback"
          />
        </span>

        <div className="psk-avail-copy">
          <h3>{skill.name}</h3>
          <p>{skill.shortDescription || skill.description}</p>
        </div>
      </button>

      <button
        type="button"
        className="psk-btn-add"
        aria-label={`Add ${skill.name}`}
        onClick={() => onAddPrompt(skill)}
      >
        <Plus size={15} aria-hidden="true" />
        <span>Add</span>
      </button>
    </article>
  )
}
