import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_BOOKING_URL,
  QR_HEADING,
  QR_SUPPORTING_TEXT,
  getQrLinkTarget,
  isLocalOrLoopbackHost,
  resolveBookingUrl,
  validateBookingUrl,
} from '../src/utils/qrBooking.js'

test('exact approved QR copy constants match company requirements', () => {
  assert.equal(QR_HEADING, 'Scan the QR to Book the Service')
  assert.equal(
    QR_SUPPORTING_TEXT,
    'Scan the QR code, select the service and book your ticket.',
  )
})

test('validateBookingUrl rejects empty and malformed inputs', () => {
  assert.equal(validateBookingUrl('').valid, false)
  assert.equal(validateBookingUrl('').reason, 'missing')
  assert.equal(validateBookingUrl('   ').reason, 'missing')
  assert.equal(validateBookingUrl('/services').reason, 'invalid_url')
  assert.equal(validateBookingUrl('not a url').reason, 'invalid_url')
  assert.equal(validateBookingUrl('javascript:alert(1)').reason, 'invalid_protocol')
})

test('validateBookingUrl blocks localhost, loopback, and HTTP in production mode', () => {
  for (const host of ['localhost', '127.0.0.1', '127.0.1.1', '0.0.0.0', '::1', 'onit.local']) {
    assert.equal(isLocalOrLoopbackHost(host), true, host)
  }

  const httpProd = validateBookingUrl('http://booking.example.com/services', { isProd: true })
  assert.equal(httpProd.valid, false)
  assert.equal(httpProd.reason, 'https_required')

  const localhostProd = validateBookingUrl('https://localhost:4173/services', { isProd: true })
  assert.equal(localhostProd.valid, false)
  assert.equal(localhostProd.reason, 'local_host_blocked')

  const loopbackProd = validateBookingUrl('https://127.0.0.1/services', { isProd: true })
  assert.equal(loopbackProd.valid, false)
  assert.equal(loopbackProd.reason, 'local_host_blocked')

  const ipv6Prod = validateBookingUrl('https://[::1]:5173/services', { isProd: true })
  assert.equal(ipv6Prod.valid, false)
  assert.equal(ipv6Prod.reason, 'local_host_blocked')

  const bareHostProd = validateBookingUrl('https://intranet/services', { isProd: true })
  assert.equal(bareHostProd.valid, false)
  assert.equal(bareHostProd.reason, 'invalid_host')
})

test('validateBookingUrl accepts approved HTTPS booking URLs in production', () => {
  const res = validateBookingUrl('  https://book.example.com/services  ', { isProd: true })
  assert.equal(res.valid, true)
  assert.equal(res.reason, 'ok')
  assert.equal(res.url, 'https://book.example.com/services')
  assert.equal(res.isHttps, true)
  assert.equal(res.isLocal, false)
})

test('validateBookingUrl allows explicit test URLs in local development mode', () => {
  const lan = validateBookingUrl('http://192.168.1.20:5173/services', { isProd: false })
  assert.equal(lan.valid, true)
  assert.equal(lan.isHttps, false)
  assert.equal(lan.isLocal, false)

  const localDev = validateBookingUrl('http://localhost:5173/services', { isProd: false })
  assert.equal(localDev.valid, true)
  assert.equal(localDev.isLocal, true)
})

test('resolveBookingUrl defaults to deployed Services URL and preserves valid overrides', () => {
  assert.equal(DEFAULT_BOOKING_URL, 'https://onit-react.vercel.app/services')

  for (const emptyVal of [undefined, '', '   ']) {
    const prod = resolveBookingUrl(emptyVal, { isProd: true })
    assert.equal(prod.valid, true)
    assert.equal(prod.url, 'https://onit-react.vercel.app/services')
    assert.equal(prod.isHttps, true)
    assert.equal(prod.isLocal, false)

    const dev = resolveBookingUrl(emptyVal, { isProd: false })
    assert.equal(dev.valid, true)
    assert.equal(dev.url, 'https://onit-react.vercel.app/services')
  }

  const override = resolveBookingUrl('https://custom.onit.example/services', { isProd: true })
  assert.equal(override.valid, true)
  assert.equal(override.url, 'https://custom.onit.example/services')

  const badProdOverride = resolveBookingUrl('http://localhost:5173/services', { isProd: true })
  assert.equal(badProdOverride.valid, false)
  assert.equal(badProdOverride.reason, 'https_required')
})

test('getQrLinkTarget navigates internally for default or same-origin URLs and externally otherwise', () => {
  const defaultTarget = getQrLinkTarget('https://onit-react.vercel.app/services', 'http://localhost:5173')
  assert.equal(defaultTarget.isInternal, true)
  assert.equal(defaultTarget.to, '/services')

  const sameOriginDev = getQrLinkTarget('http://localhost:5173/services?ref=qr', 'http://localhost:5173')
  assert.equal(sameOriginDev.isInternal, true)
  assert.equal(sameOriginDev.to, '/services?ref=qr')

  const externalTarget = getQrLinkTarget('https://booking.partner.example/services', 'http://localhost:5173')
  assert.equal(externalTarget.isInternal, false)
  assert.equal(externalTarget.href, 'https://booking.partner.example/services')
})
