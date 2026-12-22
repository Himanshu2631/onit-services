// Modular local intent detection & entity extraction layer for OniT Assist.
// Reuses existing classifyService() and infer() from classifier.js without duplicating the index.
// Zero external APIs, zero LLM claims, zero fabricated confidence scores.

import { serviceCatalog } from '../data/catalog.js'
import { classifyService, infer } from './classifier.js'

const SPELLING_FIXES = [
  [/\belectricain\b|\belectrisian\b|\belectrition\b/gi, 'electrician'],
  [/\bplumbr\b|\bplumer\b|\bplambing\b/gi, 'plumber'],
  [/\bcarpentr\b|\bcarpentar\b/gi, 'carpenter'],
  [/\breapir\b|\brepaire\b/gi, 'repair'],
  [/\bwaranty\b|\bwarenty\b|\bwarrenty\b/gi, 'warranty'],
  [/\breshedule\b|\breschdule\b|\breschedul\b/gi, 'reschedule'],
  [/\bcancle\b|\bcancelation\b/gi, 'cancel'],
  [/\bcomplain\b|\bcomplint\b|\bcomplane\b/gi, 'complaint'],
  [/\bavailabel\b|\bavailabl\b|\bavalable\b/gi, 'available'],
  [/\btechnitian\b|\btechnision\b/gi, 'technician'],
  [/\bappoinment\b|\bappointmnt\b/gi, 'appointment'],
  [/\bpaani\b|\bpani\b/gi, 'water'],
]

export function normalizeAssistantText(raw) {
  let clean = String(raw || '').trim()
  for (const [pattern, replacement] of SPELLING_FIXES) {
    clean = clean.replace(pattern, replacement)
  }
  return clean
}

export function extractPincode(raw) {
  const match = String(raw || '').match(/\b(\d{6})\b/)
  return match ? match[1] : ''
}

