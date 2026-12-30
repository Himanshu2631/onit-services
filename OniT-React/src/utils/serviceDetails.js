// Pure helpers for Services Page Stage 2 — focused task details, honest scope fallbacks,
// missing mandatory field checks, preferred professional revalidation, and booking handoff.

import { getEligibleProviders } from './servicesPage.js'

export function getFeeTypeLabel(feeType) {
  if (feeType === 'visit') return 'Inspection / visit charge estimate'
  if (feeType === 'service') return 'Base service estimate'
  return 'Estimated base charge'
}

export function resolveTaskIndex(service, { taskIndex, taskId } = {}) {
  const tasks = Array.isArray(service?.tasks) ? service.tasks : []
  if (tasks.length === 0) return 0
  if (taskId) {
    const byId = tasks.findIndex((t) => t.id === taskId)
    if (byId >= 0) return byId
  }
  if (Number.isInteger(taskIndex) && taskIndex >= 0 && taskIndex < tasks.length) {
    return taskIndex
  }
  return 0
}

/**
 * Returns task-specific inclusions/exclusions from the catalogue when approved data exists.
 * Never fabricates warranties, free repairs, service durations, or included materials.
 */
export function getTaskScope(service, task) {
  const includedList = Array.isArray(task?.inclusions) && task.inclusions.length > 0
    ? task.inclusions
    : Array.isArray(task?.included) && task.included.length > 0
      ? task.included
      : []
  const excludedList = Array.isArray(task?.exclusions) && task.exclusions.length > 0
    ? task.exclusions
    : Array.isArray(task?.excluded) && task.excluded.length > 0
      ? task.excluded
      : []
  const hasIncluded = includedList.length > 0
  const hasExcluded = excludedList.length > 0

  return {
    description:
      task?.description ||
      service?.summary ||
      'Standard service visit based on your selected task.',
    included: hasIncluded
      ? includedList
      : [
          'General estimate only — detailed task-specific inclusions are not listed in the current catalogue.',
          'Scope of work is confirmed with you by the assigned professional before work begins.',
        ],
    excluded: hasExcluded
      ? excludedList
      : [
          'Spare parts, consumables and additional repairs outside the selected task are not included unless approved separately.',
        ],
    hasCatalogueIncluded: hasIncluded,
    hasCatalogueExcluded: hasExcluded,
    isGeneralFallback: !hasIncluded || !hasExcluded,
  }
}

/**
 * Returns only mandatory service-specific fields that have not yet been filled.
 * Allows direct booking (starting at Schedule) to collect missing required fields
 * without forcing the user to re-select their category or task.
 */
export function getMissingRequiredFields(service, formValues = {}) {
  const fields = Array.isArray(service?.formFields) ? service.formFields : []
  return fields.filter((field) => {
    if (!field?.required) return false
    const value = formValues?.[field.id]
    return value === undefined || value === null || String(value).trim() === ''
  })
}

export function revalidatePreferredProvider({
  provider,
  serviceId,
  pincode,
  pinCoverage = [],
  providers = [],
  jobs = [],
}) {
  if (!provider) return { valid: false, reason: '' }
  const eligibleList = getEligibleProviders({
    providers,
    jobs,
    pincode,
    pinCoverage,
    serviceId,
  })
  const stillEligible = eligibleList.some((p) => p.id === provider.id)
  if (stillEligible) {
    return { valid: true, reason: '' }
  }
  if (!provider.skills?.includes(serviceId)) {
    return { valid: false, reason: `${provider.name} does not offer this service category.` }
  }
  return {
    valid: false,
    reason: `${provider.name} is currently unavailable or outside PIN ${pincode}.`,
  }
}

export function buildBookingHandoffPayload({
  service,
  taskIndex = 0,
  pin = '',
  areaIndex = null,
  preferredProviderId = '',
  autoAssign = true,
  query = '',
  draft = null,
}) {
  const safeIdx = resolveTaskIndex(service, { taskIndex })
  const task = service?.tasks?.[safeIdx]
  return {
    serviceId: service?.id || '',
    taskId: task?.id || '',
    taskIndex: safeIdx,
    initialStep: 1, // Opens directly at Schedule — no duplicate service/task selection
    pin: /^\d{6}$/.test(String(pin || '')) ? String(pin) : '',
    location: areaIndex,
    preferredProviderId: !autoAssign && preferredProviderId ? preferredProviderId : '',
    q: String(query || '').trim(),
    ...(draft ? { draft } : {}),
  }
}

