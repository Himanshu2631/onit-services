import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CONTACT_ROLE_IDS,
  createEmptyDraft,
  createInitialDrafts,
} from '../../utils/contactPage'
import ContactRoleTabs from '../../components/contact/ContactRoleTabs'
import ContactInformation from '../../components/contact/ContactInformation'
import DynamicEnquiryForm from '../../components/contact/DynamicEnquiryForm'
import CoverageChecker from '../../components/contact/CoverageChecker'
import ContactFAQ from '../../components/contact/ContactFAQ'
import '../../components/contact/contact.css'

export default function ContactPage() {
  // Temporary React state only — drafts clear when leaving the page; never stored in localStorage
  const [activeRole, setActiveRole] = useState(CONTACT_ROLE_IDS.CUSTOMER)
  const [drafts, setDrafts] = useState(() => createInitialDrafts())
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const showToast = useCallback((message) => {
    setToast(message)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2700)
  }, [])

  const handleUpdateDraft = useCallback((roleId, patch) => {
    setDrafts((prev) => ({
      ...prev,
      [roleId]: {
        ...prev[roleId],
        ...patch,
      },
    }))
  }, [])

  const handleResetDraft = useCallback((roleId) => {
    setDrafts((prev) => ({
      ...prev,
      [roleId]: createEmptyDraft(roleId),
    }))
  }, [])

  return (
    <div className="ct-page">
      <div className="ct-wrap" id="contact">
        {/* 1. Centered Header */}
        <header className="ct-intro">
          <div className="ct-eyebrow">CONTACT ONIT</div>
          <h1>
            How can we <span>help you today?</span>
          </h1>
          <p>
            Choose a topic to get help with a visit, a business request or joining OniT.
          </p>
        </header>

        {/* 2. Four-Tab Segmented Role Selector */}
        <ContactRoleTabs activeRole={activeRole} onChange={setActiveRole} />

        {/* 3. Two-Column Contact Layout (Left panel ~39% / Right form ~61%) */}
        <div className="ct-layout">
          <ContactInformation onNotify={showToast} />
          <DynamicEnquiryForm
            roleId={activeRole}
            draft={drafts[activeRole]}
            onUpdateDraft={handleUpdateDraft}
            onResetDraft={handleResetDraft}
          />
        </div>
      </div>

      {/* 4. Interactive Light-Mint PIN Coverage Checker */}
      <CoverageChecker />

      {/* 5. Contextual FAQ Accordion */}
      <ContactFAQ roleId={activeRole} />

      {/* Temporary Clipboard Notification */}
      {toast && (
        <div className="ct-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  )
}
