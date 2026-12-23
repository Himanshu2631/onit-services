import { getServiceById } from '../../../data/catalog'
import { getTimeBasedGreeting } from '../../../utils/oemOverview'

export default function OEMGreeting({
  oemName,
  summarySentence,
  selectedCategory = 'all',
  lastUpdatedAt = null,
}) {
  const greeting = getTimeBasedGreeting()
  const scopeLabel =
    selectedCategory && selectedCategory !== 'all'
      ? getServiceById(selectedCategory)?.name || selectedCategory
      : 'All categories'
  const updatedTime =
    typeof lastUpdatedAt === 'number' && Number.isFinite(lastUpdatedAt)
      ? new Date(lastUpdatedAt).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : null

  return (
    <header className="oo-welcome">
      <div className="oo-welcome-main">
        <div className="oo-welcome-badges">
          <span className="eyebrow font-bold">OEM OVERVIEW</span>
          <span className="demo-workspace-pill">Demo workspace</span>
        </div>
        <h1>
          {greeting}, <span>{oemName}</span>
        </h1>
        <p>{summarySentence}</p>
      </div>

      <div className="oo-welcome-meta" aria-label="Workspace scope">
        <span className="oo-scope-pill">{scopeLabel}</span>
        {updatedTime && (
          <span className="oo-updated tabular-nums">Updated {updatedTime}</span>
        )}
      </div>
    </header>
  )
}
