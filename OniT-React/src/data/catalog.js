// Service catalog — supports all 9 required OniT service categories via stable string IDs
// while preserving backward-compatible legacy numeric indices (0..5) for existing bookings and tests.

export const advance = 99
export const warrantyDays = 30

export const BRAND_STATS = {
  rating: '4.8',
  ratingScale: '5',
  customers: '10,000+',
  warrantyDays,
  sourceUrl: 'https://www.onit.services/',
  aboutUrl: 'https://www.onit.services/about-us',
}

export const BRAND_CONTACT = {
  address: 'Aspen Heights, Vaibhav Khand, Indirapuram, Ghaziabad 201014',
  email: 'contact@onit.services',
  phoneDisplay: '+91 88005 02322',
  phoneHref: '+918800502322',
}

// Legacy 6-index arrays preserved verbatim so existing v1 records, icons.webp sprite positions,
// and existing unit tests remain 100% compatible without mutation.
export const services = [
  'AC repair',
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Appliances',
  'Carpentry',
]
export const tasks = [
  ['Cooling check', 'AC cleaning', 'AC installation'],
  ['Tap or pipe leak', 'Blocked drain', 'Bathroom fitting'],
  ['Fan or light repair', 'Switch or socket', 'Wiring inspection'],
  ['Bathroom cleaning', 'Sofa cleaning', 'Kitchen cleaning'],
  ['Washing machine check', 'Fridge inspection', 'Other appliance'],
  ['Door or hinge repair', 'Furniture repair', 'Shelf installation'],
]
export const prices = [
  [299, 599, 1399],
  [199, 249, 349],
  [199, 149, 249],
  [499, 599, 799],
  [299, 349, 299],
  [249, 399, 449],
]
export const serviceSummaries = [
  'Cooling checks, cleaning & installation',
  'Leaks, blocked drains & fittings',
  'Fans, lights, sockets & wiring',
  'Bathroom, sofa & kitchen deep clean',
  'Washer, fridge & appliance checks',
  'Doors, hinges, furniture & shelves',
]

