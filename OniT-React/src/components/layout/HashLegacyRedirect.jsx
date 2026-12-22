import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const HASH_MAP = {
  '#home': '/',
  '#about': '/about',
  '#bookings': '/bookings',
  '#desk': '/desk',
  '#ratings': '/reviews',
}

export default function HashLegacyRedirect() {
  const { hash } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const target = HASH_MAP[hash]
    if (target) {
      navigate(target, { replace: true })
    }
  }, [hash, navigate])

  return null
}
