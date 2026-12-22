import { useEffect, useRef, useState } from 'react'
import { RotateCcw, Send, X } from 'lucide-react'
import AssistantMessage from './AssistantMessage'

const ROLE_SUBTITLES = {
  customer: 'Customer service assistant',
  client: 'Corporate workspace assistant',
  oem: 'OEM operations assistant',
  provider: 'Partner job assistant',
}

const ROLE_PLACEHOLDERS = {
  customer: 'Ask about bookings, addresses, or services…',
  client: 'Ask about requests, bulk uploads, or invoices…',
  oem: 'Ask about tickets, warranty, TAT, or parts…',
  provider: 'Ask about requests, schedule, earnings, or KYC…',
}

export default function AssistantPanel({
  messages,
  sessionRole = '',
  onSend,
  onReset,
  onClose,
  onFeedback,
}) {
  const [draft, setDraft] = useState('')
  const scrollRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  function submitMessage(rawText) {
    const clean = String(rawText ?? draft).trim()
    if (!clean) return
    onSend(clean)
    setDraft('')
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submitMessage()
    }
  }

  const subtitle = ROLE_SUBTITLES[sessionRole] || 'Your service assistant'
  const placeholder = ROLE_PLACEHOLDERS[sessionRole] || 'Ask about services, PIN 201014 or bookings…'

  return (
    <>
      <button
        type="button"
        className="assist-sheet-backdrop"
        aria-label="Close OniT Assist"
        onClick={onClose}
      />
      <section
        className="assist-panel"
        role="dialog"
        aria-label="OniT Assist chat"
      >
        <header className="assist-head">
          <span className="assist-sheet-handle" aria-hidden="true" />
          <div className="assist-head-row">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="assist-avatar" aria-hidden="true">
                <img
                  src="/onit-mascot.webp"
                  alt=""
                  width="420"
                  height="253"
                  className="assist-head-mascot"
                  decoding="async"
                />
              </span>
              <div className="min-w-0">
                <strong className="block text-sm text-white leading-tight">OniT Assist</strong>
                <small className="block text-[11px] text-white/80 truncate">{subtitle}</small>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                className="assist-icon-btn"
                aria-label="Reset conversation"
                title="Reset conversation"
                onClick={onReset}
              >
                <RotateCcw size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="assist-icon-btn"
                aria-label="Close OniT Assist"
                title="Close"
                onClick={onClose}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        <div className="assist-disclosure" role="note">
          Local prototype assistant using sample data &amp; rule-based matching. No external AI APIs.
        </div>

        <div className="assist-body" ref={scrollRef} aria-live="polite">
          {messages.map((msg) => (
            <AssistantMessage
              key={msg.id}
              message={msg}
              onSendQuick={(txt) => submitMessage(txt)}
              onClosePanel={onClose}
              onFeedback={onFeedback}
            />
          ))}
        </div>

        <form
          className="assist-composer"
          onSubmit={(e) => {
            e.preventDefault()
            submitMessage()
          }}
        >
          <label htmlFor="onit-assist-input" className="sr-only">
            Message OniT Assist
          </label>
          <textarea
            id="onit-assist-input"
            ref={inputRef}
            rows="1"
            maxLength={400}
            className="assist-input"
            placeholder={placeholder}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            type="submit"
            className="assist-send-btn"
            aria-label="Send message"
            disabled={!draft.trim()}
          >
            <Send size={16} aria-hidden="true" />
          </button>
        </form>
      </section>
    </>
  )
}
