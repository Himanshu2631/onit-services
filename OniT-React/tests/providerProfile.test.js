import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCustomerPreviewData,
  computeProviderProfileCompleteness,
  extractProfileDraft,
  getProviderKycStatus,
  getProviderLocationLabel,
  getProviderSpecialisation,
  isProviderProfileDirty,
  PROFILE_LIMITS,
  validateProviderProfileDraft,
} from '../src/utils/providerProfile.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Profile validation and dirty checks enforce existing reducer rules and limits', () => {
  const saved = { name: 'Arjun Mehta', phone: '+91 98400 40001', email: 'arjun@demo.example', bio: '' }
  assert.equal(isProviderProfileDirty(saved, saved), false)
  assert.equal(isProviderProfileDirty({ ...saved, bio: 'AC specialist' }, saved), true)

  assert.equal(validateProviderProfileDraft(saved).valid, true)
  assert.equal(validateProviderProfileDraft({ ...saved, name: 'A' }).valid, false)
  assert.equal(validateProviderProfileDraft({ ...saved, email: 'not-an-email' }).valid, false)
  assert.equal(validateProviderProfileDraft({ ...saved, phone: '123' }).valid, false)
  assert.equal(
    validateProviderProfileDraft({ ...saved, bio: 'x'.repeat(PROFILE_LIMITS.bioMax + 1) }).valid,
    false,
  )
})

test('KYC status never equates sample submissions with verification', () => {
  const submittedOnly = getProviderKycStatus({
    identity: { status: 'sample_submitted' },
    address: { status: 'sample_submitted' },
    skills: { status: 'sample_submitted' },
  })
  assert.equal(submittedOnly.key, 'submitted')
  assert.equal(submittedOnly.badgeLabel, null)
  assert.equal(submittedOnly.verifiedCount, 0)

  const partial = getProviderKycStatus({
    identity: { status: 'sample_submitted' },
    address: { status: 'sample_submitted' },
    skills: { status: 'demo_verified' },
  })
  assert.equal(partial.key, 'partially_verified')
  assert.equal(partial.badgeLabel, 'Skill verified (demo)')

  const allVerified = getProviderKycStatus({
    identity: { status: 'demo_verified' },
    address: { status: 'demo_verified' },
    skills: { status: 'demo_verified' },
  })
  assert.equal(allVerified.key, 'verified')
  assert.equal(allVerified.badgeLabel, 'Verified (demo)')
})

test('Customer preview strictly strips private contact and internal fields', () => {
  const state = buildInitialPlatformState()
  const p = state.serviceProviders[0]
  const preview = buildCustomerPreviewData({
    provider: { ...p, bio: 'Split AC and cooling specialist.' },
    kycRecord: state.providerKyc[p.id],
    reviewStats: { average: null, count: 0 },
    totalCompleted: 4,
  })

  assert.equal('phone' in preview, false)
  assert.equal('email' in preview, false)
  assert.equal('payoutRatio' in preview, false)
  assert.equal('pincodes' in preview, false)
  assert.equal(preview.name, p.name)
  assert.equal(preview.verifiedBadge, 'Skill verified (demo)')
  assert.equal(preview.ratingIsSample, true)
  assert.equal(preview.totalCompleted, 4)
})

test('Completeness and technician isolation update accurately across profile edits', () => {
  let state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]
  const p2 = state.serviceProviders[1]

  const before = computeProviderProfileCompleteness({
    provider: p1,
    kycRecord: state.providerKyc[p1.id],
  })
  assert.equal(before.completedCount, 5) // missing bio
  assert.equal(before.items.find((i) => i.key === 'bio').done, false)

  state = platformReducer(state, {
    type: 'UPDATE_PROVIDER_PROFILE',
    payload: { providerId: p1.id, name: 'Arjun M.', phone: p1.phone, email: p1.email, bio: 'AC expert' },
  })
  const updated1 = state.serviceProviders.find((p) => p.id === p1.id)
  const unchanged2 = state.serviceProviders.find((p) => p.id === p2.id)
  assert.equal(updated1.bio, 'AC expert')
  assert.equal(unchanged2.name, p2.name)
  assert.equal(
    computeProviderProfileCompleteness({
      provider: updated1,
      kycRecord: state.providerKyc[p1.id],
    }).pct,
    100,
  )
  assert.match(getProviderSpecialisation(updated1), /AC/)
  assert.ok(getProviderLocationLabel(updated1, state.pincodeCoverage).length > 0)
  assert.equal(extractProfileDraft(updated1).name, 'Arjun M.')
})
