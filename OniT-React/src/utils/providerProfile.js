// Pure helpers for the redesigned Partner Dashboard My Profile page.
// Reuses existing catalog, initials, and KYC progress definitions.
// Strictly isolates private fields from the customer-facing preview.

import { filterSupportedServiceIds, getServiceById } from '../data/catalog.js'
import { getPersonInitials } from './clientProfile.js'
import { computeKycProgress, KYC_DOC_SLOTS } from './providerAnalytics.js'

export { getPersonInitials, computeKycProgress, KYC_DOC_SLOTS }

export const PROFILE_LIMITS = Object.freeze({
  nameMax: 80,
  phoneMax: 20,
  emailMax: 120,
  bioMax: 240,
})

// Predefined sample avatar presets (zero external image URLs or real photo uploads).
export const SAMPLE_AVATARS = Object.freeze([
  { id: 'initials', label: 'Initials', bg: 'rgba(101, 224, 204, 0.16)', border: 'rgba(101, 224, 204, 0.55)', fg: '#e9fffb' },
  { id: 'teal', label: 'Deep Teal', bg: '#00766c', border: '#65e0cc', fg: '#ffffff' },
  { id: 'emerald', label: 'Emerald', bg: '#0f766e', border: '#99f6e4', fg: '#f0fdfa' },
  { id: 'slate', label: 'Slate Blue', bg: '#1e4e79', border: '#93c5fd', fg: '#eff6ff' },
  { id: 'amber', label: 'Warm Amber', bg: '#b45309', border: '#fcd34d', fg: '#fffbeb' },
  { id: 'forest', label: 'Forest', bg: '#166534', border: '#86efac', fg: '#f0fdf4' },
])

export function getSampleAvatarPreset(avatarId) {
  return SAMPLE_AVATARS.find((a) => a.id === avatarId) || SAMPLE_AVATARS[0]
}

