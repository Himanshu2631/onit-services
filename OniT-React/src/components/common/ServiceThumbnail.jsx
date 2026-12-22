import { useEffect, useState } from 'react'
import { ServiceCategoryIcon } from '../services/ServiceSelectionDrawer'
import { SERVICE_THUMB_MAP, resolveServiceIdForBooking } from '../../utils/taskMedia'

export { SERVICE_THUMB_MAP, resolveServiceIdForBooking }

export default function ServiceThumbnail({
  serviceId,
  size = 56,
  className = '',
  fallbackClassName = '',
}) {
  const [failed, setFailed] = useState(false)
  const resolvedId = resolveServiceIdForBooking(serviceId)
  const src = SERVICE_THUMB_MAP[resolvedId]

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) {
    return (
      <span className={fallbackClassName} aria-hidden="true">
        <ServiceCategoryIcon serviceId={resolvedId || serviceId} size={Math.round(size * 0.43)} />
      </span>
    )
  }

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={className}
      onError={() => setFailed(true)}
    />
  )
}
