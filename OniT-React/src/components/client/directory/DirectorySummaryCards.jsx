import { Archive, Building2, ClipboardList, Users } from 'lucide-react'

export default function DirectorySummaryCards({
  summary,
  activeTab,
  siteStatusFilter,
  onOpenActiveSites,
  onOpenCustomers,
  onOpenActiveRequests,
  onOpenArchivedSites,
}) {
  const cards = [
    {
      id: 'sites',
      label: 'Business sites',
      value: summary.activeSites ?? 0,
      Icon: Building2,
      selected: activeTab === 'sites' && siteStatusFilter === 'active',
      onClick: onOpenActiveSites,
    },
    {
      id: 'customers',
      label: 'Customers',
      value: summary.activeCustomers ?? 0,
      Icon: Users,
      selected: activeTab === 'customers',
      onClick: onOpenCustomers,
    },
    {
      id: 'requests',
      label: 'Active requests',
      value: summary.activeRequests ?? 0,
      Icon: ClipboardList,
      selected: false,
      onClick: onOpenActiveRequests,
    },
    {
      id: 'archived',
      label: 'Archived sites',
      value: summary.archivedSites ?? 0,
      Icon: Archive,
      selected: activeTab === 'sites' && siteStatusFilter === 'archived',
      onClick: onOpenArchivedSites,
    },
  ]

  return (
    <div className="cd-stats-grid" role="group" aria-label="Directory summary statistics">
      {cards.map(({ id, label, value, Icon, selected, onClick }) => (
        <button
          key={id}
          type="button"
          className={`cd-stat-card is-${id}${selected ? ' is-selected' : ''}`}
          aria-pressed={id !== 'requests' ? selected : undefined}
          onClick={onClick}
        >
          <span className="cd-stat-icon" aria-hidden="true">
            <Icon size={20} strokeWidth={2} />
          </span>
          <strong className="cd-stat-val tabular-nums">{value}</strong>
          <span className="cd-stat-label">{label}</span>
        </button>
      ))}
    </div>
  )
}