// Stage 3 — Full 9-category catalog keyed by stable identifiers
export const serviceCatalog = [
  {
    id: 'electrician',
    name: 'Electrician',
    legacyIndex: 2,
    spriteIndex: 2,
    iconName: 'Zap',
    shortDescription: 'Fans, switches & wiring',
    summary: 'Fans, lights, switches, sockets and wiring checks',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'issueType', label: 'Fixture or line', type: 'select', options: ['Fan', 'Light', 'Switch/Socket', 'MCB/Wiring'] },
      { id: 'room', label: 'Room / area', type: 'text', placeholder: 'e.g. Bedroom, Kitchen' },
    ],
    tasks: [
      { id: 'elec-fan', name: 'Fan or light repair', price: 199, feeType: 'visit' },
      { id: 'elec-socket', name: 'Switch or socket', price: 149, feeType: 'visit' },
      { id: 'elec-wiring', name: 'Wiring inspection', price: 249, feeType: 'visit' },
    ],
  },
  {
    id: 'plumber',
    name: 'Plumber',
    legacyIndex: 1,
    spriteIndex: 1,
    iconName: 'Wrench',
    shortDescription: 'Leaks, taps & fittings',
    summary: 'Tap leaks, blocked drains and bathroom fittings',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'location', label: 'Leak or fixture spot', type: 'select', options: ['Kitchen', 'Bathroom', 'Utility/Balcony', 'Main line'] },
      { id: 'urgency', label: 'Active water leak?', type: 'select', options: ['Slow drip', 'Active leak', 'Blocked drain'] },
    ],
    tasks: [
      { id: 'plumb-leak', name: 'Tap or pipe leak', price: 199, feeType: 'visit' },
      { id: 'plumb-drain', name: 'Blocked drain', price: 249, feeType: 'visit' },
      { id: 'plumb-fitting', name: 'Bathroom fitting', price: 349, feeType: 'visit' },
    ],
  },
  {
    id: 'carpenter',
    name: 'Carpenter',
    legacyIndex: 5,
    spriteIndex: 5,
    iconName: 'Hammer',
    shortDescription: 'Doors, furniture & repairs',
    summary: 'Doors, hinges, wooden furniture and shelf mounting',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'itemType', label: 'Item type', type: 'select', options: ['Door/Hinge', 'Cabinet/Wardrobe', 'Chair/Table', 'Shelf/Mount'] },
      { id: 'material', label: 'Surface or material', type: 'text', placeholder: 'e.g. Wood, laminate, concrete wall' },
    ],
    tasks: [
      { id: 'carp-door', name: 'Door or hinge repair', price: 249, feeType: 'visit' },
      { id: 'carp-furniture', name: 'Furniture repair', price: 399, feeType: 'visit' },
      { id: 'carp-shelf', name: 'Shelf installation', price: 449, feeType: 'visit' },
    ],
  },
  {
    id: 'ro-services',
    name: 'RO Services',
    legacyIndex: null,
    spriteIndex: null,
    iconName: 'Droplets',
    shortDescription: 'Filters & purification',
    summary: 'Water purifier servicing, filter change and installation',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'brand', label: 'Purifier brand / model', type: 'text', placeholder: 'e.g. RO + UV model' },
      { id: 'symptom', label: 'Issue type', type: 'select', options: ['Routine service', 'Low flow', 'Taste/TDS issue', 'Leakage'] },
    ],
    tasks: [
      { id: 'ro-service', name: 'RO routine service', price: 349, feeType: 'service' },
      { id: 'ro-filter', name: 'Filter or membrane check', price: 299, feeType: 'visit' },
      { id: 'ro-install', name: 'RO installation', price: 499, feeType: 'service' },
    ],
  },
  {
    id: 'kitchen-appliances',
    name: 'Kitchen Appliances',
    legacyIndex: 4,
    spriteIndex: null,
    iconName: 'Microwave',
    shortDescription: 'Chimneys, ovens & more',
    summary: 'Chimney, microwave, mixer, fridge and washer checks',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'appliance', label: 'Appliance', type: 'select', options: ['Washing machine', 'Refrigerator', 'Microwave', 'Chimney'] },
      { id: 'brand', label: 'Brand / model', type: 'text', placeholder: 'Optional' },
    ],
    tasks: [
      { id: 'appl-washer', name: 'Washing machine check', price: 299, feeType: 'visit' },
      { id: 'appl-fridge', name: 'Fridge inspection', price: 349, feeType: 'visit' },
      { id: 'appl-kitchen', name: 'Microwave or chimney check', price: 299, feeType: 'visit' },
    ],
  },
  {
    id: 'ac-services',
    name: 'AC Services',
    legacyIndex: 0,
    spriteIndex: 0,
    iconName: 'AirVent',
    shortDescription: 'Cooling, cleaning & installation',
    summary: 'Cooling inspection, jet cleaning and split AC installation',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'acType', label: 'AC type', type: 'select', options: ['Split AC', 'Window AC', 'Cassette/Commercial'] },
      { id: 'units', label: 'Number of units', type: 'number', placeholder: '1' },
    ],
    tasks: [
      { id: 'ac-cooling', name: 'Cooling check', price: 299, feeType: 'visit' },
      { id: 'ac-cleaning', name: 'AC cleaning', price: 599, feeType: 'service' },
      { id: 'ac-install', name: 'AC installation', price: 1399, feeType: 'service' },
    ],
  },
  {
    id: 'cctv',
    name: 'CCTV',
    legacyIndex: null,
    spriteIndex: null,
    iconName: 'Cctv',
    shortDescription: 'Installation & troubleshooting',
    summary: 'Camera installation, DVR checks and cable troubleshooting',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'cameraCount', label: 'Number of cameras', type: 'number', placeholder: '2' },
      { id: 'setupType', label: 'Setup', type: 'select', options: ['Home', 'Office/Shop', 'DVR/NVR app setup'] },
    ],
    tasks: [
      { id: 'cctv-check', name: 'Camera fault check', price: 349, feeType: 'visit' },
      { id: 'cctv-install', name: 'CCTV camera installation', price: 599, feeType: 'service' },
      { id: 'cctv-dvr', name: 'DVR / app setup support', price: 399, feeType: 'service' },
    ],
  },
  {
    id: 'digital-lock',
    name: 'Digital Lock',
    legacyIndex: null,
    spriteIndex: null,
    iconName: 'KeyRound',
    shortDescription: 'Installation & access issues',
    summary: 'Smart lock fitting, keypad reset and battery/latch service',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'doorType', label: 'Door type', type: 'select', options: ['Wooden main door', 'Flush/Bedroom door', 'Aluminium/Glass'] },
      { id: 'lockModel', label: 'Lock brand / model', type: 'text', placeholder: 'Optional' },
    ],
    tasks: [
      { id: 'lock-check', name: 'Smart lock inspection', price: 349, feeType: 'visit' },
      { id: 'lock-install', name: 'Digital lock installation', price: 799, feeType: 'service' },
      { id: 'lock-reset', name: 'Keypad or sensor setup', price: 299, feeType: 'service' },
    ],
  },
  {
    id: 'pick-and-drop',
    name: 'Pick & Drop',
    legacyIndex: null,
    spriteIndex: null,
    iconName: 'Truck',
    shortDescription: 'Appliance pickup & delivery',
    summary: 'Local appliance pickup, service-centre drop and return',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'itemSize', label: 'Item size', type: 'select', options: ['Small appliance', 'Medium (Microwave/RO)', 'Large (Two-person)'] },
      { id: 'dropPin', label: 'Drop PIN code', type: 'text', placeholder: 'e.g. 201309' },
    ],
    tasks: [
      { id: 'pd-pickup', name: 'Appliance pickup & drop', price: 299, feeType: 'service' },
      { id: 'pd-return', name: 'Return delivery', price: 249, feeType: 'service' },
      { id: 'pd-fragile', name: 'Two-person handling slot', price: 499, feeType: 'service' },
    ],
  },
]

