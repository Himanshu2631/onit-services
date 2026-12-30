// Centralized service & task-level media mapping for ServiceThumbnail, ServiceCategoryModal,
// and UnifiedBookingModal. Keyed by stable serviceId + taskId combinations (never array indices).
// All 27 task images live in public/task-images/ (192x192 optimized WebP on pure white backgrounds).

export const SERVICE_THUMB_MAP = Object.freeze({
  electrician: '/service-icons/electrician.webp',
  plumber: '/service-icons/plumber.webp',
  carpenter: '/service-icons/carpenter.webp',
  'ro-services': '/service-icons/ro-services.webp',
  'kitchen-appliances': '/service-icons/kitchen-appliances.webp',
  'ac-services': '/service-icons/ac-services.webp',
  cctv: '/service-icons/cctv.webp',
  'digital-lock': '/service-icons/digital-lock.webp',
  'pick-and-drop': '/service-icons/pick-drop.webp',
})

const LEGACY_INDEX_TO_ID = [
  'ac-services',
  'plumber',
  'electrician',
  'cleaning',
  'kitchen-appliances',
  'carpenter',
]

const LEGACY_SERVICE_ALIASES = Object.freeze({
  'ac-repair': 'ac-services',
  ac: 'ac-services',
  plumbing: 'plumber',
  electrical: 'electrician',
  appliances: 'kitchen-appliances',
  carpentry: 'carpenter',
  ro: 'ro-services',
  'water-purifier': 'ro-services',
  'smart-lock': 'digital-lock',
  'pick-drop': 'pick-and-drop',
})

/**
 * Resolves any modern or legacy booking reference (string serviceId, legacy alias,
 * or numeric index `i`) to its canonical catalog serviceId for image lookup.
 * Returns empty string when no match exists (never modifies stored booking records).
 */
export function resolveServiceIdForBooking(input) {
  if (input && typeof input === 'object') {
    if (typeof input.serviceId === 'string' && input.serviceId.trim()) {
      return resolveServiceIdForBooking(input.serviceId)
    }
    if (Number.isInteger(input.i) && LEGACY_INDEX_TO_ID[input.i]) {
      return LEGACY_INDEX_TO_ID[input.i]
    }
    return ''
  }
  const raw = String(input || '').trim().toLowerCase()
  if (!raw) return ''
  if (SERVICE_THUMB_MAP[raw]) return raw
  if (LEGACY_SERVICE_ALIASES[raw]) return LEGACY_SERVICE_ALIASES[raw]
  return raw
}

// Composite serviceId:taskId mapping guarantees strict category+task image pairing.
export const TASK_IMAGE_BY_SERVICE_TASK = Object.freeze({
  // Electrician
  'electrician:elec-fan': '/task-images/fan-light.webp',
  'electrician:elec-socket': '/task-images/switch-socket.webp',
  'electrician:elec-wiring': '/task-images/wiring-test.webp',
  // Plumber
  'plumber:plumb-leak': '/task-images/tap-leak.webp',
  'plumber:plumb-drain': '/task-images/blocked-drain.webp',
  'plumber:plumb-fitting': '/task-images/shower-fitting.webp',
  // Carpenter
  'carpenter:carp-door': '/task-images/door-hinge.webp',
  'carpenter:carp-furniture': '/task-images/chair.webp',
  'carpenter:carp-shelf': '/task-images/shelf.webp',
  // RO Services
  'ro-services:ro-service': '/task-images/ro-unit.webp',
  'ro-services:ro-filter': '/task-images/ro-filters.webp',
  'ro-services:ro-install': '/task-images/ro-install.webp',
  // Kitchen Appliances
  'kitchen-appliances:appl-washer': '/task-images/washer.webp',
  'kitchen-appliances:appl-fridge': '/task-images/fridge.webp',
  'kitchen-appliances:appl-kitchen': '/task-images/microwave.webp',
  // AC Services
  'ac-services:ac-cooling': '/task-images/ac-check.webp',
  'ac-services:ac-repair': '/task-images/ac-repair-unit.jpg',
  'ac-services:ac-gas-refill': '/task-images/ac-gas-refill.jpg',
  'ac-services:ac-not-cooling': '/task-images/ac-not-cooling.jpg',
  'ac-services:ac-water-leakage': '/task-images/ac-water-leakage.jpg',
  'ac-services:ac-unusual-noise': '/task-images/ac-unusual-noise.jpg',
  'ac-services:ac-not-turning-on': '/task-images/ac-not-turning-on.jpg',
  'ac-services:ac-cleaning': '/task-images/ac-clean.webp',
  'ac-services:ac-install': '/task-images/ac-install.webp',
  // CCTV
  'cctv:cctv-check': '/task-images/camera-test.webp',
  'cctv:cctv-install': '/task-images/camera-install.webp',
  'cctv:cctv-dvr': '/task-images/dvr.webp',
  // Digital Lock
  'digital-lock:lock-check': '/task-images/lock.webp',
  'digital-lock:lock-install': '/task-images/lock-install.webp',
  'digital-lock:lock-reset': '/task-images/keypad.webp',
  // Pick & Drop
  'pick-and-drop:pd-pickup': '/task-images/pickup.webp',
  'pick-and-drop:pd-return': '/task-images/delivery.webp',
  'pick-and-drop:pd-fragile': '/task-images/two-person.webp',
})

