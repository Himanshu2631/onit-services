import { useEffect, useId, useRef, useState } from 'react'
import {
  CheckCircle2,
  FileText,
  Info,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react'
import SampleDocumentIllustration from './SampleDocumentIllustration'

export default function KycDocumentDrawer({
  item,
  mode = 'submit', // 'submit' | 'view'
  copy,
  onClose,
  onSubmitSample,
  onSwitchToReplace,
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
  const isReplace = !isView && item.isSubmitted

  function handleConfirmSubmit() {
    onSubmitSample(item.key, item.sampleFileName)
    setSubmittedSuccess(true)
  }

  return (
    <div className="pkyc-modal-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="pkyc-modal-backdrop"
        aria-label={copy.closeBtn}
        onClick={onClose}
      />

      <div className="pkyc-modal-card">
        <header className="pkyc-modal-head">
          <div>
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
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="pkyc-modal-body">
          <div className="pkyc-safety-strip is-compact" role="note">
            <ShieldAlert size={16} aria-hidden="true" />
            <span>{copy.safetyNote}</span>
          </div>

          {submittedSuccess ? (
            <div className="pkyc-success-box" role="status">
              <span className="pkyc-success-icon" aria-hidden="true">
                <CheckCircle2 size={26} />
              </span>
              <h3>{item.successMsg}</h3>
              <p>{copy.submittedNotice}</p>
            </div>
          ) : isView ? (
            <div className="pkyc-view-card">
              <SampleDocumentIllustration docKey={item.key} lines={item.sampleLines} />
              <dl className="pkyc-meta-dl">
                <div>
                  <dt>{copy.docTypeLabel}</dt>
                  <dd>{item.name}</dd>
                </div>
                <div>
                  <dt>{copy.fileNameLabel}</dt>
                  <dd>{item.fileName || item.sampleFileName}</dd>
                </div>
                <div>
                  <dt>{copy.statusFieldLabel}</dt>
                  <dd>
                    <span className={`pkyc-status-pill is-${item.status}`}>
                      {item.statusLabel}
                    </span>
                  </dd>
                </div>
                {item.updatedAtText && (
                  <div>
                    <dt>{copy.recordedDateLabel}</dt>
                    <dd className="tabular-nums">{item.updatedAtText}</dd>
                  </div>
                )}
              </dl>
            </div>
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
                  <FileText size={17} aria-hidden="true" />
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
                      <span>{copy.replaceBtn}</span>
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

        <footer className="pkyc-modal-foot">
          {submittedSuccess ? (
            <button type="button" className="pkyc-btn-primary" onClick={onClose}>
              {copy.doneBtn}
            </button>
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
                {isReplace ? copy.replaceConfirmBtn : copy.submitSampleBtn}
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  )
}