// Preserve legacy 'cleaning' identifier so historical bookings remain readable without loss.
export const legacyServiceArchive = {
  cleaning: {
    id: 'cleaning',
    name: 'Cleaning (Legacy)',
    legacyIndex: 3,
    spriteIndex: 3,
    iconName: 'Sparkles',
    summary: 'Preserved legacy deep-cleaning service category',
    tasks: [
      { id: 'clean-bath', name: 'Bathroom cleaning', price: 499, feeType: 'service' },
      { id: 'clean-sofa', name: 'Sofa cleaning', price: 599, feeType: 'service' },
      { id: 'clean-kitchen', name: 'Kitchen cleaning', price: 799, feeType: 'service' },
    ],
  },
}

export const legacyIndexToServiceId = [
  'ac-services',
  'plumber',
  'electrician',
  'cleaning',
  'kitchen-appliances',
  'carpenter',
]

export const serviceIdToLegacyIndex = {
  'ac-services': 0,
  plumber: 1,
  electrician: 2,
  cleaning: 3,
  'kitchen-appliances': 4,
  carpenter: 5,
}

export function getServiceById(serviceId) {
  return serviceCatalog.find((s) => s.id === serviceId) || legacyServiceArchive[serviceId] || null
}

const SUPPORTED_SERVICE_IDS = new Set(serviceCatalog.map((s) => s.id))

export function isSupportedServiceId(serviceId) {
  return SUPPORTED_SERVICE_IDS.has(serviceId)
}

export function filterSupportedServiceIds(ids = []) {
  return (Array.isArray(ids) ? ids : []).filter((id) => SUPPORTED_SERVICE_IDS.has(id))
}

export function getServiceIdFromLegacyIndex(index) {
  return legacyIndexToServiceId[index] || null
}

export const areas = ['Indirapuram', 'Noida Sector 62', 'Vaishali'],
  pins = ['201014', '201309', '201010']
export const samples = [
  'AC ki service 8 din pehle hui thi, ab phir cooling nahi hai',
  'Kitchen tap is leaking',
  'Pankha nahi chal raha',
]
export const chips = ['AC not cooling again', 'Leaking tap', 'Fan repair']
export const published = [
  [
    'AC repair',
    'Rajesh Kumar',
    'Rajesh says his AC was cooling again the day he called. He appreciated how the technician explained the repair and what it cost.',
  ],
  [
    'Plumbing',
    'Pooja Sharma',
    'Pooja says the plumber arrived on time, repaired a leaking kitchen pipe neatly and charged no unexpected extras.',
  ],
  [
    'Cleaning',
    'Amit Verma',
    'Amit booked a deep clean before a family event. He was pleased with the result and would use the service again.',
  ],
  [
    'Electrical',
    'Neha Iyer',
    'Neha says the electrician arrived within an hour, located the fault and fixed it quickly.',
  ],
]
export const slots = ['9 am – 11 am', '12 pm – 2 pm', '4 pm – 6 pm']
export const days = ['Today', 'Tomorrow', 'Day after tomorrow']
export const seed = {
  id: 204,
  i: 0,
  serviceId: 'ac-services',
  task: 0,
  area: 0,
  dayLabel: '8 days ago',
  tech: 'Arjun Mehta',
  providerId: 'prov-401',
  done: true,
  seed: true,
  type: 0,
}

export const labelOf = (r) => {
  if (r.taskLabel) return r.taskLabel
  if (Number.isInteger(r.i) && tasks[r.i] && Number.isInteger(r.task) && tasks[r.i][r.task]) {
    return tasks[r.i][r.task]
  }
  const svc = getServiceById(r.serviceId)
  return svc?.tasks[r.task]?.name || svc?.name || 'Home service'
}
export const reference = (r) => (r.seed ? 'AC-204' : r.ref || r.id)
export function visitDate(offset) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
export const availableSlots = (day, hour = new Date().getHours()) =>
  [0, 1, 2].filter((index) => day !== 0 || hour < [9, 12, 16][index])
export const stage = (r) =>
  r.cancel
    ? 'Cancelled'
    : r.done
      ? 'Completed'
      : r.tech
        ? 'Assigned'
        : r.type
          ? 'Under review'
          : 'Requested'
export const stageTone = (r) =>
  r.cancel
    ? 'cancelled'
    : r.done
      ? 'completed'
      : r.tech
        ? 'assigned'
        : r.type
          ? 'review'
          : 'pending'
