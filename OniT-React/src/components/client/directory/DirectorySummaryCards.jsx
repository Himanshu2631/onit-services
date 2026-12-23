import { Archive, Building2, ClipboardList, Users } from 'lucide-react'
import FilterStatCards from '../common/FilterStatCards'

export default function DirectorySummaryCards({
  summary,
  activeTab,
  siteStatusFilter,
  onOpenActiveSites,
  onOpenCustomers,
  onOpenActiveRequests,
  onOpenArchivedSites,
}) {
  const items = [
    {
      key: 'sites',
      label: 'Business sites',
      value: summary.activeSites ?? 0,
      Icon: Building2,
      tone: 'teal',
      selected: activeTab === 'sites' && siteStatusFilter === 'active',
      onClick: onOpenActiveSites,
    },
    {
      key: 'customers',
      label: 'Customers',
      value: summary.activeCustomers ?? 0,
      Icon: Users,
      tone: 'blue',
      selected: activeTab === 'customers',
      onClick: onOpenCustomers,
    },
    {
      key: 'requests',
      label: 'Active requests',
      value: summary.activeRequests ?? 0,
      Icon: ClipboardList,
      tone: 'purple',
      selected: false,
      toggle: false,
      onClick: onOpenActiveRequests,
    },
    {
      key: 'archived',
      label: 'Archived sites',
      value: summary.archivedSites ?? 0,
      Icon: Archive,
      tone: 'grey',
      selected: activeTab === 'sites' && siteStatusFilter === 'archived',
      onClick: onOpenArchivedSites,
    },
  ]

  return <FilterStatCards items={items} ariaLabel="Directory summary statistics" />
}
