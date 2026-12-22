import { useEffect, useState } from 'react'
import {
  AirVent,
  Armchair,
  Cable,
  Cctv,
  CornerUpLeft,
  Disc,
  DoorOpen,
  Droplet,
  Droplets,
  Fan,
  Filter,
  Fingerprint,
  Flame,
  KeyRound,
  Layers,
  LockKeyhole,
  PackageCheck,
  Plug,
  RefreshCw,
  Refrigerator,
  ScanEye,
  ShowerHead,
  Smartphone,
  ThermometerSnowflake,
  Users,
  Waves,
  Wind,
  Wrench,
} from 'lucide-react'
import { getTaskIconName, getTaskImageSrc } from '../../utils/taskMedia'

const TASK_ICON_COMPONENTS = {
  Fan,
  Plug,
  Cable,
  Droplet,
  Waves,
  ShowerHead,
  DoorOpen,
  Armchair,
  Layers,
  RefreshCw,
  Filter,
  Droplets,
  Disc,
  Refrigerator,
  Flame,
  ThermometerSnowflake,
  Wind,
  AirVent,
  ScanEye,
  Cctv,
  Smartphone,
  KeyRound,
  LockKeyhole,
  Fingerprint,
  PackageCheck,
  CornerUpLeft,
  Users,
  Wrench,
}

export default function TaskThumbnail({
  taskId,
  serviceId = '',
  size = 92,
  className = '',
  imgClassName = '',
  iconSize = 28,
  loading = 'lazy',
}) {
  const src = getTaskImageSrc(taskId, serviceId)
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgFailed(false)
  }, [src])

  if (src && !imgFailed) {
    return (
      <span className={className} aria-hidden="true">
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading={loading}
          decoding="async"
          className={imgClassName}
          onError={() => setImgFailed(true)}
        />
      </span>
    )
  }

  const Icon = TASK_ICON_COMPONENTS[getTaskIconName(taskId)] || Wrench
  return (
    <span className={className} aria-hidden="true">
      <Icon size={iconSize} strokeWidth={1.75} className="scm-tile-icon" />
    </span>
  )
}