/**
 * Merges a preserved booking draft when the customer clicks "Change" inside the
 * booking modal and picks a different task from ServiceCategoryModal.
 * Preserves schedule, contact, address, description, and preferred provider (never silently
 * replacing an explicitly selected technician). Resets formValues only if category changes.
 */
export function mergeBookingDraftOnTaskChange(
  draft,
  { service, task, taskIndex, pin, areaIndex },
) {
  const prevDraft = draft && typeof draft === 'object' ? draft : {}
  const sameCategory = prevDraft.serviceId === service?.id
  const safeIdx = resolveTaskIndex(service, { taskId: task?.id, taskIndex })
  const chosenTask = service?.tasks?.[safeIdx] || task
  const resolvedPin =
    prevDraft.pinCode && /^\d{6}$/.test(String(prevDraft.pinCode))
      ? String(prevDraft.pinCode)
      : /^\d{6}$/.test(String(pin || ''))
        ? String(pin)
        : ''

  return buildBookingHandoffPayload({
    service,
    taskIndex: safeIdx,
    pin: resolvedPin,
    areaIndex: Number.isInteger(prevDraft.areaIndex) ? prevDraft.areaIndex : areaIndex,
    preferredProviderId: prevDraft.preferredProviderId || '',
    autoAssign: prevDraft.autoAssign !== false,
    query: prevDraft.description || '',
    draft: {
      ...prevDraft,
      serviceId: service?.id || '',
      taskId: chosenTask?.id || '',
      taskIndex: safeIdx,
      pinCode: resolvedPin,
      formValues: sameCategory && prevDraft.formValues ? prevDraft.formValues : {},
    },
  })
}

/**
 * Builds the booking modal payload when a customer explicitly clicks "Book" on an
 * inline Smart Search professional card. Preserves the selected professional,
 * service category, matching task, search text and PIN code.
 * Jumps directly to Schedule (step 1) only when both a valid active catalogue
 * service and matching task are confirmed and compatible with the provider;
 * otherwise opens at Service (step 0) so the customer confirms missing choices.
 */
export function buildProviderCardBookingPayload({
  provider,
  matchedService = null,
  matchedTaskIndex = 0,
  pin = '201014',
  areaIndex = 0,
  query = '',
  catalog = [],
}) {
  const validPin = /^\d{6}$/.test(String(pin || '')) ? String(pin) : '201014'
  const cleanQuery = String(query || '').trim()
  const providerSkills = Array.isArray(provider?.skills) ? provider.skills : []
  const hasMatchedSkill =
    Boolean(matchedService?.id) && providerSkills.includes(matchedService.id)
  const isActiveMatchedService =
    hasMatchedSkill &&
    Array.isArray(matchedService?.tasks) &&
    matchedService.tasks.length > 0 &&
    (catalog.length === 0 || catalog.some((s) => s.id === matchedService.id))

  if (isActiveMatchedService) {
    const safeTaskIdx = resolveTaskIndex(matchedService, { taskIndex: matchedTaskIndex })
    return {
      ...buildBookingHandoffPayload({
        service: matchedService,
        taskIndex: safeTaskIdx,
        pin: validPin,
        areaIndex,
        preferredProviderId: provider?.id || '',
        autoAssign: !provider?.id,
        query: cleanQuery,
      }),
      ...(provider?.name ? { preferredProviderName: provider.name } : {}),
    }
  }

  const fallbackServiceId =
    providerSkills.find((id) => catalog.length === 0 || catalog.some((s) => s.id === id)) ||
    catalog[0]?.id ||
    'ac-services'

  return {
    serviceId: fallbackServiceId,
    initialStep: 0,
    pin: validPin,
    location: areaIndex,
    preferredProviderId: provider?.id || '',
    preferredProviderName: provider?.name || '',
    q: cleanQuery,
  }
}
