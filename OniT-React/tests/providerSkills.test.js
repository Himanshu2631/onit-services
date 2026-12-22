import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildAddedSkillsPayload,
  buildRemovedSkillPayload,
  computeSkillsSummary,
  enrichProviderSkills,
  filterAndSplitSkills,
} from '../src/utils/providerSkills.js'
import { checkProviderEligibility } from '../src/utils/dispatch.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Skills summary, search aliases and primary-first sorting match catalog accurately', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]
  const enriched = enrichProviderSkills({ provider: p1 })
  const summary = computeSkillsSummary(enriched)

  assert.equal(summary.selectedCount, 3)
  assert.equal(summary.availableCount, 6)
  assert.equal(summary.primarySkill.id, 'ac-services')

  const split = filterAndSplitSkills(enriched, '')
  assert.equal(split.selected[0].id, 'ac-services')
  assert.equal(split.selected[0].isPrimary, true)

  // Search by keyword / alias
  assert.equal(filterAndSplitSkills(enriched, 'water purifier').selected[0].id, 'ro-services')
  assert.equal(filterAndSplitSkills(enriched, 'electrical').available[0].id, 'electrician')
  assert.equal(filterAndSplitSkills(enriched, 'zzzz-none').matchCount, 0)
})

test('Adding and removing skills prevent duplicates, enforce minimum 1, and update primary safely', () => {
  let state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]
  const p2 = state.serviceProviders[1]

  // Duplicate add keeps unique set
  const dup = buildAddedSkillsPayload(p1, 'ac-services')
  assert.equal(dup.skills.filter((s) => s === 'ac-services').length, 1)

  // Add electrician
  const added = buildAddedSkillsPayload(p1, 'electrician')
  state = platformReducer(state, {
    type: 'UPDATE_PROVIDER_SKILLS',
    payload: { providerId: p1.id, skills: added.skills, primarySkill: added.primarySkill },
  })
  assert.equal(
    state.serviceProviders.find((p) => p.id === p1.id).skills.includes('electrician'),
    true,
  )
  // Other technician isolated
  assert.deepEqual(
    state.serviceProviders.find((p) => p.id === p2.id).skills,
    p2.skills,
  )

  // Remove primary skill with replacement primary
  const updatedP1 = state.serviceProviders.find((p) => p.id === p1.id)
  const removed = buildRemovedSkillPayload(updatedP1, 'ac-services', 'ro-services')
  assert.equal(removed.primarySkill, 'ro-services')
  state = platformReducer(state, {
    type: 'UPDATE_PROVIDER_SKILLS',
    payload: { providerId: p1.id, skills: removed.skills, primarySkill: removed.primarySkill },
  })
  const finalP1 = state.serviceProviders.find((p) => p.id === p1.id)
  assert.equal(finalP1.primarySkill, 'ro-services')
  assert.equal(finalP1.skills.includes('ac-services'), false)

  // Minimum 1 skill enforced
  assert.equal(buildRemovedSkillPayload({ skills: ['ro-services'], primarySkill: 'ro-services' }, 'ro-services'), null)
})

test('Skill updates immediately reflect in assignment eligibility without touching existing jobs', () => {
  let state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]
  const elecJob = { serviceId: 'electrician', pincode: '201014', status: 'requested' }

  const beforeActiveCount = state.jobs.filter((j) => j.assignedProviderId === p1.id).length
  assert.equal(checkProviderEligibility(p1, elecJob, state.jobs).eligible, false)

  // Add electrician skill -> eligible for future job
  state = platformReducer(state, {
    type: 'UPDATE_PROVIDER_SKILLS',
    payload: { providerId: p1.id, skills: [...p1.skills, 'electrician'], primarySkill: p1.primarySkill },
  })
  const nextP1 = state.serviceProviders.find((p) => p.id === p1.id)
  assert.equal(checkProviderEligibility(nextP1, elecJob, state.jobs).eligible, true)

  // Existing jobs untouched
  assert.equal(
    state.jobs.filter((j) => j.assignedProviderId === p1.id).length,
    beforeActiveCount,
  )

  // Persistence round-trip
  const parsed = JSON.parse(JSON.stringify(state))
  assert.equal(parsed.serviceProviders.find((p) => p.id === p1.id).skills.includes('electrician'), true)
})
