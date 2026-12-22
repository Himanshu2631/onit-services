/**
 * Official OniT Services logo component.
 * Uses high-resolution transparent PNG variants derived directly from the
 * official onit.services logo (house emblem, embedded QR, OniT wordmark,
 * and "Everything" tagline) with original brand colours and proportions.
 *
 * - variant="light": dark #0B1F1E lettering for white/light backgrounds.
 * - variant="dark":  original white lettering for dark backgrounds (e.g. footer, admin sidebar).
 */
export const ONIT_LOGO_ASSETS = {
  light: '/onit-logo-light.png',
  dark: '/onit-logo-dark.png',
}

const SIZE_CLASSES = {
  navbar: 'onit-logo-navbar',
  dashboard: 'onit-logo-dashboard',
  footer: 'onit-logo-footer',
  compact: 'onit-logo-compact',
}

export default function OniTLogo({
  variant = 'light',
  size = 'navbar',
  alt = 'OniT Everything',
  className = '',
  loading = 'eager',
  fetchPriority,
}) {
  const src = variant === 'dark' ? ONIT_LOGO_ASSETS.dark : ONIT_LOGO_ASSETS.light
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.navbar

  return (
    <img
      src={src}
      alt={alt}
      width="258"
      height="124"
      loading={loading}
      fetchPriority={fetchPriority}
      decoding="async"
      className={['onit-logo-img', sizeClass, className].filter(Boolean).join(' ')}
    />
  )
}
