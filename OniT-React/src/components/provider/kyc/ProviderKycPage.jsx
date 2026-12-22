import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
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
import { KycGuidelinesSection, KycHelpAndFaq } from './KycTipsAndSummary'
import './providerKyc.css'

export default function ProviderKycPage({ provider }) {
  const { state, actions } = usePlatform()
  const [searchParams] = useSearchParams()
  const toastTimerRef = useRef(null)

  const docParam = searchParams.get('doc')
  const validDocParam = ['identity', 'address', 'skills'].includes(docParam) ? docParam : ''

  const [lang, setLang] = useState('en')
  const [drawerState, setDrawerState] = useState({ key: '', mode: 'submit' })
  const [focusedKey, setFocusedKey] = useState(validDocParam)
  const [toast, setToast] = useState('')

  useEffect(() => {
    setDrawerState({ key: '', mode: 'submit' })
    setFocusedKey(validDocParam)
  }, [provider?.id, validDocParam])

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

  const allSubmitted = summary.submittedCount >= summary.total && summary.needsCorrectionCount === 0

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
      {/* 1. Page Header with English | हिन्दी switcher */}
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
          <CheckCircle2 size={17} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Compact Dark-Green Verification Progress Banner (~145–160px) */}
      <KycProgressBanner
        summary={summary}
        copy={copy}
        onContinue={() =>
          summary.nextIncompleteKey &&
          setDrawerState({ key: summary.nextIncompleteKey, mode: 'submit' })
        }
      />

      {/* 3. Compact Amber Demo Mode Strip */}
      <div className="pkyc-safety-strip" role="note">
        <ShieldAlert size={17} aria-hidden="true" />
        <span>{copy.safetyNote}</span>
      </div>

      {/* 4. Three Equal-Width Interactive Document Cards */}
      <KycChecklist
        items={checklist}
        copy={copy}
        focusedKey={focusedKey}
        onOpenSubmit={(key) => setDrawerState({ key, mode: 'submit' })}
        onOpenView={(key) => setDrawerState({ key, mode: 'view' })}
      />

      {/* 5. Compact Expandable Document Guidelines */}
      <KycGuidelinesSection
        key={`${provider?.id}-${allSubmitted}`}
        copy={copy}
        defaultOpen={!allSubmitted}
      />

      {/* 6. Compact Mint FAQ Section with Integrated Contact Support */}
      <KycHelpAndFaq copy={copy} />

      {/* 7. Centred Preview / Replace Modal */}
      <KycDocumentDrawer
        item={activeItem}
        mode={drawerState.mode}
        copy={copy}
        onClose={() => setDrawerState({ key: '', mode: 'submit' })}
        onSubmitSample={handleSubmitSample}
        onSwitchToReplace={(key) => setDrawerState({ key, mode: 'submit' })}
      />
    </div>
  )
}
