// Pure helpers for the redesigned Partner Dashboard My Skills page.
// Reuses serviceCatalog directly — never invents categories, certifications, or demand figures.

import { serviceCatalog } from '../data/catalog.js'

const SKILL_ALIASES = Object.freeze({
  'ac-services': 'ac air conditioner cooling split inverter gas service repair',
  'ro-services': 'ro water purifier filter uv membrane servicing',
  'kitchen-appliances': 'chimney kitchen appliance washing machine fridge microwave',
  electrician: 'electrical electrician fan light switch socket wiring mcb',
  plumber: 'plumbing plumber tap pipe leak drain bathroom',
  carpenter: 'carpentry carpenter door hinge furniture shelf wood',
  cctv: 'cctv security camera dvr nvr surveillance',
  'digital-lock': 'digital lock smart lock keypad biometric door access',
  'pick-and-drop': 'pick drop pickup delivery appliance transport',
})

export function enrichProviderSkills({ provider, catalog = serviceCatalog } = {}) {
  const skillSet = new Set(Array.isArray(provider?.skills) ? provider.skills : [])
  const fallbackPrimary = Array.isArray(provider?.skills) ? provider.skills[0] || '' : ''
  const primaryId = skillSet.has(provider?.primarySkill) ? provider.primarySkill : fallbackPrimary

  return (Array.isArray(catalog) ? catalog : []).map((svc) => {
    const isSelected = skillSet.has(svc.id)
    const isPrimary = isSelected && svc.id === primaryId
    const taskNames = (Array.isArray(svc.tasks) ? svc.tasks : []).map((t) => t.name)
    const description = svc.summary || svc.shortDescription || ''
    const searchHaystack = [
      svc.name,
      svc.shortDescription,
      svc.summary,
      ...taskNames,
      SKILL_ALIASES[svc.id] || '',
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return {
      ...svc,
      isSelected,
      isPrimary,
      description,
      taskNames,
      searchHaystack,
    }
  })
}

export function computeSkillsSummary(enrichedSkills = []) {
  const list = Array.isArray(enrichedSkills) ? enrichedSkills : []
  const selected = list.filter((s) => s.isSelected)
  const available = list.filter((s) => !s.isSelected)
  const primary = selected.find((s) => s.isPrimary) || selected[0] || null

  return {
    totalCount: list.length,
    selectedCount: selected.length,
    availableCount: available.length,
    primarySkill: primary,
    allAdded: list.length > 0 && available.length === 0,
  }
}

export function filterAndSplitSkills(enrichedSkills = [], search = '') {
  const q = String(search || '').trim().toLowerCase()
  const matches = (Array.isArray(enrichedSkills) ? enrichedSkills : []).filter(
    (s) => !q || s.searchHaystack.includes(q),
  )

  const selected = matches
    .filter((s) => s.isSelected)
    .sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1
      return a.name.localeCompare(b.name)
    })

  const available = matches
    .filter((s) => !s.isSelected)
    .sort((a, b) => a.name.localeCompare(b.name))

  return {
    selected,
    available,
    matchCount: matches.length,
  }
}

export function buildAddedSkillsPayload(provider, skillId, catalog = serviceCatalog) {
  const validIds = new Set((Array.isArray(catalog) ? catalog : []).map((s) => s.id))
  if (!validIds.has(skillId)) return null
  const current = Array.isArray(provider?.skills) ? provider.skills : []
  const nextSkills = [...new Set([...current, skillId])].filter((id) => validIds.has(id))
  const nextPrimary = nextSkills.includes(provider?.primarySkill)
    ? provider.primarySkill
    : nextSkills[0]
  return { skills: nextSkills, primarySkill: nextPrimary }
}

export function buildRemovedSkillPayload(provider, skillId, replacementPrimaryId = '') {
  const current = Array.isArray(provider?.skills) ? provider.skills : []
  const nextSkills = current.filter((id) => id !== skillId)
  if (nextSkills.length === 0) return null
  let nextPrimary = provider?.primarySkill || nextSkills[0]
  if (nextPrimary === skillId || !nextSkills.includes(nextPrimary)) {
    nextPrimary = nextSkills.includes(replacementPrimaryId)
      ? replacementPrimaryId
      : nextSkills[0]
  }
  return { skills: nextSkills, primarySkill: nextPrimary }
}
