export const services = [
  [
    'Home repairs & maintenance',
    'Tell us what needs fixing, from a leaking tap to a faulty socket. Choose a visit time and follow the repair in your bookings.',
    'Plumbing repair',
    'Track a sample visit',
    0,
  ],
  [
    'Installations & setup',
    'Arrange an AC installation, a new water purifier or a security camera setup. Businesses can coordinate visits across multiple sites.',
    'AC installation',
    'Explore multi-site requests',
    1,
  ],
  [
    'After-sales & warranty support',
    'Manufacturers can check warranty details, assign a technician and follow a case through to completion.',
    'Appliance inspection',
    'Try a warranty check',
    2,
  ],
  [
    'Appliance pickup & delivery',
    'For appliances that need a service centre, coordinate collection and return in supported areas.',
    'Appliance collection',
    'See the professional’s view',
    3,
  ],
]

export const roles = [
  {
    key: 'customer',
    tabLabel: 'Customers',
    heading: 'Follow your repair from start to finish.',
    description:
      'Pick a time that works for you. Once the visit is booked, see who’s coming and what happens next.',
    features: [
      'Choose a preferred professional.',
      'Track your service and request follow-up help.',
    ],
    panelTitle: 'My booking',
    dashboardTo: '/login/customer',
  },
  {
    key: 'client',
    tabLabel: 'Businesses',
    heading: 'Keep every location in view.',
    description:
      'See which service requests still need attention across your offices, stores and customer sites.',
    features: [
      'Submit multiple requests in one file.',
      'Monitor tickets and invoices by location.',
    ],
    panelTitle: 'Northgate Workspace',
    dashboardTo: '/login/client',
  },
  {
    key: 'oem',
    tabLabel: 'Manufacturers',
    heading: 'See what a warranty covers.',
    description:
      'Check product records before arranging a visit. When a purchase date is missing, the case needs a manual review.',
    features: [
      'Review coverage at the date of request.',
      'Coordinate parts and technician assignments.',
    ],
    panelTitle: 'BreezeLine Appliances',
    dashboardTo: '/login/oem',
  },
  {
    key: 'provider',
    tabLabel: 'Professionals',
    heading: 'Choose when you take jobs.',
    description:
      'Switch your availability and review incoming assignments that match your skills and service area.',
    features: [
      'Accept jobs and update their status.',
      'Track completed work and earnings.',
    ],
    panelTitle: 'My workday',
    dashboardTo: '/login/provider',
  },
]

export const images = ['repairs', 'installations', 'after-sales', 'pickup']

export const stages = ['Requested', 'Assigned', 'Accepted', 'In progress', 'Completed']

export const progress = [
  'Your booking is awaiting assignment.',
  'Ajay Verma has been assigned.',
  'Ajay Verma accepted the visit.',
  'Ajay Verma has started work on your repair.',
  'Visit complete. You can now rate the service.',
]

export const CORPORATE_SUMMARY = Object.freeze({
  total: 48,
  active: 7,
  completed: 38,
  cancelled: 3,
  outstanding: 598,
  overdue: 349,
})

export const CORPORATE_FILTERS = Object.freeze([
  { id: 'all', label: 'All requests' },
  { id: 'active', label: 'Active' },
  { id: 'resolved', label: 'Resolved' },
])

export function getCorporatePreviewView(filterId = 'all') {
  if (filterId === 'active') {
    return {
      count: CORPORATE_SUMMARY.active,
      title: `${CORPORATE_SUMMARY.active} active tickets`,
      detail: '3 requests awaiting assignment. Urgent ticket #CL-305 needs attention.',
      meta: 'Indirapuram & Sector 62 sites',
    }
  }
  if (filterId === 'resolved') {
    return {
      count: CORPORATE_SUMMARY.completed,
      title: `${CORPORATE_SUMMARY.completed} completed visits`,
      detail: 'Example · #CL-302 · Wiring inspection completed at Sector 62 HQ.',
      meta: `${CORPORATE_SUMMARY.cancelled} cancelled separately`,
    }
  }
  return {
    count: CORPORATE_SUMMARY.total,
    title: `${CORPORATE_SUMMARY.total} total requests`,
    detail: `${CORPORATE_SUMMARY.active} active · ${CORPORATE_SUMMARY.completed} completed · ${CORPORATE_SUMMARY.cancelled} cancelled`,
    meta: 'Across 3 business locations',
  }
}

export const cases = [
  {
    id: '#OEM-401',
    status: 'Pending verification',
    tone: 'pending',
    model: 'BL-RO-UV7',
    reason: 'Purchase date missing. Request proof of purchase for manual review.',
  },
  {
    id: '#OEM-403',
    status: 'In warranty',
    tone: 'in',
    model: 'BL-AC15-INV',
    reason: 'Within the 12-month warranty period at the time of the request.',
  },
  {
    id: '#OEM-407',
    status: 'Out of warranty',
    tone: 'out',
    model: 'BL-AC15-INV',
    reason: 'The 12-month warranty period had ended before this request.',
  },
]

export function cycle(index, length) {
  if (!Number.isInteger(length) || length <= 0) return 0
  return ((index % length) + length) % length
}
