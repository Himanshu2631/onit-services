import { useEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// Scroll restoration across SPA route transitions:
// - Opens newly navigated pages at the top (fixes footer link navigation leaving users at bottom).
// - Preserves anchor (#hash) navigation cleanly.
// - Does NOT reset scroll when only query params (filters/tabs) change.
// - Restores prior scroll position on browser back/forward (POP).
export default function ScrollManager() {
  const location = useLocation()
  const navType = useNavigationType()
  const prevPathnameRef = useRef(location.pathname)
  const positionsRef = useRef(new Map())

  useEffect(() => {
    const saveCurrent = () => {
      positionsRef.current.set(location.key, window.scrollY)
    }
    return saveCurrent
  }, [location.key])

  useEffect(() => {
    const pathnameChanged = prevPathnameRef.current !== location.pathname
    prevPathnameRef.current = location.pathname

    if (location.hash) {
      const targetId = location.hash.slice(1)
      const raf = window.requestAnimationFrame(() => {
        const el = document.getElementById(targetId)
        if (el) el.scrollIntoView({ behavior: 'auto' })
      })
      return () => window.cancelAnimationFrame(raf)
    }

    if (navType === 'POP') {
      const savedY = positionsRef.current.get(location.key)
      if (typeof savedY === 'number') {
        const raf = window.requestAnimationFrame(() => {
          window.scrollTo({ top: savedY, left: 0, behavior: 'auto' })
        })
        return () => window.cancelAnimationFrame(raf)
      }
      return undefined
    }

    if (pathnameChanged) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
    return undefined
  }, [location.pathname, location.hash, location.key, navType])

  return null
}
