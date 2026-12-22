import {
  buildContextualGreeting,
  getFirstName,
  getTimeBasedGreeting,
} from '../../../utils/customerOverview'

export default function OverviewGreeting({
  fullName,
  jobs = [],
  pendingReviewCount = 0,
  getServiceName,
}) {
  const greeting = getTimeBasedGreeting()
  const firstName = getFirstName(fullName)
  const summary = buildContextualGreeting({
    jobs,
    pendingReviewCount,
    getServiceName,
  })

  return (
    <header className="co-welcome">
      <h1>
        {greeting}, <span>{firstName}</span>
      </h1>
      <p>{summary}</p>
    </header>
  )
}
