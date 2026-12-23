import { Activity, CircleCheck, ClipboardList, UserRoundSearch } from 'lucide-react'
import FilterStatCards from '../common/FilterStatCards'

export default function RequestSummaryCards({
  summary,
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
      label: 'Total requests',
      value: summary.total ?? 0,
      Icon: ClipboardList,
      tone: 'teal',
      selected: statusFilter === 'all',
      onClick: () => handleClick('all'),
    },
    {
      key: 'awaiting_assignment',
      label: 'Awaiting assignment',
      value: summary.awaitingAssignment ?? 0,
      Icon: UserRoundSearch,
      tone: 'orange',
      selected: statusFilter === 'awaiting_assignment',
      onClick: () => handleClick('awaiting_assignment'),
    },
    {
      key: 'in_progress',
      label: 'In progress',
      value: summary.inProgress ?? 0,
      Icon: Activity,
      tone: 'blue',
      selected: statusFilter === 'in_progress',
      onClick: () => handleClick('in_progress'),
    },
    {
      key: 'completed',
      label: 'Completed',
      value: summary.completed ?? 0,
      Icon: CircleCheck,
      tone: 'green',
      selected: statusFilter === 'completed',
      onClick: () => handleClick('completed'),
    },
  ]

  return <FilterStatCards items={items} ariaLabel="Quick filter service requests" />
}
