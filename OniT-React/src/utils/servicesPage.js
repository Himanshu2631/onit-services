// Pure helpers for the redesigned /services discovery experience.
// Reuses existing catalog, local NLP classification, and provider eligibility logic.

import { classifyService } from './classifier.js'
import { countOpenJobsForProvider } from './dispatch.js'

export const SERVICE_FILTERS = Object.freeze([
  { id: 'all', label: 'All Services', icon: 'LayoutGrid' },
  { id: 'repairs', label: 'Repairs', icon: 'Wrench' },
  { id: 'appliances', label: 'Appliances', icon: 'AirVent' },
  { id: 'security', label: 'Security', icon: 'ShieldCheck' },
  { id: 'pick-drop', label: 'Pick & Drop', icon: 'Truck' },
])

export const SERVICE_GROUP_MAP = Object.freeze({
  electrician: 'repairs',
  plumber: 'repairs',
  carpenter: 'repairs',
  'ro-services': 'appliances',
  'kitchen-appliances': 'appliances',
  'ac-services': 'appliances',
  cctv: 'security',
  'digital-lock': 'security',
  'pick-and-drop': 'pick-drop',
})

export function getServiceGroup(serviceId) {
  return SERVICE_GROUP_MAP[serviceId] || 'repairs'
}

export function getStartingPrice(service) {
  if (!service?.tasks?.length) return 0
  return Math.min(...service.tasks.map((t) => Number(t.price) || 0))
}

export function formatTaskExamples(service, maxItems = 3) {
  if (!service?.tasks?.length) return service?.summary || ''
  return service.tasks
    .slice(0, maxItems)
    .map((t) => t.name)
    .join(' · ')
}

function textMatchesQuery(text, q) {
  const lower = String(text || '').toLowerCase()
  if (!q) return true
  if (q.length <= 3 && /^[a-z0-9]+$/.test(q)) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`\\b${escaped}\\b`, 'i').test(lower)
  }
  return lower.includes(q)
}

export function getServiceFilterMatches(catalog = [], { group = 'all', query = '' } = {}) {
  const q = String(query || '').trim().toLowerCase()
  const detected = q.length >= 2 ? classifyService(q) : null
  const detectedId = detected?.serviceId || null

  return catalog.filter((svc) => {
    if (group !== 'all' && getServiceGroup(svc.id) !== group) return false
    if (!q) return true
    if (detectedId && svc.id === detectedId) return true
    return (
      textMatchesQuery(svc.name, q) ||
      textMatchesQuery(svc.shortDescription, q) ||
      textMatchesQuery(svc.summary, q) ||
      svc.tasks.some((t) => textMatchesQuery(t.name, q))
    )
  })
}

/**
 * Counts unique eligible professionals for a PIN (and optional serviceId) using
 * active PIN coverage, technician skill, online/available status, and maxOpenJobs capacity.
 */
export function getEligibleProviders({
  providers = [],
  jobs = [],
  pincode = '',
  pinCoverage = [],
  serviceId = '',
} = {}) {
  const cleanPin = String(pincode || '').replace(/\D/g, '').slice(0, 6)
  if (cleanPin.length !== 6) return []

  const coverageEntry = pinCoverage.find((entry) => entry.pincode === cleanPin)
  if (!coverageEntry || !coverageEntry.active) return []

  const seenIds = new Set()
  const eligible = []

  for (const provider of providers) {
    if (!provider?.id || seenIds.has(provider.id)) continue
    if (provider.availability !== 'available') continue
    if (!provider.pincodes?.includes(cleanPin)) continue
    if (serviceId && !provider.skills?.includes(serviceId)) continue

    const openJobs = countOpenJobsForProvider(provider, jobs)
    const maxJobs = provider.maxOpenJobs ?? 4
    if (openJobs >= maxJobs) continue

    seenIds.add(provider.id)
    eligible.push(provider)
  }

  return eligible
}

/**
 * Returns up to 5 task-level autocomplete suggestions using catalogue tasks
 * and the existing English / Hinglish classifier.
 */
export function getSearchSuggestions(catalog = [], query = '', limit = 5) {
  const q = String(query || '').trim()
  if (q.length < 2) return []
  const lower = q.toLowerCase()
  const suggestions = []
  const seen = new Set()

  const pushTask = (svc, taskIdx, kind, repeat = false) => {
    const task = svc.tasks?.[taskIdx]
    if (!task) return
    const key = `${svc.id}:${taskIdx}`
    if (seen.has(key)) return
    seen.add(key)
    suggestions.push({
      key,
      serviceId: svc.id,
      serviceName: svc.name,
      taskIndex: taskIdx,
      label: task.name,
      category: svc.name,
      price: Number.isFinite(Number(task.price)) ? Number(task.price) : null,
      repeat,
      subtitle: repeat
        ? `${svc.name} · Possible repeat issue`
        : svc.name,
      kind,
    })
  }

  // 1. Intelligent English / Hinglish classification match — prioritize inferred task
  const detected = classifyService(q)
  if (detected?.serviceId) {
    const svc = catalog.find((s) => s.id === detected.serviceId)
    if (svc && svc.tasks?.length) {
      const taskIdx = Number.isInteger(detected.taskIndex)
        ? Math.min(Math.max(0, detected.taskIndex), svc.tasks.length - 1)
        : 0
      pushTask(svc, taskIdx, 'smart', Boolean(detected.repeat))
    }
  }

  // 2. Direct task-name matches across all services
  for (const svc of catalog) {
    svc.tasks?.forEach((task, idx) => {
      if (textMatchesQuery(task.name, lower)) {
        pushTask(svc, idx, 'task')
      }
    })
  }

  // 3. When a category name matches (e.g. "AC", "Plumber"), surface its catalogue tasks
  for (const svc of catalog) {
    if (
      textMatchesQuery(svc.name, lower) ||
      textMatchesQuery(svc.shortDescription, lower) ||
      svc.id === detected?.serviceId
    ) {
      svc.tasks?.forEach((_, idx) => pushTask(svc, idx, 'service'))
    }
  }

  return suggestions.slice(0, limit)
}
