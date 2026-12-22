import { Link } from 'react-router-dom'
import { CheckCircle2, Clock, MapPin } from 'lucide-react'
import { checkPinServiceCoverage } from '../../../utils/corporateDirectory'

export default function CoverageIndicator({
  pincode,
  pincodeCoverage = [],
  serviceCatalog = [],
  showLink = true,
  onNavigate,
}) {
  const result = checkPinServiceCoverage({ pincode, pincodeCoverage, serviceCatalog })
  if (result.state === 'invalid') return null

  const Icon =
    result.state === 'available'
      ? CheckCircle2
      : result.state === 'pending'
        ? Clock
        : MapPin

  return (
    <div className={`cd-coverage is-${result.state}`} role="status" aria-live="polite">
      <Icon size={16} className="cd-cov-icon" aria-hidden="true" />
      <div className="cd-cov-body">
        <strong>{result.message}</strong>
        {result.state === 'available' && result.serviceCount > 0 && (
          <span>
            {result.serviceCount} service {result.serviceCount === 1 ? 'category' : 'categories'} available
          </span>
        )}
        {result.state !== 'available' && (
          <span>Bookings in this area are subject to service availability.</span>
        )}
        {showLink && (
          <Link to="/client/coverage" className="cd-cov-link" onClick={onNavigate}>
            View coverage details
          </Link>
        )}
      </div>
    </div>
  )
}
