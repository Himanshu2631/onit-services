import { Award, IdCard, MapPinHouse } from 'lucide-react'

const ICONS = {
  identity: IdCard,
  address: MapPinHouse,
  skills: Award,
}

// Generic fictional document visual — zero government layout or real personal info.
// Supports preview variants: 'sample' | 'clear' | 'blurred' | 'cropped' | 'glare' | 'unclear'
export default function SampleDocumentIllustration({
  docKey = 'identity',
  lines = [],
  variant = 'sample',
  compact = false,
}) {
  const Icon = ICONS[docKey] || IdCard
  const variantClass =
    variant === 'blurred' || variant === 'unclear'
      ? ' is-blurred'
      : variant === 'cropped'
        ? ' is-cropped'
        : variant === 'glare'
          ? ' is-glare'
          : ''

  return (
    <div
      className={
        'pkyc-sample-doc' +
        (compact ? ' is-compact' : '') +
        variantClass
      }
      aria-hidden={variant !== 'sample'}
    >
      <div className="pkyc-doc-inner">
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
      </div>

      {variant === 'glare' && <span className="pkyc-glare-band" aria-hidden="true" />}

      <span className="pkyc-watermark" aria-hidden="true">
        SAMPLE
      </span>
    </div>
  )
}
