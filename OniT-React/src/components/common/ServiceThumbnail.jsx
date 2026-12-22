import { useState } from 'react'
import { ServiceCategoryIcon } from '../services/ServiceSelectionDrawer'
import { SERVICE_THUMB_MAP } from '../../utils/taskMedia'

export { SERVICE_THUMB_MAP }

export default function ServiceThumbnail({
  serviceId,
  size = 56,
  className = '',
  fallbackClassName = '',
}) {
  const [failed, setFailed] = useState(false)
  const src = SERVICE_THUMB_MAP[serviceId]

  if (!src || failed) {
    return (
      <span className={fallbackClassName} aria-hidden="true">
        <ServiceCategoryIcon serviceId={serviceId} size={Math.round(size * 0.43)} />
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
