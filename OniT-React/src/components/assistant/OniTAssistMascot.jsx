import './onitAssistBanner.css'

export default function OniTAssistMascot({
  size = 'banner',
  alt = '',
  className = '',
}) {
  return (
    <img
      src="/onit-mascot.webp"
      alt={alt}
      width="420"
      height="253"
      decoding="async"
      aria-hidden={alt ? undefined : 'true'}
      className={`oab-mascot is-${size}${className ? ` ${className}` : ''}`}
    />
  )
}
