import { useEffect, useId, useRef, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import SampleDocumentIllustration from './SampleDocumentIllustration'

export default function KycDocumentDrawer({
  item,
  mode = 'submit', // 'submit' | 'view'
  nextItem = null,
  copy,
  onClose,
  onSubmitSample,
  onSwitchToReplace,
  onContinueNext,
}) {
  const titleId = useId()
  const closeRef = useRef(null)
  const [selectedSample, setSelectedSample] = useState(false)
  const [submittedSuccess, setSubmittedSuccess] = useState(false)

  useEffect(() => {
    setSelectedSample(false)
    setSubmittedSuccess(false)
  }, [item?.key, mode])

  useEffect(() => {
    if (!item) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [item, onClose])

  if (!item) return null

  const isView = mode === 'view'

  function handleConfirmSubmit() {
    onSubmitSample(item.key, item.sampleFileName)
    setSubmittedSuccess(true)
  }

  return (
    <div className="pkyc-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="pkyc-drawer-backdrop"
        aria-label={copy.closeBtn}
        onClick={onClose}
      />

      <aside className="pkyc-drawer-panel">
        <header className="pkyc-drawer-head">
          <div>
            <span className="pkyc-step-kicker tabular-nums">{copy.stepWord(item.stepNumber)}</span>
            <h2 id={titleId}>{isView ? item.name : item.drawerTitle}</h2>
            <p>{isView ? item.desc : item.drawerSub}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="pkyc-drawer-close"
            aria-label={copy.closeBtn}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="pkyc-drawer-body">
          {/* Always-visible demo disclosure inside drawer */}
          <div className="pkyc-safety-strip is-compact" role="note">
            <ShieldAlert size={16} aria-hidden="true" />
            <span>{copy.safetyNote}</span>
          </div>

          {submittedSuccess ? (
            <div className="pkyc-success-box" role="status">
              <span className="pkyc-success-icon" aria-hidden="true">
                <CheckCircle2 size={28} />
              </span>
              <h3>{item.successMsg}</h3>
              <p>{copy.submittedNotice}</p>
            </div>
          ) : isView ? (
            <>
              <div className="pkyc-view-card">
                <SampleDocumentIllustration docKey={item.key} lines={item.sampleLines} />
                <dl className="pkyc-meta-dl">
                  <div>
                    <dt>{copy.docTypeLabel}</dt>
                    <dd>{item.sampleDocType}</dd>
                  </div>
                  <div>
                    <dt>{copy.fileNameLabel}</dt>
                    <dd>{item.fileName || item.sampleFileName}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{item.statusLabel}</dd>
                  </div>
                  {item.updatedAtText && (
                    <div>
                      <dt>{copy.recordedDateLabel}</dt>
                      <dd className="tabular-nums">{item.updatedAtText}</dd>
                    </div>
                  )}
                </dl>
              </div>
              {item.isVerified && (
                <div className="pkyc-info-note" role="note">
                  <ShieldCheck size={16} aria-hidden="true" />
                  <span>{copy.replaceWarning}</span>
                </div>
              )}
            </>
          ) : (
            <>
              <SampleDocumentIllustration docKey={item.key} lines={item.sampleLines} />

              {item.isVerified && (
                <div className="pkyc-info-note is-warn" role="note">
                  <Info size={16} aria-hidden="true" />
                  <span>{copy.replaceWarning}</span>
                </div>
              )}

              {!selectedSample ? (
                <button
                  type="button"
                  className="pkyc-select-sample-btn"
                  onClick={() => setSelectedSample(true)}
                >
                  <FileText size={18} aria-hidden="true" />
                  <span>{copy.useSampleBtn}</span>
                </button>
              ) : (
                <div className="pkyc-selected-box">
                  <div className="pkyc-selected-head">
                    <strong>{copy.previewHeading}</strong>
                    <button
                      type="button"
                      className="pkyc-inline-reset"
                      onClick={() => setSelectedSample(false)}
                    >
                      <RefreshCw size={13} aria-hidden="true" />
                      <span>{copy.replaceSample}</span>
                    </button>
                  </div>
                  <dl className="pkyc-meta-dl">
                    <div>
                      <dt>{copy.docTypeLabel}</dt>
                      <dd>{item.sampleDocType}</dd>
                    </div>
                    <div>
                      <dt>{copy.fileNameLabel}</dt>
                      <dd>{item.sampleFileName}</dd>
                    </div>
                  </dl>
                </div>
              )}

              <p className="pkyc-drawer-disclaimer">{copy.submittedNotice}</p>
            </>
          )}
        </div>

        <footer className="pkyc-drawer-foot">
          {submittedSuccess ? (
            <>
              <button type="button" className="pkyc-btn-outline" onClick={onClose}>
                {copy.doneBtn}
              </button>
              {nextItem && (
                <button
                  type="button"
                  className="pkyc-btn-primary"
                  onClick={() => onContinueNext(nextItem.key)}
                >
                  <span>{copy.continueTo(nextItem.name)}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
            </>
          ) : isView ? (
            <>
              <button type="button" className="pkyc-btn-outline" onClick={onClose}>
                {copy.closeBtn}
              </button>
              <button
                type="button"
                className="pkyc-btn-primary"
                onClick={() => onSwitchToReplace(item.key)}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>{copy.replaceSample}</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" className="pkyc-btn-outline" onClick={onClose}>
                {copy.backBtn}
              </button>
              <button
                type="button"
                className="pkyc-btn-primary"
                disabled={!selectedSample}
                onClick={handleConfirmSubmit}
              >
                {copy.submitSampleBtn}
              </button>
            </>
          )}
        </footer>
      </aside>
    </div>
  )
}
