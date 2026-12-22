// Lightweight structured conversation context for OniT Assist.
// Kept strictly in component memory for the active session — raw chat transcripts are not persisted.

export function createAssistantContext() {
  return {
    serviceId: '',
    taskIndex: 0,
    pincode: '',
    preferredProviderId: '',
    bookingId: '',
    requestedDateOffset: null, // 0 = today, 1 = tomorrow, 2 = day after
    pendingAction: '', // '', 'await_pin', 'await_service', 'cancel_confirm', 'reschedule_select', 'complaint_flow'
    issueText: '',
    complaintCategory: 'Service quality',
    complaintDescription: '',
    lastIntent: '',
    unknownStreak: 0,
    submittedActionKeys: [],
  }
}

export function mergeAssistantContext(prev, patch = {}) {
  const base = prev || createAssistantContext()
  return {
    ...base,
    ...patch,
  }
}

export function clearPendingAction(prev) {
  return mergeAssistantContext(prev, { pendingAction: '' })
}

// Clear sensitive booking/user context whenever the active demo role or user changes.
export function resetContextForIdentityChange(prevIdentityKey, nextIdentityKey, currentContext) {
  if (prevIdentityKey === nextIdentityKey) return currentContext
  return createAssistantContext()
}
