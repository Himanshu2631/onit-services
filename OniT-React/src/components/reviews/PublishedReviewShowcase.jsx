import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, Quote } from 'lucide-react'
import { canRotate, position, swipe, wrap } from './carousel.mjs'
import './showcase.css'

// Pass only public testimonials, normalized to { id, name, service, summary }.
export default function PublishedReviewShowcase({ reviews = [], paused = false, attribution }) {
  const root = useRef(null)
  const touch = useRef(null)
  const suppressClickUntil = useRef(0)
  const [index, setIndex] = useState(0)
  const [enabled, setEnabled] = useState(() =>
    typeof window !== 'undefined' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const [hovered, setHovered] = useState(false)
  const [visible, setVisible] = useState(false)
  const [touching, setTouching] = useState(false)
  const count = reviews.length
  const active = wrap(index, count)
  const running = canRotate({ count, enabled, visible, hovered, touching, paused })

  useEffect(() => {
    if (!root.current) return
    let inView = !('IntersectionObserver' in window)
    const sync = () => setVisible(inView && !document.hidden)
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const change = () => { if (motion?.matches) setEnabled(false) }
    const observer = inView ? null : new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      sync()
    })
    observer?.observe(root.current)
    sync()
    document.addEventListener('visibilitychange', sync)
    motion?.addEventListener?.('change', change)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
      motion?.removeEventListener?.('change', change)
    }
  }, [])

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setIndex(i => wrap(i + 1, count)), 6000)
    return () => clearInterval(timer)
  }, [running, count])

  function select(next) {
    setEnabled(false)
    setIndex(wrap(next, count))
  }

  function onKey(event) {
    if (count < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    select(active + (event.key === 'ArrowRight' ? 1 : -1))
  }

  function endTouch(event) {
    setTouching(false)
    const start = touch.current
    touch.current = null
    if (!start || count < 2) return
    const point = event.changedTouches[0]
    const move = swipe(point.clientX - start.clientX, point.clientY - start.clientY)
    if (move) {
      suppressClickUntil.current = Date.now() + 450
      select(active + move)
    }
  }

  return (
    <section className="ot-show" ref={root} aria-label="Customer experiences"
      aria-roledescription="carousel" onKeyDown={onKey}
      onFocusCapture={e => {
        if (e.target.matches(':focus-visible') && !e.target.closest('[data-play]')) setEnabled(false)
      }}>
      {count === 0 && <p>Customer stories will appear here when published.</p>}
      {count > 0 && <div className="ot-track"
        onPointerEnter={e => { if (e.pointerType === 'mouse') setHovered(true) }}
        onPointerLeave={() => setHovered(false)}
        onTouchStart={e => {
          setTouching(true)
          touch.current = e.touches.length === 1 ? e.touches[0] : null
        }}
        onTouchCancel={() => { setTouching(false); touch.current = null }}
        onTouchEnd={endTouch}>
        {reviews.map(({ id, name, service, summary }, i) => {
          const pos = position(i, active, count)
          const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
          return (
            <article key={id} className="ot-story" data-pos={pos} aria-hidden={pos !== 0}>
              <Quote size={32} fill="currentColor" strokeWidth={0} aria-hidden="true" />
              <p>{summary}</p>
              <div className="ot-person">
                <span aria-hidden="true">{initials}</span>
                <div><strong>{name}</strong><small>{service}</small></div>
              </div>
              {Math.abs(pos) === 1 && <button type="button" tabIndex={-1}
                className="ot-select" aria-label={'Show feedback from ' + name}
                onClick={() => { if (Date.now() >= suppressClickUntil.current) select(i) }} />}
            </article>
          )
        })}
      </div>}
      {count > 1 && <div className="ot-controls">
        <button type="button" data-play="" aria-label={enabled ? 'Pause rotation' : 'Start rotation'}
          onClick={() => setEnabled(value => !value)}>
          {enabled ? <Pause size={17} /> : <Play size={17} />}
        </button>
        <button type="button" aria-label="Previous review" onClick={() => select(active - 1)}>
          <ChevronLeft size={20} />
        </button>
        {count <= 6 ? <div className="ot-dots">{reviews.map((item, i) =>
          <button key={item.id} type="button" aria-current={active === i ? 'true' : undefined}
            aria-label={'Show review ' + (i + 1) + ' by ' + item.name}
            onClick={() => select(i)} />)}</div> : <span>{active + 1} / {count}</span>}
        <button type="button" aria-label="Next review" onClick={() => select(active + 1)}>
          <ChevronRight size={20} />
        </button>
      </div>}
      <span className="ot-sr" aria-live={enabled ? 'off' : 'polite'} aria-atomic="true">
        {count > 0 && [reviews[active].name, reviews[active].service, reviews[active].summary].join('. ')}
      </span>
      {count > 0 && <div className="ot-source">{attribution ?? 'Customer feedback summaries published by OniT Services.'}</div>}
    </section>
  )
}
