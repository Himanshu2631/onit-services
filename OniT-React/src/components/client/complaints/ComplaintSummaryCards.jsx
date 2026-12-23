import { CircleAlert, CircleCheck, MessagesSquare, SearchCheck } from 'lucide-react'
import FilterStatCards from '../common/FilterStatCards'

export default function ComplaintSummaryCards({
  counts,
  statusFilter = 'all',
  onSelectStatus,
}) {
  function handleClick(key) {
    if (key === 'all' || statusFilter === key) {
      onSelectStatus('all')
    } else {
      onSelectStatus(key)
    }
  }

  const items = [
    {
      key: 'all',
      label: 'Total complaints',
      value: counts.total ?? 0,
      Icon: MessagesSquare,
      tone: 'teal',
      selected: statusFilter === 'all',
      onClick: () => handleClick('all'),
    },
    {
      key: 'open',
      label: 'Open',
      value: counts.open ?? 0,
      Icon: CircleAlert,
      tone: 'orange',
      selected: statusFilter === 'open',
      onClick: () => handleClick('open'),
    },
    {
      key: 'investigating',
      label: 'Investigating',
      value: counts.investigating ?? 0,
      Icon: SearchCheck,
      tone: 'blue',
      selected: statusFilter === 'investigating',
      onClick: () => handleClick('investigating'),
    },
    {
      key: 'resolved',
      label: 'Resolved',
      value: counts.resolved ?? 0,
      Icon: CircleCheck,
      tone: 'green',
      selected: statusFilter === 'resolved',
      onClick: () => handleClick('resolved'),
    },
  ]

  return <FilterStatCards items={items} ariaLabel="Filter complaints by status" />
}
