import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildKycChecklist,
  computeKycSummary,
  KYC_COPY,
  KYC_SAMPLE_ASSETS,
} from '../src/utils/providerKyc.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Submitted documents are never counted as verified', () => {
  const allSubmitted = {
    identity: { status: 'sample_submitted', fileName: 'demo-id.pdf' },
    address: { status: 'sample_submitted', fileName: 'demo-addr.pdf' },
    skills: { status: 'sample_submitted', fileName: 'demo-skill.pdf' },
  }
  const s = computeKycSummary(allSubmitted)
  assert.equal(s.submittedCount, 3)
  assert.equal(s.verifiedCount, 0)
  assert.equal(s.awaitingCount, 3)
  assert.equal(s.stage, 'submitted')
  assert.equal(s.verifiedPct, 0)
  assert.equal(s.submittedPct, 100)

  const partial = {
    identity: { status: 'sample_submitted' },
    address: { status: 'sample_submitted' },
    skills: { status: 'demo_verified' },
  }
  const p = computeKycSummary(partial)
  assert.equal(p.submittedCount, 3)
  assert.equal(p.verifiedCount, 1)
  assert.equal(p.awaitingCount, 2)
  assert.equal(p.stage, 'submitted')

  const allVerified = {
    identity: { status: 'demo_verified' },
    address: { status: 'demo_verified' },
    skills: { status: 'demo_verified' },
  }
  assert.equal(computeKycSummary(allVerified).stage, 'verified')
})

test('Replacing a verified sample resets it to submitted and preserves technician isolation', () => {
  let state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0].id
  const p2 = state.serviceProviders[1].id

  assert.equal(state.providerKyc[p1].skills.status, 'demo_verified')
  assert.equal(computeKycSummary(state.providerKyc[p2]).submittedCount, 0)

  state = platformReducer(state, {
    type: 'UPDATE_PROVIDER_KYC',
    payload: {
      providerId: p1,
      docKey: 'skills',
      status: 'sample_submitted',
      fileName: KYC_SAMPLE_ASSETS.skills.fileName,
    },
  })

  assert.equal(state.providerKyc[p1].skills.status, 'sample_submitted')
  assert.equal(computeKycSummary(state.providerKyc[p1]).verifiedCount, 0)
  assert.equal(computeKycSummary(state.providerKyc[p2]).submittedCount, 0)
})

test('English and Hindi dictionaries expose matching keys and safe sample assets', () => {
  const enKeys = Object.keys(KYC_COPY.en).sort()
  const hiKeys = Object.keys(KYC_COPY.hi).sort()
  assert.deepEqual(hiKeys, enKeys)
  assert.equal(KYC_COPY.hi.docs.identity.name, 'पहचान प्रमाण')
  assert.equal(KYC_COPY.hi.docs.address.name, 'पते का प्रमाण')
  assert.equal(KYC_COPY.hi.docs.skills.name, 'कौशल प्रमाणपत्र')

  const hiChecklist = buildKycChecklist({}, 'hi')
  assert.equal(hiChecklist[0].isNext, true)
  assert.equal(hiChecklist[0].name, 'पहचान प्रमाण')

  // Verify sample filenames contain zero real ID patterns (12-digit Aadhaar or PAN)
  for (const asset of Object.values(KYC_SAMPLE_ASSETS)) {
    const joined = `${asset.fileName} ${asset.sampleLines.en.join(' ')}`
    assert.equal(/\b\d{12}\b/.test(joined), false)
    assert.equal(/[A-Z]{5}\d{4}[A-Z]/.test(joined), false)
  }
})
