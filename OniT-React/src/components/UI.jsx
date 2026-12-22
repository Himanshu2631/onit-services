import { useEffect, useId, useRef } from 'react'
import { Check, X, Star } from 'lucide-react'
import { useApp } from '../store'
export function Art({ i }) {
  return (
    <span
      aria-hidden="true"
      className="sprite"
      style={{ backgroundPosition: (i % 3) * 50 + '% ' + Math.floor(i / 3) * 100 + '%' }}
    />
  )
}
export function Dialog({ title, children }) {
  const ref = useRef(null)
  const titleId = useId()
  const { close } = useApp()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => {
    ref.current.scrollTop = 0
    ref.current.querySelector('h2').focus({ preventScroll: true })
  }, [title])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="p-5 sm:p-7">
        <div className="flex justify-between items-center gap-3 mb-5">
          <h2 tabIndex={-1} id={titleId} className="outline-none">
            {title}
          </h2>
          <button className="close" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="stack">{children}</div>
      </div>
    </dialog>
  )
}
export function Option({ title, note, selected, onClick, icon }) {
  return (
    <button
      type="button"
      className={'option ' + (selected ? 'selected' : '')}
      onClick={onClick}
      aria-pressed={typeof selected === 'boolean' ? selected : undefined}
    >
      {icon}
      <span className="flex-1">
        {title}
        <small>{note}</small>
      </span>
      {selected && <Check aria-hidden="true" />}
    </button>
  )
}
export function Stars() {
  return (
    <span role="img" aria-label="4.8 out of 5 stars" className="inline-flex gap-0.5 text-amber-400">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} style={{ clipPath: n === 5 ? 'inset(0 20% 0 0)' : undefined }}>
          <Star fill="currentColor" size={20} />
        </span>
      ))}
    </span>
  )
}
export function Row({ title, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{title}</span>
      <b>{value}</b>
    </div>
  )
}
