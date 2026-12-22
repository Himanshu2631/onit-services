import { Award, IdCard, MapPinHouse } from 'lucide-react'

const ICONS = {
  identity: IdCard,
  address: MapPinHouse,
  skills: Award,
}

// Generic fictional document visual — zero government layout or real personal info.
export default function SampleDocumentIllustration({
  docKey = 'identity',
  lines = [],
  variant = 'sample', // 'sample' | 'clear' | 'unclear'
  compact = false,
}) {
  const Icon = ICONS[docKey] || IdCard
  const isUnclear = variant === 'unclear'

  return (
    <div
      className={
        'pkyc-sample-doc' +
        (compact ? ' is-compact' : '') +
        (isUnclear ? ' is-unclear' : '')
      }
      aria-hidden={variant !== 'sample'}
    >
      <div className="pkyc-doc-top">
        <span className="pkyc-doc-mini-icon" aria-hidden="true">
          <Icon size={compact ? 14 : 18} strokeWidth={2} />
        </span>
        <div className="pkyc-doc-bars">
          {compact ? (
            <>
              <span className="pkyc-bar w-65" />
              <span className="pkyc-bar w-45" />
            </>
          ) : (
            <strong className="pkyc-doc-heading">{lines[0] || 'SAMPLE DOCUMENT'}</strong>
          )}
        </div>
      </div>

      <div className="pkyc-doc-lines">
        {compact ? (
          <>
            <span className="pkyc-bar w-90" />
            <span className="pkyc-bar w-75" />
            <span className="pkyc-bar w-55" />
          </>
        ) : (
          lines.slice(1).map((line, i) => (
            <span key={i} className="pkyc-doc-line">
              {line}
            </span>
          ))
        )}
      </div>

      <span className="pkyc-watermark" aria-hidden="true">
        SAMPLE
      </span>
    </div>
  )
}