export function extractBookingRef(raw) {
  const text = String(raw || '')
  // Matches CU-205, AC-204, CL-301, OEM-401, #AC-204, #204, job-204
  const prefixed = text.match(/\b((?:CU|AC|CL|OEM)-\d{3,4})\b/i)
  if (prefixed) return prefixed[1].toUpperCase()
  const jobId = text.match(/\b(job-\d{3,4})\b/i)
  if (jobId) return jobId[1].toLowerCase()
  const hashNum = text.match(/#(\d{3,4})\b/)
  if (hashNum) return hashNum[1]
  return ''
}

export function extractRelativeDateOffset(raw) {
  const lower = String(raw || '').toLowerCase()
  if (/\b(day after tomorrow|parson|parso)\b|परसों/i.test(lower)) return 2
  if (/\b(tomorrow|kal)\b|कल/i.test(lower)) return 1
  if (/\b(today|aaj|right now|urgent)\b|आज/i.test(lower)) return 0
  return null
}

function fallbackServiceIdFromKeywords(normalizedText) {
  const lower = normalizedText.toLowerCase()
  if (/\b(water leak|tap|pipe|sink|drain|flush|toilet|plumber|plumbing)\b|नल|पानी/i.test(lower)) {
    return 'plumber'
  }
  if (/\b(ac|air conditioner|cooling|cool|split ac|gas refill)\b|एसी/i.test(lower)) {
    return 'ac-services'
  }
  if (/\b(electrician|electrical|switch|socket|fan|pankha|wiring|bulb|light|mcb|bijli)\b|पंखा|बिजली/i.test(lower)) {
    return 'electrician'
  }
  if (/\b(carpenter|chair|door|hinge|wardrobe|shelf|furniture|darwaza)\b|दरवाजा/i.test(lower)) {
    return 'carpenter'
  }
  if (/\b(ro|purifier|aquaguard|tds|membrane)\b/i.test(lower)) {
    return 'ro-services'
  }
  if (/\b(fridge|refrigerator|chimney|microwave|dishwasher|geyser|oven|kitchen appliance|washing machine|washer)\b|फ्रिज/i.test(lower)) {
    return 'kitchen-appliances'
  }
  if (/\b(cctv|surveillance|camera|dvr|nvr|dome)\b/i.test(lower)) {
    return 'cctv'
  }
  if (/\b(digital lock|smart lock|deadbolt|keypad|fingerprint)\b/i.test(lower)) {
    return 'digital-lock'
  }
  if (/\b(pick and drop|pickup|drop service|transport appliance)\b/i.test(lower)) {
    return 'pick-and-drop'
  }
  return ''
}

const SERVICE_ID_TO_LEGACY_INDEX = {
  'ac-services': 0,
  plumber: 1,
  electrician: 2,
  'kitchen-appliances': 4,
  carpenter: 5,
}

export function detectTaskIndex(serviceId, normalizedText) {
  const svc = serviceCatalog.find((s) => s.id === serviceId)
  if (!svc) return 0
  const legacyIdx = SERVICE_ID_TO_LEGACY_INDEX[serviceId]
  if (legacyIdx !== undefined) {
    const inferred = infer(legacyIdx, normalizedText)
    if (inferred >= 0 && inferred < svc.tasks.length) return inferred
  }
  const lower = normalizedText.toLowerCase()
  const idx = svc.tasks.findIndex((t) =>
    t.name
      .toLowerCase()
      .split(/\s+/)
      .some((word) => word.length >= 4 && lower.includes(word)),
  )
  return idx >= 0 ? idx : 0
}

export function detectIntentAndEntities(rawText, context = {}) {
  const original = String(rawText || '').trim()
  const normalized = normalizeAssistantText(original)
  const lower = normalized.toLowerCase()

  const pincode = extractPincode(normalized)
  const bookingRef = extractBookingRef(normalized)
  const relativeDateOffset = extractRelativeDateOffset(normalized)

  // Strip generic control/command words before calling the service classifier so phrases
  // like "Check availability" never falsely match "tds check" (ro-services).
  const serviceQuery = normalized
    .replace(/\b(check|availability|available|status|warranty|cancel|reschedule|complaint|booking|bookings|appointment|track|find|browse|support|human|agent|price|pricing|charges?|estimate|fees?)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  // Reuse existing local nearest-neighbour classifier
  const classified = serviceQuery ? classifyService(serviceQuery) : { serviceId: null, repeat: false }
  const serviceId = classified.serviceId || fallbackServiceIdFromKeywords(serviceQuery) || ''
  const taskIndex = serviceId ? detectTaskIndex(serviceId, normalized) : 0
  const repeat = classified.repeat || /\b(again|phir|dobara|dubara|repeat|same issue|wapas|still)\b|फिर|दोबारा/i.test(lower)

  const entities = {
    serviceId,
    taskIndex,
    pincode,
    bookingRef,
    relativeDateOffset,
    repeat,
    normalized,
    original,
  }

  if (!original) return { intent: 'unknown', entities, ambiguous: false }

  // Multi-turn follow-up: user only sent a 6-digit PIN after being asked for area
  if (pincode && !serviceId && context.pendingAction === 'await_pin' && context.serviceId) {
    return { intent: 'availability_check', entities: { ...entities, serviceId: context.serviceId }, ambiguous: false }
  }

  // Exact intent rules ordered by specificity
  if (/\b(human|agent|call support|talk to someone|contact support|phone|email|representative|insaan|baat karni)\b/i.test(lower)) {
    return { intent: 'human_support', entities, ambiguous: false }
  }
  if (/\b(complaint|register complaint|raise complaint|complain|bad service|escalate|shikayat)\b/i.test(lower)) {
    return { intent: 'complaint', entities, ambiguous: false }
  }
  if (/\b(cancel|withdraw|band karo|cancel karni|cancel karo)\b/i.test(lower)) {
    return { intent: 'cancel_booking', entities, ambiguous: false }
  }
  if (/\b(reschedule|postpone|change slot|change date|change time|shift appointment|time change)\b/i.test(lower)) {
    return { intent: 'reschedule_booking', entities, ambiguous: false }
  }
  if (/\b(warranty|guarantee|review window|coverage window|warranty check)\b/i.test(lower)) {
    return { intent: 'warranty_check', entities, ambiguous: false }
  }
  if (repeat && (serviceId || context.serviceId || /\b(issue|problem|kharab|repair|fix|visit|service|ac|tap|ro)\b/i.test(lower))) {
    return { intent: 'repeat_issue', entities, ambiguous: false }
  }
  if (/\b(status|track|where is|meri booking|my booking|my bookings|appointment status|kahan hai|technician status|kab aayega)\b/i.test(lower) || (bookingRef && !serviceId)) {
    return { intent: 'booking_status', entities, ambiguous: false }
  }
  if (/\b(price|pricing|cost|charges?|rate|fee|how much|kitna|kitne|estimate)\b/i.test(lower)) {
    return { intent: 'pricing', entities, ambiguous: false }
  }
  if (/\b(available|availability|technician available|pro available|serviceable|cover|mein .* available)\b/i.test(lower) || (pincode && serviceId)) {
    return { intent: 'availability_check', entities, ambiguous: false }
  }
  if (/\b(about onit|who are you|company|what do you do|how it works|areas covered|which services|all services|browse services|what services|founded)\b/i.test(lower)) {
    return { intent: 'company_information', entities, ambiguous: false }
  }
  if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|hola|hii+)\b[!. ]*$/i.test(lower)) {
    return { intent: 'greeting', entities, ambiguous: false }
  }
  if (serviceId && /\b(book|chahiye|need|want|schedule|send|bulao|karwana|karani)\b/i.test(lower)) {
    return { intent: 'booking_request', entities, ambiguous: false }
  }
  if (serviceId) {
    return { intent: 'service_discovery', entities, ambiguous: false }
  }
  if (/\b(find a service|book a service|need help with home|repair|service chahiye|kuch kharab)\b/i.test(lower)) {
    return { intent: 'service_discovery', entities, ambiguous: true }
  }
  if (pincode && !serviceId) {
    return { intent: 'availability_check', entities, ambiguous: true }
  }

  return { intent: 'unknown', entities, ambiguous: false }
}
