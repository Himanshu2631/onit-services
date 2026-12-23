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

export function detectIntentAndEntities(rawText, context = {}, role = '') {
  const original = String(rawText || '').trim()
  const normalized = normalizeAssistantText(original)
  const lower = normalized.toLowerCase()

  const pincode = extractPincode(normalized)
  const bookingRef = extractBookingRef(normalized)
  const relativeDateOffset = extractRelativeDateOffset(normalized)

  if (!original) {
    return {
      intent: 'unknown',
      entities: { serviceId: '', taskIndex: 0, pincode, bookingRef, relativeDateOffset, repeat: false, normalized, original },
      ambiguous: false,
    }
  }

  // Role-specific dashboard intents evaluated first when signed into a business/partner portal
  if (role === 'client') {
    const baseEntities = { serviceId: '', taskIndex: 0, pincode, bookingRef, relativeDateOffset, repeat: false, normalized, original }
    if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|hola|hii+)\b[!. ]*$/i.test(lower)) {
      return { intent: 'greeting', entities: baseEntities, ambiguous: false }
    }
    if (/\b(bulk|csv|upload|spreadsheet|excel|batch|multiple)\b/i.test(lower)) {
      return { intent: 'client_bulk_booking', entities: baseEntities, ambiguous: false }
    }
    if (/\b(invoice|invoices|payment|payments|bill|billing|overdue|unpaid|paid|outstanding|due)\b/i.test(lower)) {
      return { intent: 'client_invoices', entities: baseEntities, ambiguous: false }
    }
    if (/\b(coverage|pin|pincode|serviceable|available|availability|areas?|zones?)\b/i.test(lower) || Boolean(pincode)) {
      return { intent: 'client_coverage', entities: baseEntities, ambiguous: false }
    }
    if (/\b(create|new|raise|book|schedule|log|add)\b.*\b(request|service|job|ticket|booking)\b/i.test(lower)) {
      return { intent: 'client_create_request', entities: baseEntities, ambiguous: false }
    }
    if (/\b(complaint|complaints|escalat|dispute|issue)\b/i.test(lower)) {
      return { intent: 'client_complaints', entities: baseEntities, ambiguous: false }
    }
    if (/\b(site|sites|customer|customers|location|locations|branch|office)\b/i.test(lower)) {
      return { intent: 'client_sites', entities: baseEntities, ambiguous: false }
    }
    if (/\b(report|reports|analytics|performance|summary|export)\b/i.test(lower)) {
      return { intent: 'client_reports', entities: baseEntities, ambiguous: false }
    }
    if (/\b(track|active|status|request|requests|ticket|tickets|pending|unassigned|open|my jobs?)\b/i.test(lower) || Boolean(bookingRef)) {
      return { intent: 'client_active_requests', entities: baseEntities, ambiguous: false }
    }
    if (/\b(support|contact|phone|email|help|human|agent)\b/i.test(lower)) {
      return { intent: 'human_support', entities: baseEntities, ambiguous: false }
    }
    return { intent: 'unknown', entities: baseEntities, ambiguous: false }
  }

  if (role === 'oem') {
    const baseEntities = { serviceId: '', taskIndex: 0, pincode, bookingRef, relativeDateOffset, repeat: false, normalized, original }
    if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|hola|hii+)\b[!. ]*$/i.test(lower)) {
      return { intent: 'greeting', entities: baseEntities, ambiguous: false }
    }
    if (/\b(create|new|raise|log|add)\b.*\b(ticket|service|request|job)\b/i.test(lower)) {
      return { intent: 'oem_create_ticket', entities: baseEntities, ambiguous: false }
    }
    if (/\b(bulk|csv|upload|batch)\b/i.test(lower)) {
      return { intent: 'oem_bulk_tickets', entities: baseEntities, ambiguous: false }
    }
    if (/\b(warranty|claim|claims|in warranty|out of warranty|verification|guarantee)\b/i.test(lower)) {
      return { intent: 'oem_warranty', entities: baseEntities, ambiguous: false }
    }
    if (/\b(overdue|tat|delay|delayed|sla|turnaround|at risk|late|deadline)\b/i.test(lower)) {
      return { intent: 'oem_overdue', entities: baseEntities, ambiguous: false }
    }
    if (/\b(allocat|assign|technician|technicians|dispatch|unassigned)\b/i.test(lower)) {
      return { intent: 'oem_allocation', entities: baseEntities, ambiguous: false }
    }
    if (/\b(part|parts|spare|spares|material|materials|inventory|stock|consumption)\b/i.test(lower)) {
      return { intent: 'oem_parts', entities: baseEntities, ambiguous: false }
    }
    if (/\b(invoice|invoices|payment|payments|bill|billing|due|outstanding)\b/i.test(lower)) {
      return { intent: 'oem_invoices', entities: baseEntities, ambiguous: false }
    }
    if (/\b(coverage|pin|pincode|serviceable|areas?)\b/i.test(lower) || Boolean(pincode)) {
      return { intent: 'oem_coverage', entities: baseEntities, ambiguous: false }
    }
    if (/\b(product|products|model|models|serial|catalog|catalogue|unit)\b/i.test(lower)) {
      return { intent: 'oem_products', entities: baseEntities, ambiguous: false }
    }
    if (/\b(report|reports|mis|analytics|summary)\b/i.test(lower)) {
      return { intent: 'oem_reports', entities: baseEntities, ambiguous: false }
    }
    if (/\b(ticket|tickets|status|track|open|active)\b/i.test(lower) || Boolean(bookingRef)) {
      return { intent: 'oem_tickets', entities: baseEntities, ambiguous: false }
    }
    if (/\b(support|contact|phone|email|help|human|agent)\b/i.test(lower)) {
      return { intent: 'human_support', entities: baseEntities, ambiguous: false }
    }
    return { intent: 'unknown', entities: baseEntities, ambiguous: false }
  }

  if (role === 'provider') {
    const baseEntities = { serviceId: '', taskIndex: 0, pincode, bookingRef, relativeDateOffset, repeat: false, normalized, original }
    if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|hola|hii+)\b[!. ]*$/i.test(lower)) {
      return { intent: 'greeting', entities: baseEntities, ambiguous: false }
    }
    if (/\b(new job|job request|job requests|incoming|pending request|accept|decline|offer|offers|requests?)\b/i.test(lower)) {
      return { intent: 'provider_requests', entities: baseEntities, ambiguous: false }
    }
    if (/\b(today|schedule|upcoming|appointment|appointments|my jobs?|active jobs?|next job|calendar)\b/i.test(lower) || Boolean(bookingRef)) {
      return { intent: 'provider_schedule', entities: baseEntities, ambiguous: false }
    }
    if (/\b(earning|earnings|payout|payouts|payment|payments|money|income|salary|settled|balance|wallet)\b/i.test(lower)) {
      return { intent: 'provider_earnings', entities: baseEntities, ambiguous: false }
    }
    if (/\b(kyc|document|documents|verify|verification|id proof|certificate|aadhaar|pan)\b/i.test(lower)) {
      return { intent: 'provider_kyc', entities: baseEntities, ambiguous: false }
    }
    if (/\b(skill|skills|service area|service areas|areas?|category|categories|pin|pincode|locations?)\b/i.test(lower) || Boolean(pincode)) {
      return { intent: 'provider_skills_areas', entities: baseEntities, ambiguous: false }
    }
    if (/\b(review|reviews|rating|ratings|feedback|stars?)\b/i.test(lower)) {
      return { intent: 'provider_reviews', entities: baseEntities, ambiguous: false }
    }
    if (/\b(profile|bio|account|avatar)\b/i.test(lower)) {
      return { intent: 'provider_profile', entities: baseEntities, ambiguous: false }
    }
    if (/\b(support|contact|help|issue|problem|phone|email|human|agent)\b/i.test(lower)) {
      return { intent: 'provider_support', entities: baseEntities, ambiguous: false }
    }
    return { intent: 'unknown', entities: baseEntities, ambiguous: false }
  }

  // Strip generic control/command words before calling the service classifier so phrases
  // like "Check availability" never falsely match "tds check" (ro-services).
  const serviceQuery = normalized
    .replace(/\b(check|availability|available|status|warranty|cancel|reschedule|complaint|booking|bookings|appointment|track|find|browse|support|human|agent|price|pricing|charges?|estimate|fees?|saved|addresses?|address)\b/gi, ' ')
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

  // Customer saved addresses quick action
  if (role === 'customer' && /\b(saved address|saved addresses|manage address|manage addresses|my address|my addresses|addresses?)\b/i.test(lower)) {
    return { intent: 'customer_addresses', entities, ambiguous: false }
  }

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
  if (/\b(gas\s*refill|ac\s*gas|gas\s*bharw[a-z]*|gas\s*charge|refrigerant|r-?32|r-?410|r-?22)\b/i.test(lower)) {
    return { intent: 'ac_gas_refill', entities: { ...entities, serviceId: 'ac-services' }, ambiguous: false }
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