export function stepForCategory({ category, detectedCategory, repeat, hasPrior = false }) {
  if (!repeat) return 'task'
  if (detectedCategory === -1) return 'repeat'
  if (category === detectedCategory) return 'repeat'
  return hasPrior ? 'repeat' : 'task'
}
export function validateFeedback({ stars, comment }) {
  const trimmed = typeof comment === 'string' ? comment.trim() : ''
  if (!stars && !trimmed) return 'Choose a star rating and add a comment.'
  if (!stars) return 'Choose a star rating before saving.'
  if (!trimmed) return 'Add a short comment about your visit.'
  return ''
}
export function breakdown(i, task) {
  const total = prices[i][task]
  return { total, advance, due: total - advance }
}
const SEED_AGE_MS = 8 * 86400000
function completedAt(r, now) {
  if (typeof r.finishedAt === 'number' && Number.isFinite(r.finishedAt)) return r.finishedAt
  if (r.seed) return now - SEED_AGE_MS
  return 0
}
export function daysLeft(r, now = Date.now()) {
  if (r.seed) return warrantyDays - 8
  if (typeof r.finishedAt !== 'number' || !Number.isFinite(r.finishedAt)) return null
  return Math.max(0, warrantyDays - Math.floor((now - r.finishedAt) / 86400000))
}
export function priorVisit(records, category, area, now = Date.now()) {
  return [...records, seed]
    .filter((r) => {
      if (!r.done || r.cancel || r.i !== category || r.area !== area) return false
      const left = daysLeft(r, now)
      return left === null || left > 0
    })
    .sort((a, b) => completedAt(b, now) - completedAt(a, now))[0]
}
export function expiredPriorVisit(records, category, area, now = Date.now()) {
  return [...records, seed]
    .filter((r) => {
      if (!r.done || r.cancel || r.i !== category || r.area !== area) return false
      return daysLeft(r, now) === 0
    })
    .sort((a, b) => completedAt(b, now) - completedAt(a, now))[0]
}
export function jobDate(job) {
  if (!job.finishedAt) return job.dayLabel
  return new Date(job.finishedAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
export function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
const isIntInRange = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
export function isValidRecord(r) {
  if (!isPlainObject(r)) return false
  if (typeof r.id !== 'number' || !Number.isFinite(r.id)) return false
  if (!isIntInRange(r.i, 0, services.length - 1)) return false
  if (!isIntInRange(r.task, 0, tasks[r.i].length - 1)) return false
  if (!isIntInRange(r.area, 0, areas.length - 1)) return false
  if (![0, 1, 2].includes(r.type)) return false
  if (typeof r.done !== 'boolean') return false
  if (r.day !== undefined && !isIntInRange(r.day, 0, days.length - 1)) return false
  if (r.time !== undefined && !isIntInRange(r.time, 0, slots.length - 1)) return false
  return true
}
function sanitizeRecord(r) {
  return {
    ...r,
    serviceId: typeof r.serviceId === 'string' ? r.serviceId : getServiceIdFromLegacyIndex(r.i),
    cancel: Boolean(r.cancel),
    tech: typeof r.tech === 'string' ? r.tech : '',
    q: typeof r.q === 'string' ? r.q.slice(0, 250) : '',
    dayLabel: typeof r.dayLabel === 'string' ? r.dayLabel : '',
    finishedAt:
      typeof r.finishedAt === 'number' && Number.isFinite(r.finishedAt) ? r.finishedAt : undefined,
    priorId: typeof r.priorId === 'number' && Number.isFinite(r.priorId) ? r.priorId : undefined,
    originalTech: typeof r.originalTech === 'string' ? r.originalTech : undefined,
  }
}
export function sanitizeState(raw) {
  const empty = { area: 0, records: [], reviews: {} }
  if (!isPlainObject(raw)) return { data: empty, recovered: true }
  let recovered = false
  const area = isIntInRange(raw.area, 0, areas.length - 1) ? raw.area : ((recovered = true), 0)
  let records = []
  if (Array.isArray(raw.records)) {
    records = raw.records.filter(isValidRecord).map(sanitizeRecord)
    if (records.length !== raw.records.length) recovered = true
  } else {
    recovered = true
  }
  const reviews = {}
  if (isPlainObject(raw.reviews)) {
    for (const [id, entry] of Object.entries(raw.reviews)) {
      if (
        isPlainObject(entry) &&
        isIntInRange(entry.stars, 1, 5) &&
        typeof entry.comment === 'string' &&
        entry.comment.trim().length > 0
      ) {
        reviews[id] = { stars: entry.stars, comment: entry.comment.trim().slice(0, 400) }
      } else {
        recovered = true
      }
    }
  } else {
    recovered = true
  }
  return { data: { area, records, reviews }, recovered }
}
