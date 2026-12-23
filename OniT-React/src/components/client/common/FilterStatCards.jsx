import './filterStatCards.css'

export default function FilterStatCards({
  items = [],
  ariaLabel = 'Summary statistics',
}) {
  return (
    <div className="fsc-grid" role="group" aria-label={ariaLabel}>
      {items.map(({ key, label, value, Icon, tone = 'teal', selected = false, toggle = true, onClick }) => (
        <button
          key={key}
          type="button"
          className={`fsc-card is-${tone}${selected ? ' is-selected' : ''}`}
          aria-pressed={toggle ? selected : undefined}
          onClick={onClick}
        >
          <span className="fsc-icon" aria-hidden="true">
            <Icon size={22} strokeWidth={2} />
          </span>
          <span className="fsc-body">
            <strong className="fsc-val tabular-nums">{value}</strong>
            <span className="fsc-label">{label}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