export function getProviderServiceAreas(provider, pincodeCoverage = []) {
  const pins = Array.isArray(provider?.pincodes) ? provider.pincodes.filter(Boolean) : []
  const covMap = new Map(
    (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).map((c) => [c.pincode, c]),
  )
  return pins.map((pincode) => {
    const cov = covMap.get(pincode)
    return {
      pincode,
      areaName: cov?.areaName || `PIN ${pincode}`,
      city: cov?.city || '',
    }
  })
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function getProviderSpecialisation(provider) {
  const skills = filterSupportedServiceIds(provider?.skills)
  const primaryId =
    provider?.primarySkill && skills.includes(provider.primarySkill)
      ? provider.primarySkill
      : skills[0] || ''
  if (!primaryId) return 'Service Professional'
  const svcName = getServiceById(primaryId)?.name
  return svcName ? `${svcName} Specialist` : 'Service Professional'
}

export function getProviderSkillNames(provider) {
  const skills = filterSupportedServiceIds(provider?.skills)
  const primaryId =
    provider?.primarySkill && skills.includes(provider.primarySkill)
      ? provider.primarySkill
      : skills[0]
  return skills.map((id) => ({
    id,
    name: getServiceById(id)?.name || id,
    isPrimary: id === primaryId,
  }))
}

export function getProviderLocationLabel(provider, pincodeCoverage = []) {
  const pins = Array.isArray(provider?.pincodes) ? provider.pincodes.filter(Boolean) : []
  if (pins.length === 0) return 'No service area configured'

  const covMap = new Map(
    (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).map((c) => [c.pincode, c]),
  )
  const firstEntry = covMap.get(pins[0])
  const firstName = firstEntry?.areaName || `PIN ${pins[0]}`
  if (pins.length === 1) return firstEntry?.city ? `${firstName}, ${firstEntry.city}` : firstName
  return `${firstName} + ${pins.length - 1} more ${pins.length - 1 === 1 ? 'area' : 'areas'}`
}

// Never treats `sample_submitted` as verified.
export function getProviderKycStatus(kycRecord = {}) {
  const progress = computeKycProgress(kycRecord)
  const statuses = KYC_DOC_SLOTS.map((slot) => kycRecord?.[slot.key]?.status || 'not_submitted')
  const verifiedCount = statuses.filter((s) => s === 'demo_verified').length
  const skillVerified = kycRecord?.skills?.status === 'demo_verified'

  if (verifiedCount === KYC_DOC_SLOTS.length) {
    return {
      key: 'verified',
      badgeLabel: 'Verified (demo)',
      summaryLabel: 'All sample docs verified',
      tone: 'verified',
      verifiedCount,
      skillVerified: true,
      progress,
    }
  }
  if (verifiedCount > 0) {
    return {
      key: 'partially_verified',
      badgeLabel: skillVerified ? 'Skill verified (demo)' : `${verifiedCount}/${KYC_DOC_SLOTS.length} verified (demo)`,
      summaryLabel: `${progress.completedCount}/${progress.total} submitted · ${verifiedCount} demo verified`,
      tone: 'partial',
      verifiedCount,
      skillVerified,
      progress,
    }
  }
  if (progress.completedCount > 0) {
    return {
      key: 'submitted',
      badgeLabel: null, // Never show verified badge for unverified submissions
      summaryLabel: `${progress.completedCount}/${progress.total} submitted (pending review)`,
      tone: 'submitted',
      verifiedCount: 0,
      skillVerified: false,
      progress,
    }
  }
  return {
    key: 'pending',
    badgeLabel: null,
    summaryLabel: `0/${progress.total} documents submitted`,
    tone: 'pending',
    verifiedCount: 0,
    skillVerified: false,
    progress,
  }
}

export function extractProfileDraft(provider) {
  return {
    name: String(provider?.name || ''),
    phone: String(provider?.phone || ''),
    email: String(provider?.email || ''),
    bio: String(provider?.bio || ''),
  }
}

export function isProviderProfileDirty(draft = {}, saved = {}) {
  return (
    String(draft.name ?? '') !== String(saved.name ?? '') ||
    String(draft.phone ?? '') !== String(saved.phone ?? '') ||
    String(draft.email ?? '') !== String(saved.email ?? '') ||
    String(draft.bio ?? '') !== String(saved.bio ?? '')
  )
}

export function validateProviderProfileDraft(draft = {}) {
  const name = String(draft.name ?? '').trim()
  const phone = String(draft.phone ?? '').trim()
  const email = String(draft.email ?? '').trim()
  const bio = String(draft.bio ?? '').trim()
  const errors = {}

  if (name.length < 2) {
    errors.name = 'Enter a display name (at least 2 characters).'
  } else if (name.length > PROFILE_LIMITS.nameMax) {
    errors.name = `Display name must be ${PROFILE_LIMITS.nameMax} characters or fewer.`
  }

  if (phone) {
    if (phone.length > PROFILE_LIMITS.phoneMax) {
      errors.phone = `Phone number must be ${PROFILE_LIMITS.phoneMax} characters or fewer.`
    } else if (phone.replace(/\D/g, '').length < 7) {
      errors.phone = 'Enter a valid phone number.'
    }
  }

  if (email) {
    if (email.length > PROFILE_LIMITS.emailMax) {
      errors.email = `Email address must be ${PROFILE_LIMITS.emailMax} characters or fewer.`
    } else if (!EMAIL_RE.test(email)) {
      errors.email = 'Enter a valid email address.'
    }
  }

  if (bio.length > PROFILE_LIMITS.bioMax) {
    errors.bio = `Bio must be ${PROFILE_LIMITS.bioMax} characters or fewer.`
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: { name, phone, email, bio },
  }
}

// Calculates profile completeness strictly from supported fields.
// Does NOT equate document submission with verification or imply job guarantees.
export function computeProviderProfileCompleteness({ provider, kycRecord = {} } = {}) {
  const hasName = String(provider?.name || '').trim().length >= 2
  const hasContact =
    String(provider?.phone || '').trim().length >= 7 &&
    EMAIL_RE.test(String(provider?.email || '').trim())
  const hasBio = String(provider?.bio || '').trim().length > 0
  const hasSkills = Array.isArray(provider?.skills) && provider.skills.length > 0
  const hasAreas = Array.isArray(provider?.pincodes) && provider.pincodes.length > 0
  const kycProgress = computeKycProgress(kycRecord)
  const hasDocsSubmitted = kycProgress.completedCount === kycProgress.total

  const items = [
    {
      key: 'personal',
      label: 'Personal details completed',
      done: hasName,
      actionLabel: 'Add name',
      actionType: 'edit',
    },
    {
      key: 'contact',
      label: 'Contact information completed',
      done: hasContact,
      actionLabel: 'Update contact',
      actionType: 'edit',
    },
    {
      key: 'bio',
      label: 'Professional bio added',
      done: hasBio,
      actionLabel: 'Add professional bio',
      actionType: 'edit_bio',
    },
    {
      key: 'skills',
      label: 'Skills configured',
      done: hasSkills,
      actionLabel: 'Manage skills',
      to: '/provider/skills',
    },
    {
      key: 'areas',
      label: 'Service areas configured',
      done: hasAreas,
      actionLabel: 'Add service area',
      to: '/provider/areas',
    },
    {
      key: 'kyc',
      label: 'Required documents submitted',
      done: hasDocsSubmitted,
      actionLabel: 'Review documents',
      to: '/provider/kyc',
    },
  ]

  const completedCount = items.filter((item) => item.done).length
  const total = items.length
  const pct = Math.round((completedCount / total) * 100)

  return { completedCount, total, pct, items }
}

// Strict public allowlist for the Customer Profile Preview drawer.
// NEVER includes phone, email, exact address, identity documents, bank details, or payout ratios.
export function buildCustomerPreviewData({
  provider,
  kycRecord = {},
  pincodeCoverage = [],
  reviewStats = { average: null, count: 0 },
  totalCompleted = 0,
} = {}) {
  if (!provider) return null
  const kycStatus = getProviderKycStatus(kycRecord)
  const skills = getProviderSkillNames(provider)
  const serviceAreas = getProviderServiceAreas(provider, pincodeCoverage)
  const isOnline = provider.availability === 'available'

  return {
    id: provider.id,
    name: provider.name || 'Service Professional',
    initials: getPersonInitials(provider.name),
    avatarId: provider.avatarId || 'initials',
    specialisation: getProviderSpecialisation(provider),
    availability: isOnline ? 'available' : 'offline',
    availabilityLabel: isOnline ? 'Available' : 'Offline',
    ratingValue:
      reviewStats?.average !== null && reviewStats?.average !== undefined
        ? reviewStats.average
        : provider.sampleRating ?? null,
    ratingIsSample: reviewStats?.average === null || reviewStats?.average === undefined,
    approvedReviewCount: reviewStats?.count || 0,
    totalCompleted: Number(totalCompleted) || 0,
    bio: String(provider.bio || '').trim(),
    skills,
    serviceAreas,
    verifiedBadge: kycStatus.badgeLabel,
  }
}
