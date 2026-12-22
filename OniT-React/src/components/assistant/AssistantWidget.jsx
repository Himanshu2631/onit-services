import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { usePlatform } from '../../context/AppContext'
import {
  createAssistantContext,
  resetContextForIdentityChange,
} from '../../utils/assistantContext'
import { buildWelcomeMessage, processAssistantMessage } from '../../utils/assistantEngine'

// Lazy-load the chat panel so the floating launcher adds minimal weight to initial page loads
const AssistantPanel = lazy(() => import('./AssistantPanel'))

function shouldShowLauncher(pathname) {
  // Show primarily on public & customer-facing pages; hide on B2B/OEM/Provider/Admin portals
  if (
    pathname.startsWith('/client') ||
    pathname.startsWith('/oem') ||
    pathname.startsWith('/provider') ||
    pathname.startsWith('/admin')
  ) {
    return false
  }
  return true
}

export default function AssistantWidget() {
  const { state, session, modal } = usePlatform()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [context, setContext] = useState(() => createAssistantContext())
  const [messages, setMessages] = useState(() => [buildWelcomeMessage(session)])
  const identityKey = `${session?.role || 'guest'}:${session?.userId || 'anon'}`
  const prevIdentityRef = useRef(identityKey)
  const msgCounterRef = useRef(1)

  // Clear sensitive booking/user context automatically whenever active demo role or user changes
  useEffect(() => {
    if (prevIdentityRef.current !== identityKey) {
      setContext((prev) =>
        resetContextForIdentityChange(prevIdentityRef.current, identityKey, prev),
      )
      setMessages([buildWelcomeMessage(session)])
      prevIdentityRef.current = identityKey
    }
  }, [identityKey, session])

  const handleSend = useCallback(
    (text) => {
      const userId = `u-${msgCounterRef.current++}`
      const botId = `b-${msgCounterRef.current++}`
      const result = processAssistantMessage({
        text,
        context,
        state,
        session,
      })
      setContext(result.context)
      setMessages((prev) => [
        ...prev,
        { id: userId, role: 'user', text },
        {
          id: botId,
          role: 'assistant',
          intent: result.intent,
          text: result.text,
          cards: result.cards,
          quickReplies: result.quickReplies,
        },
      ])
    },
    [context, state, session],
  )

  const handleFeedback = useCallback((note) => {
    const botId = `b-${msgCounterRef.current++}`
    setMessages((prev) => [
      ...prev,
      { id: botId, role: 'assistant', text: note, cards: [], quickReplies: [] },
    ])
  }, [])

  const handleReset = useCallback(() => {
    setContext(createAssistantContext())
    setMessages([buildWelcomeMessage(session)])
  }, [session])

  // Allow contextual triggers (e.g. "Ask OniT Assist" on /services) to open the existing widget
  useEffect(() => {
    const onOpenAssist = (e) => {
      if (!shouldShowLauncher(location.pathname)) return
      setOpen(true)
      const prompt = typeof e?.detail?.prompt === 'string' ? e.detail.prompt.trim() : ''
      if (prompt) {
        window.setTimeout(() => handleSend(prompt), 40)
      }
    }
    window.addEventListener('onit:open-assist', onOpenAssist)
    return () => window.removeEventListener('onit:open-assist', onOpenAssist)
  }, [location.pathname, handleSend])

  const isCustomerRoute = location.pathname.startsWith('/customer')

  // Hide widget on B2B/OEM/Provider routes or whenever a booking/overlay dialog is open
  if (!shouldShowLauncher(location.pathname) || modal) return null

  return (
    <div className={'assist-root ' + (isCustomerRoute ? 'is-customer' : 'is-public')}>
      {open && (
        <Suspense fallback={null}>
          <AssistantPanel
            messages={messages}
            onSend={handleSend}
            onReset={handleReset}
            onClose={() => setOpen(false)}
            onFeedback={handleFeedback}
          />
        </Suspense>
      )}
      {!open && (
        <button
          type="button"
          className="assist-fab"
          aria-label="Open OniT Assist"
          title="OniT Assist — Your service assistant"
          onClick={() => setOpen(true)}
        >
          <Sparkles size={22} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
