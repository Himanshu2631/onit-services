import { useEffect, useId, useRef } from 'react'

export default function RemoveAreaDialog({
  area,
  isLastArea = false,
  onKeep,
  onConfirmRemove,
}) {
  const titleId = useId()
  const keepRef = useRef(null)

  useEffect(() => {
    if (!area) return undefined
    window.setTimeout(() => keepRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onKeep()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [area, onKeep])

  if (!area) return null

  return (
    <div className="par-drawer-layer is-center" role="alertdialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="par-drawer-backdrop"
        aria-label="Keep area"
        onClick={onKeep}
      />

      <div className="par-confirm-card">
        <h2 id={titleId}>
          {isLastArea ? 'Keep at least one service area' : `Remove ${area.areaName}?`}
        </h2>

        <p>
          {isLastArea
            ? `You must keep at least one active service area to remain eligible for new job requests. Add another area before removing ${area.areaName}.`
            : 'You will no longer be considered for new job requests in this area. Your accepted jobs will remain unchanged.'}
        </p>

        <div className="par-confirm-actions">
          <button ref={keepRef} type="button" className="par-btn-outline" onClick={onKeep}>
            {isLastArea ? 'OK, keep area' : 'Keep area'}
          </button>
          {!isLastArea && (
            <button
              type="button"
              className="par-btn-danger"
              onClick={() => onConfirmRemove(area)}
            >
              Remove area
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
