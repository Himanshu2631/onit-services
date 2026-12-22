import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'

async function copyTextSafe(text) {
  if (!text) return false
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fallback below
    }
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export default function CopyValueButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  showFeedbackText = true,
  className = '',
}) {
  const [state, setState] = useState('idle') // 'idle' | 'copied' | 'failed'
  const timerRef = useRef(null)

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    },
    [],
  )

  async function handleCopy() {
    const ok = await copyTextSafe(String(value || ''))
    setState(ok ? 'copied' : 'failed')
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setState('idle'), 2000)
  }

  return (
    <span className={'cp-copy-wrap ' + className}>
      <button
        type="button"
        className={'cp-copy-btn' + (state === 'copied' ? ' is-copied' : '')}
        aria-label={state === 'copied' ? copiedLabel : label}
        title={state === 'copied' ? copiedLabel : label}
        onClick={handleCopy}
      >
        {state === 'copied' ? (
          <Check size={15} strokeWidth={2.5} aria-hidden="true" />
        ) : (
          <Copy size={15} strokeWidth={2} aria-hidden="true" />
        )}
      </button>
      {showFeedbackText && state !== 'idle' && (
        <span
          className={'cp-copy-feedback' + (state === 'failed' ? ' is-failed' : '')}
          role="status"
          aria-live="polite"
        >
          {state === 'copied' ? copiedLabel : 'Unable to copy'}
        </span>
      )}
    </span>
  )
}
