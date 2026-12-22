export const QR_HEADING = 'Scan the QR to Book the Service'
export const QR_SUPPORTING_TEXT = 'Scan the QR code, select the service and book your ticket.'
export const DEFAULT_BOOKING_URL = 'https://onit-react.vercel.app/services'

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1'])

function normalizeHostname(hostname) {
  return String(hostname || '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
}

export function isLocalOrLoopbackHost(hostname) {
  const host = normalizeHostname(hostname)
  if (!host) return true
  if (LOCAL_HOSTNAMES.has(host)) return true
  if (host.endsWith('.localhost') || host.endsWith('.local')) return true
  if (/^127(?:\.\d{1,3}){3}$/.test(host)) return true
  return false
}

/**
 * Validates the configured VITE_BOOKING_URL before generating a QR code.
 * - In production (`isProd: true`), requires a reachable HTTPS URL and blocks loopback/local hosts.
 * - In local development (`isProd: false`), permits an explicitly configured HTTP/HTTPS test URL.
 * - Never falls back to window.location.origin or an invented domain.
 */
export function validateBookingUrl(rawUrl, { isProd = false } = {}) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : ''
  if (!trimmed) {
    return {
      valid: false,
      reason: 'missing',
      url: '',
      isLocal: false,
      isHttps: false,
    }
  }

  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    return {
      valid: false,
      reason: 'invalid_url',
      url: '',
      isLocal: false,
      isHttps: false,
    }
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      reason: 'invalid_protocol',
      url: '',
      isLocal: false,
      isHttps: false,
    }
  }

  const host = normalizeHostname(parsed.hostname)
  const isLocal = isLocalOrLoopbackHost(host)
  const isHttps = parsed.protocol === 'https:'

  if (isProd) {
    if (!isHttps) {
      return {
        valid: false,
        reason: 'https_required',
        url: '',
        isLocal,
        isHttps,
      }
    }
    if (isLocal) {
      return {
        valid: false,
        reason: 'local_host_blocked',
        url: '',
        isLocal,
        isHttps,
      }
    }
    if (!host.includes('.')) {
      return {
        valid: false,
        reason: 'invalid_host',
        url: '',
        isLocal,
        isHttps,
      }
    }
  }

  return {
    valid: true,
    reason: 'ok',
    url: trimmed,
    isLocal,
    isHttps,
  }
}

/**
 * Resolves the active QR booking URL using an explicit VITE_BOOKING_URL override
 * when provided, or falling back to the deployed production Services URL.
 * Empty/whitespace overrides fall back to DEFAULT_BOOKING_URL; non-empty invalid
 * overrides are still rejected by validateBookingUrl().
 */
export function resolveBookingUrl(envUrl, options = {}) {
  const trimmed = typeof envUrl === 'string' ? envUrl.trim() : ''
  const candidate = trimmed || DEFAULT_BOOKING_URL
  return validateBookingUrl(candidate, options)
}

/**
 * Resolves click navigation for the QR code box.
 * Uses an in-app route for the default deployed URL or same-origin overrides so
 * clicking the QR opens the Services page cleanly in both local dev and production.
 */
export function getQrLinkTarget(url, currentOrigin = '') {
  try {
    const parsed = new URL(url)
    const defaultOrigin = new URL(DEFAULT_BOOKING_URL).origin
    if (
      parsed.origin === defaultOrigin ||
      (currentOrigin && parsed.origin === currentOrigin)
    ) {
      return {
        isInternal: true,
        to: parsed.pathname + parsed.search + parsed.hash,
        href: parsed.href,
      }
    }
    return { isInternal: false, to: '', href: parsed.href }
  } catch {
    return { isInternal: true, to: '/services', href: DEFAULT_BOOKING_URL }
  }
}