// Flat taskId lookup derived directly from the composite map (single source of truth).
export const TASK_IMAGE_MAP = Object.freeze(
  Object.fromEntries(
    Object.entries(TASK_IMAGE_BY_SERVICE_TASK).map(([compositeKey, src]) => [
      compositeKey.split(':')[1],
      src,
    ]),
  ),
)

export const TASK_ICON_MAP = Object.freeze({
  // Electrician
  'elec-fan': 'Fan',
  'elec-socket': 'Plug',
  'elec-wiring': 'Cable',
  // Plumber
  'plumb-leak': 'Droplet',
  'plumb-drain': 'Waves',
  'plumb-fitting': 'ShowerHead',
  // Carpenter
  'carp-door': 'DoorOpen',
  'carp-furniture': 'Armchair',
  'carp-shelf': 'Layers',
  // RO Services
  'ro-service': 'RefreshCw',
  'ro-filter': 'Filter',
  'ro-install': 'Droplets',
  // Kitchen Appliances
  'appl-washer': 'Disc',
  'appl-fridge': 'Refrigerator',
  'appl-kitchen': 'Flame',
  // AC Services
  'ac-cooling': 'ThermometerSnowflake',
  'ac-repair': 'Wrench',
  'ac-gas-refill': 'Gauge',
  'ac-not-cooling': 'ThermometerSnowflake',
  'ac-water-leakage': 'Droplets',
  'ac-unusual-noise': 'Volume2',
  'ac-not-turning-on': 'Zap',
  'ac-cleaning': 'Wind',
  'ac-install': 'AirVent',
  // CCTV
  'cctv-check': 'ScanEye',
  'cctv-install': 'Cctv',
  'cctv-dvr': 'Smartphone',
  // Digital Lock
  'lock-check': 'KeyRound',
  'lock-install': 'LockKeyhole',
  'lock-reset': 'Fingerprint',
  // Pick & Drop
  'pd-pickup': 'PackageCheck',
  'pd-return': 'CornerUpLeft',
  'pd-fragile': 'Users',
})

export function getTaskImageSrc(taskId, serviceId = '') {
  if (typeof taskId !== 'string' || !taskId.trim()) return ''
  const cleanTaskId = taskId.trim()
  const cleanServiceId = typeof serviceId === 'string' ? serviceId.trim() : ''
  if (cleanServiceId) {
    const compositeSrc = TASK_IMAGE_BY_SERVICE_TASK[`${cleanServiceId}:${cleanTaskId}`]
    return typeof compositeSrc === 'string' && compositeSrc.trim() ? compositeSrc.trim() : ''
  }
  const src = TASK_IMAGE_MAP[cleanTaskId]
  return typeof src === 'string' && src.trim() ? src.trim() : ''
}

export function getTaskIconName(taskId) {
  return TASK_ICON_MAP[taskId] || 'Wrench'
}

/**
 * Groups tasks dynamically using optional `task.group` metadata.
 * Preserves exact original task index for accurate booking handoff.
 * Omits empty groups so scalable catalogues (3 to 15+ tasks) stay clean.
 */
export function groupTasksForModal(service) {
  const tasks = Array.isArray(service?.tasks) ? service.tasks : []
  if (tasks.length === 0) return []

  const hasAnyGroup = tasks.some((t) => typeof t?.group === 'string' && t.group.trim())
  if (!hasAnyGroup) {
    return [
      {
        label: '',
        items: tasks.map((task, taskIndex) => ({ task, taskIndex })),
      },
    ]
  }

  const order = []
  const buckets = new Map()
  tasks.forEach((task, taskIndex) => {
    const label = (typeof task?.group === 'string' && task.group.trim()) || 'Other tasks'
    if (!buckets.has(label)) {
      buckets.set(label, [])
      order.push(label)
    }
    buckets.get(label).push({ task, taskIndex })
  })

  return order
    .map((label) => ({ label, items: buckets.get(label) }))
    .filter((g) => g.items.length > 0)
}
