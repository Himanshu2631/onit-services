// Pure configuration & helpers for the interactive homepage How It Works walkthrough.
// Derives AC task pricing and sample professional identity directly from existing catalog/mockData.
// Never mutates application state, PIN coverage, auth sessions, or localStorage.

import { getServiceById } from '../data/catalog.js'
import { serviceProviders } from '../data/mockData.js'

export const WALKTHROUGH_QUERY = 'AC cooling nahi kar raha'
export const WALKTHROUGH_LOCATION = 'Indirapuram, 201014'
export const WALKTHROUGH_REF = '#AC-DEMO'

export const WALKTHROUGH_SLOTS = Object.freeze([
  '9 AM – 12 PM',
  '12 PM – 3 PM',
  '3 PM – 6 PM',
])

export const TRACKING_STAGES = Object.freeze([
  'Requested',
  'Assigned',
  'Accepted',
  'In Progress',
  'Completed',
])

export const WALKTHROUGH_STEPS = Object.freeze([
  {
    index: 0,
    num: '01',
    shortLabel: '01 Search',
    title: 'Tell us what you need',
    description:
      'Describe your problem in English or Hinglish and find the right service.',
    durationMs: 3800,
  },
  {
    index: 1,
    num: '02',
    shortLabel: '02 Schedule',
    title: 'Choose your visit',
    description:
      'Review estimated pricing and select a convenient date and time.',
    durationMs: 3800,
  },
  {
    index: 2,
    num: '03',
    shortLabel: '03 Track',
    title: 'Track your service',
    description:
      'Follow your booking from professional assignment to completion.',
    durationMs: 4500,
  },
])

export function getWalkthroughAcData() {
  const acService = getServiceById('ac-services')
  const coolingTask =
    acService?.tasks?.find((t) => t.id === 'ac-cooling') || acService?.tasks?.[0] || null
  const pro =
    serviceProviders.find((p) => Array.isArray(p.skills) && p.skills.includes('ac-services')) ||
    serviceProviders[0] ||
    null

  return {
    serviceId: acService?.id || 'ac-services',
    serviceName: acService?.name || 'AC Services',
    taskName: coolingTask?.name || 'Cooling check',
    taskPrice: Number.isFinite(Number(coolingTask?.price)) ? Number(coolingTask.price) : 0,
    professionalName: pro?.name || 'Demo Technician',
    professionalRole: 'AC service professional',
  }
}

export function getWalkthroughDateOptions(baseDate = new Date()) {
  const start = new Date(baseDate.getTime())
  start.setHours(12, 0, 0, 0)
  return [0, 1, 2, 3].map((offset) => {
    const d = new Date(start.getTime() + offset * 86400000)
    const dayLabel =
      offset === 0
        ? 'Today'
        : offset === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-IN', { weekday: 'long' })
    const shortDate = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    return {
      offset,
      dayLabel,
      shortDate,
      fullLabel: offset <= 1 ? `${dayLabel}, ${shortDate}` : `${dayLabel}, ${shortDate}`,
    }
  })
}

export function getNextWalkthroughStep(current, total = WALKTHROUGH_STEPS.length) {
  if (!Number.isInteger(total) || total <= 0) return 0
  return (((Number.isInteger(current) ? current : 0) + 1) % total + total) % total
}

export function getStepDuration(stepIndex) {
  return WALKTHROUGH_STEPS[stepIndex]?.durationMs || 6000
}

export function shouldWalkthroughAutoPlay({
  isInView,
  isTabHidden,
  userPaused,
  reducedMotion,
}) {
  return Boolean(isInView && !isTabHidden && !userPaused && !reducedMotion)
}
