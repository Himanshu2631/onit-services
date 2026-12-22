import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, ShieldAlert } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  buildKycChecklist,
  computeKycSummary,
  KYC_COPY,
} from '../../../utils/providerKyc'
import KycProgressBanner from './KycProgressBanner'
import KycChecklist from './KycChecklist'
import KycDocumentDrawer from './KycDocumentDrawer'
import { KycHelpAndFaq, KycSummaryCard, KycTipsCard } from './KycTipsAndSummary'
import './providerKyc.css'

export default function ProviderKycPage({ provider }) {
  const { state, actions } = usePlatform()
  const toastTimerRef = useRef(null)

  const [lang, setLang] = useState('en')
  const [drawerState, setDrawerState] = useState({ key: '', mode: 'submit' })
  const [toast, setToast] = useState('')

  useEffect(() => {
    setDrawerState({ key: '', mode: 'submit' })
  }, [provider?.id])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const copy = KYC_COPY[lang] || KYC_COPY.en
  const kycRecord = state.providerKyc?.[provider?.id] || {}

  const summary = useMemo(() => computeKycSummary(kycRecord), [kycRecord])
  const checklist = useMemo(() => buildKycChecklist(kycRecord, lang), [kycRecord, lang])

  const activeItem = drawerState.key
    ? checklist.find((item) => item.key === drawerState.key) || null
    : null
  const nextIncompleteItem = useMemo(
    () =>
      checklist.find(
        (item) => item.key !== drawerState.key && (!item.isSubmitted || item.status === 'needs_correction'),
      ) || null,
    [checklist, drawerState.key],
  )
  const correctionItem = checklist.find((item) => item.status === 'needs_correction') || null

  function handleSubmitSample(docKey, fileName) {
    actions.updateProviderKyc({
      providerId: provider.id,
      docKey,
      status: 'sample_submitted',
      fileName,
    })
    const docCopy = copy.docs[docKey]
    setToast(docCopy?.successMsg || 'Sample document submitted.')
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 4000)
  }

  return (
    <div className="prov-kyc-page" lang={lang}>
      {/* 1. Page Header with functional English | हिन्दी toggle */}
      <header className="pkyc-header">
        <div>
          <h1>{copy.pageTitle}</h1>
          <p>{copy.pageSubtitle}</p>
        </div>

        <div className="pkyc-lang-toggle" role="group" aria-label="Language selector">
          <button
            type="button"
            className={lang === 'en' ? 'is-active' : ''}
            aria-pressed={lang === 'en'}
            onClick={() => setLang('en')}
          >
            English
          </button>
          <button
            type="button"
            className={lang === 'hi' ? 'is-active' : ''}
            aria-pressed={lang === 'hi'}
            onClick={() => setLang('hi')}
          >
            हिन्दी
          </button>
        </div>
      </header>

      {toast && (
        <div className="pkyc-toast" role="status" aria-live="polite">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Dark Teal Verification Progress Banner */}
      <KycProgressBanner
        summary={summary}
        copy={copy}
        onContinue={() =>
          summary.nextIncompleteKey &&
          setDrawerState({ key: summary.nextIncompleteKey, mode: 'submit' })
        }
      />

      {/* 3. Compact Amber Prototype Safety Strip */}
      <div className="pkyc-safety-strip" role="note">
        <ShieldAlert size={19} aria-hidden="true" />
        <span>{copy.safetyNote}</span>
      </div>

      {/* 4. Responsive 65/35 Grid (explicit mobile order via CSS grid) */}
      <div className="pkyc-layout">
        <div className="pkyc-area-checklist">
          <KycChecklist
            items={checklist}
            copy={copy}
            onOpenSubmit={(key) => setDrawerState({ key, mode: 'submit' })}
            onOpenView={(key) => setDrawerState({ key, mode: 'view' })}
          />
        </div>

        <div className="pkyc-area-summary">
          <KycSummaryCard
            summary={summary}
            copy={copy}
            correctionItem={correctionItem}
            onOpenDoc={(key) => setDrawerState({ key, mode: 'submit' })}
          />
        </div>

        <div className="pkyc-area-tips">
          <KycTipsCard copy={copy} />
        </div>

        <div className="pkyc-area-help">
          <KycHelpAndFaq copy={copy} />
        </div>
      </div>

      {/* 5. Guided Step-by-Step Sample Submission / Preview Drawer */}
      <KycDocumentDrawer
        item={activeItem}
        mode={drawerState.mode}
        nextItem={nextIncompleteItem}
        copy={copy}
        onClose={() => setDrawerState({ key: '', mode: 'submit' })}
        onSubmitSample={handleSubmitSample}
        onSwitchToReplace={(key) => setDrawerState({ key, mode: 'submit' })}
        onContinueNext={(key) => setDrawerState({ key, mode: 'submit' })}
      />
    </div>
  )
}
