import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { usePlatform } from '../../context/AppContext'
import {
  createAssistantContext,
  resetContextForIdentityChange,
} from '../../utils/assistantContext'
import { buildWelcomeMessage, processAssistantMessage } from '../../utils/assistantEngine'
import './assistantRole.css'

// Lazy-load the chat panel so the floating launcher adds minimal weight to initial page loads
const AssistantPanel = lazy(() => import('./AssistantPanel'))

function shouldShowLauncher(pathname) {
  // Available across public site and all four user dashboards (Customer, Client, OEM, Provider).
  // Kept hidden only inside the internal Admin console.
  if (pathname.startsWith('/admin')) {
    return false
  }
  return true
}

function getLauncherScopeClass(pathname) {
  if (pathname.startsWith('/customer')) return 'is-customer'
  if (pathname.startsWith('/client')) return 'is-client'
  if (pathname.startsWith('/oem')) return 'is-oem'
  if (pathname.startsWith('/provider')) return 'is-provider'
  return 'is-public'
}

export default function AssistantWidget() {
  const { state, session, modal } = usePlatform()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [portalScope, setPortalScope] = useState(null)
  const [context, setContext] = useState(() => createAssistantContext())
  const [messages, setMessages] = useState(() => [buildWelcomeMessage(session, state)])
  const identityKey = `${session?.role || 'guest'}:${session?.userId || 'anon'}`
  const tooltipId = useId()
  const prevIdentityRef = useRef(identityKey)
  const msgCounterRef = useRef(1)

  // Clear sensitive booking/user context and scope automatically whenever role or account changes
  useEffect(() => {
    if (prevIdentityRef.current !== identityKey) {
      setContext((prev) =>
        resetContextForIdentityChange(prevIdentityRef.current, identityKey, prev),
      )
      setPortalScope(null)
      setMessages([buildWelcomeMessage(session, state)])
      setOpen(false)
      prevIdentityRef.current = identityKey
    }
  }, [identityKey, session, state])

  // Broadcast open state so floating mobile PWA install prompt hides while chat is active
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('onit:assist-state', { detail: { open } }))
  }, [open])

  // Receive live site / category filter scope from Corporate Client & OEM portals
  useEffect(() => {
    const onScope = (e) => {
      const detail = e?.detail || null
      if (!detail || !detail.role) return
      setPortalScope(detail)
    }
    window.addEventListener('onit:assist-scope', onScope)
    return () => window.removeEventListener('onit:assist-scope', onScope)
  }, [])

  const handleSend = useCallback(
    (text) => {
      const userId = `u-${msgCounterRef.current++}`
      const botId = `b-${msgCounterRef.current++}`
      const result = processAssistantMessage({
        text,
        context,
        state,
        session,
        portalScope,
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
    [context, state, session, portalScope],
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
    setMessages([buildWelcomeMessage(session, state)])
  }, [session, state])

  // Allow contextual triggers (e.g. mobile bottom-nav Assist or "Ask OniT Assist") to open the widget
  useEffect(() => {
    const onOpenAssist = (e) => {
      if (!shouldShowLauncher(location.pathname)) return
      const serviceId = typeof e?.detail?.serviceId === 'string' ? e.detail.serviceId : ''
      const pincode = typeof e?.detail?.pincode === 'string' ? e.detail.pincode : ''
      if (serviceId || pincode) {
        setContext((prev) => ({
          ...prev,
          ...(serviceId ? { serviceId } : {}),
          ...(pincode ? { pincode } : {}),
        }))
      }
      setOpen(true)
      const prompt = typeof e?.detail?.prompt === 'string' ? e.detail.prompt.trim() : ''
      if (prompt) {
        window.setTimeout(() => handleSend(prompt), 40)
      }
    }
    window.addEventListener('onit:open-assist', onOpenAssist)
    return () => window.removeEventListener('onit:open-assist', onOpenAssist)
  }, [location.pathname, handleSend])

  const scopeClass = getLauncherScopeClass(location.pathname)

  // Hide widget on Admin routes or whenever a global booking/overlay dialog is open
  if (!shouldShowLauncher(location.pathname) || modal) return null

  return (
    <div className={'assist-root ' + scopeClass}>
      {open && (
        <Suspense fallback={null}>
          <AssistantPanel
            messages={messages}
            sessionRole={session?.role || ''}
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
          className="assist-fab assist-fab-mascot"
          aria-label="Open OniT Assist"
          aria-describedby={tooltipId}
          onClick={() => setOpen(true)}
        >
          <span id={tooltipId} role="tooltip" className="assist-tooltip">
            Hi! Need help?
          </span>
          <span className="assist-mascot-stage" aria-hidden="true">
            <img
              src="/onit-mascot-body.webp"
              alt=""
              width="420"
              height="253"
              className="assist-mascot-layer assist-mascot-body"
              decoding="async"
            />
            <img
              src="/onit-mascot-hand.webp"
              alt=""
              width="420"
              height="253"
              className="assist-mascot-layer assist-mascot-hand"
              decoding="async"
            />
          </span>
        </button>
      )}
    </div>
  )
}
