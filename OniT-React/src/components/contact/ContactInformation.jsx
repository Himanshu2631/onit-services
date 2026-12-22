import { useState } from 'react'
import { ArrowUpRight, Check, Copy, Mail, MapPin, Phone } from 'lucide-react'
import { COMPANY_FACTS } from '../../data/company'

async function copyTextToClipboard(value) {
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value)
      return true
    } catch {
      // Fall through to legacy selection copy
    }
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = value
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return Boolean(ok)
  } catch {
    return false
  }
}

export default function ContactInformation({ onNotify }) {
  const [copiedKey, setCopiedKey] = useState('')
  const directionsUrl =
    'https://www.google.com/maps/dir/?api=1&destination=' +
    encodeURIComponent(COMPANY_FACTS.address)

  async function handleCopy(key, value) {
    const ok = await copyTextToClipboard(value)
    if (ok) {
      setCopiedKey(key)
      onNotify?.('Copied to clipboard')
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2000)
    } else {
      onNotify?.(`Copy manually — ${value}`)
    }
  }

  return (
    <aside id="direct" className="ct-aside" aria-labelledby="ct-direct-heading">
      <h2 id="ct-direct-heading">Get in touch</h2>
      <p className="ct-aside-sub">
        Call, email or get directions using the details below.
      </p>

      <div className="ct-contact-row">
        <span className="ct-disc" aria-hidden="true">
          <Phone size={19} strokeWidth={1.85} />
        </span>
        <div className="ct-contact-body">
          <small>Call us</small>
          <a href={'tel:' + COMPANY_FACTS.phoneHref} className="ct-contact-link tabular-nums">
            <span>{COMPANY_FACTS.phoneDisplay}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
        <button
          type="button"
          className="ct-copy-btn"
          aria-label="Copy phone number"
          title="Copy phone number"
          onClick={() => handleCopy('phone', COMPANY_FACTS.phoneDisplay)}
        >
          {copiedKey === 'phone' ? (
            <Check size={17} aria-hidden="true" />
          ) : (
            <Copy size={17} aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="ct-contact-row">
        <span className="ct-disc" aria-hidden="true">
          <Mail size={19} strokeWidth={1.85} />
        </span>
        <div className="ct-contact-body">
          <small>Email us</small>
          <a href={'mailto:' + COMPANY_FACTS.email} className="ct-contact-link">
            <span>{COMPANY_FACTS.email}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
        <button
          type="button"
          className="ct-copy-btn"
          aria-label="Copy email address"
          title="Copy email address"
          onClick={() => handleCopy('email', COMPANY_FACTS.email)}
        >
          {copiedKey === 'email' ? (
            <Check size={17} aria-hidden="true" />
          ) : (
            <Copy size={17} aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="ct-contact-row">
        <span className="ct-disc" aria-hidden="true">
          <MapPin size={19} strokeWidth={1.85} />
        </span>
        <div className="ct-contact-body">
          <small>Office address</small>
          <p className="ct-contact-addr">{COMPANY_FACTS.address}</p>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ct-map-link"
          >
            <span>Get directions</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Exact architectural skyline SVG extracted from OniT-Contact-Preview.html */}
      <svg
        viewBox="0 0 440 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="ct-sky"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      >
        <defs>
          <pattern id="ct-sky-win" width="12" height="13" patternUnits="userSpaceOnUse">
            <path d="M4 4h4v5H4Z" />
          </pattern>
        </defs>
        <path d="M0 97V58h37v39m0-22h22V42h51v55m0-4V62l35-23 35 23v35m-76-34 41-28 41 28m-49 34V73h16v24m27 0V18h44v79m0-27h23V47h54v50m0-22 33-26 34 26v22m-20 0V76h10v21m10-35h14V32h40v65m0-29h18M0 97h440" />
        <path
          fill="url(#ct-sky-win)"
          d="M63 47h42v42H63zm122-24h34v67h-34zm66 29h46v37h-46zm136-15h30v52h-30z"
        />
        <path d="M200 18V3m200 29V17m-65 80V80m0 0c-25 2-18-21 0-25 17 4 20 28 0 25M20 98V74" />
      </svg>
    </aside>
  )
}
