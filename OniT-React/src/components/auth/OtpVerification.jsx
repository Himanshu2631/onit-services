import { useEffect, useRef, useState } from 'react'
import { DEMO_OTP, validateOtp } from '../../utils/auth'

export default function OtpVerification({
  mobile,
  onVerified,
  onChangeNumber,
  submitLabel = 'Verify & continue',
}) {
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [error, setError] = useState('')
  const [cooldown, setCooldown] = useState(30)
  const [resentNotice, setResentNotice] = useState(false)
  const refs = useRef([])

  useEffect(() => {
    refs.current[0]?.focus()
  }, [])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  const code = digits.join('')

  function handleChange(index, value) {
    const clean = value.replace(/\D/g, '')
    if (!clean) {
      setDigits((prev) => {
        const next = [...prev]
        next[index] = ''
        return next
      })
      if (error) setError('')
      return
    }
    const char = clean[clean.length - 1]
    setDigits((prev) => {
      const next = [...prev]
      next[index] = char
      return next
    })
    if (error) setError('')
    if (index < 5) refs.current[index + 1]?.focus()
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowLeft' && index > 0) {
      refs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < 5) {
      refs.current[index + 1]?.focus()
    }
  }

  function handlePaste(e) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    const next = ['', '', '', '', '', '']
    for (let i = 0; i < pasted.length; i += 1) next[i] = pasted[i]
    setDigits(next)
    setError('')
    refs.current[Math.min(pasted.length, 5)]?.focus()
  }

  function handleResend() {
    if (cooldown > 0) return
    setCooldown(30)
    setResentNotice(true)
    setError('')
    window.setTimeout(() => setResentNotice(false), 3000)
  }

  function handleSubmit(e) {
    e.preventDefault()
    const message = validateOtp(code)
    if (message) {
      setError(message)
      return
    }
    setError('')
    onVerified(code)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="stack">
      <div className="otp-meta-line">
        <span className="text-sm text-ink-secondary">
          Simulated code for <strong className="tabular-nums">+91 {mobile}</strong>
        </span>
        <button type="button" className="action text-xs" onClick={onChangeNumber}>
          Change number
        </button>
      </div>

      <div className="info info-info text-xs" role="note">
        No SMS is sent in this prototype. Enter demo OTP <strong className="tabular-nums">{DEMO_OTP}</strong> (paste supported).
      </div>

      <div className="otp-grid" role="group" aria-label="6-digit demo OTP" onPaste={handlePaste}>
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              refs.current[index] = el
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={'OTP digit ' + (index + 1) + ' of 6'}
            aria-invalid={Boolean(error)}
            maxLength={1}
            className="otp-box tabular-nums"
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
          />
        ))}
      </div>

      {error && (
        <p className="text-xs font-bold text-error-fg" role="alert">
          {error}
        </p>
      )}

      {resentNotice && (
        <p className="text-xs font-bold text-success-fg" role="status">
          Demo OTP timer reset. Use {DEMO_OTP} to continue.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          type="button"
          className="action text-xs"
          onClick={() => {
            setDigits(DEMO_OTP.split(''))
            setError('')
          }}
        >
          Fill demo OTP ({DEMO_OTP})
        </button>
        <button
          type="button"
          className="text-xs font-bold text-muted hover:text-brand disabled:opacity-50"
          disabled={cooldown > 0}
          onClick={handleResend}
        >
          {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend demo code'}
        </button>
      </div>

      <button type="submit" className="btn w-full">
        {submitLabel}
      </button>
    </form>
  )
}
