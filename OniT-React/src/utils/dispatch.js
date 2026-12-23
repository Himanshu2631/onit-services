// Technician eligibility and ordering.
// Preserves legacy rank(r, records) for existing Support Desk & unit tests,
// AND adds provider-ID based eligibility checks for the multi-role workflow.

import { filterSupportedServiceIds } from '../data/catalog.js'

const people = [
  ['Arjun Mehta', [0, 4], [2.2, 6, 4], 1],
  ['Neeraj Singh', [0, 2, 4], [1.4, 2, 3], 2],
  ['Vikram Jain', [0, 2, 5], [5, 3.2, 2.4], 0],
  ['Tarun Saini', [1, 5], [1.8, 2, 3], 1],
  ['Ajay Verma', [1, 2, 4, 5], [4, 1, 1.5], 0],
  ['Ritu Kumar', [3], [2.4, 3.2, 4], 1],
  ['Pooja Roy', [3], [3.6, 1.8, 2], 0],
]

export function rank(r, records) {
  return people
    .filter((t) => t[1].includes(r.i))
    .map(([name, skills, dist, base]) => {
      const jobs = base + records.filter((c) => c.tech === name && !c.done).length
      const km = dist[r.area],
        same = r.type === 1 && name === (r.originalTech || 'Arjun Mehta')
      return { name, km, jobs, same, score: km + jobs * 1.2 - (same ? 2 : 0) }
    })
    .filter((t) => t.jobs < 4)
    .sort((a, b) => a.score - b.score)
}

const ACTIVE_STATUSES = new Set(['assigned', 'accepted', 'in_progress'])

export function countOpenJobsForProvider(provider, jobs = []) {
  const dynamicCount = jobs.filter(
    (j) => j.assignedProviderId === provider.id && ACTIVE_STATUSES.has(j.status),
  ).length
  return (provider.baseOpenJobs || 0) + dynamicCount
}

export function checkProviderEligibility(provider, job, jobs = []) {
  const reasons = []
  if (!provider || !job) return { eligible: false, reasons: ['Missing provider or job'] }
  if (!provider.skills?.includes(job.serviceId)) {
    reasons.push('Missing required service skill')
  }
  const coversLocation =
    (job.pincode && provider.pincodes?.includes(job.pincode)) ||
    (Number.isInteger(job.areaIndex) && provider.distanceByArea?.[job.areaIndex] !== undefined)
  if (!coversLocation) {
    reasons.push('Outside provider PIN/area coverage')
  }
  if (provider.availability !== 'available') {
    reasons.push('Provider currently unavailable')
  }
  if (job.rejectedByProviderIds?.includes(provider.id)) {
    reasons.push('Provider previously rejected this job')
  }
  const openJobs = countOpenJobsForProvider(provider, jobs)
  const maxJobs = provider.maxOpenJobs ?? 4
  if (openJobs >= maxJobs) {
    reasons.push('At maximum open workload')
  }
  return { eligible: reasons.length === 0, reasons, openJobs }
}

export function rankEligibleProviders(providers = [], job, jobs = []) {
  return providers
    .map((provider) => {
      const check = checkProviderEligibility(provider, job, jobs)
      const km = Number.isInteger(job.areaIndex)
        ? (provider.distanceByArea?.[job.areaIndex] ?? 5)
        : 5
      const same = Boolean(job.originalProviderId && provider.id === job.originalProviderId)
      return {
        provider,
        km,
        openJobs: check.openJobs,
        same,
        eligible: check.eligible,
        reasons: check.reasons,
        score: km + check.openJobs * 1.2 - (same ? 2 : 0),
      }
    })
    .filter((entry) => entry.eligible)
    .sort((a, b) => a.score - b.score)
}

// Public-safe technician search: filters by category, skill, availability, and PIN code,
// and explicitly strips personal contact details (phone, email) from returned records.
export function searchPublicTechnicians(providers = [], filters = {}) {
  const { serviceId, skill, availability, pincode } = filters
  return providers
    .filter((provider) => {
      if (serviceId && !provider.skills?.includes(serviceId)) return false
      if (skill && !provider.skills?.includes(skill)) return false
      if (availability && provider.availability !== availability) return false
      if (pincode && !provider.pincodes?.includes(pincode)) return false
      return true
    })
    .map(({ id, name, skills, pincodes, availability: avail, sampleRating }) => ({
      id,
      name,
      skills: filterSupportedServiceIds(skills),
      pincodes: [...(pincodes || [])],
      availability: avail,
      sampleRating: sampleRating ?? null,
    }))
}
