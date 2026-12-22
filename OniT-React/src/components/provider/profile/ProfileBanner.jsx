import { useEffect, useRef, useState } from 'react'
import { Briefcase, Camera, Check, MapPin, ShieldCheck, Star, Wrench } from 'lucide-react'
import {
  getPersonInitials,
  getSampleAvatarPreset,
  SAMPLE_AVATARS,
} from '../../../utils/providerProfile'

export default function ProfileBanner({
  provider,
  specialisation,
  locationLabel,
  kycStatus,
  reviewStats,
  totalCompleted = 0,
  onSelectAvatar,
  onNavigate,
}) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const pickerRef = useRef(null)

  const isOnline = provider?.availability === 'available'
  const initials = getPersonInitials(provider?.name)
  const activeAvatar = getSampleAvatarPreset(provider?.avatarId)
  const skillCount = Array.isArray(provider?.skills) ? provider.skills.length : 0
  const areaCount = Array.isArray(provider?.pincodes) ? provider.pincodes.length : 0
  const ratingText =
    reviewStats?.average !== null && reviewStats?.average !== undefined
      ? `${reviewStats.average.toFixed ? reviewStats.average.toFixed(1) : reviewStats.average}/5`
      : '—'
  const ratingSub =
    reviewStats?.count > 0
      ? `${reviewStats.count} ${reviewStats.count === 1 ? 'review' : 'reviews'}`
      : 'No reviews yet'

  useEffect(() => {
    if (!pickerOpen) return undefined
    const onDown = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) setPickerOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setPickerOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [pickerOpen])

  const stats = [
    {
      key: 'rating',
      label: 'Avg rating',
      value: ratingText,
      sub: ratingSub,
      to: '/provider/reviews',
      Icon: Star,
      gold: true,
    },
    {
      key: 'completed',
      label: 'Completed jobs',
      value: totalCompleted,
      sub: 'Recorded visits',
      to: '/provider/jobs',
      Icon: Briefcase,
    },
    {
      key: 'skills',
      label: 'Registered skills',
      value: skillCount,
      sub: skillCount === 1 ? 'Category' : 'Categories',
      to: '/provider/skills',
      Icon: Wrench,
    },
    {
      key: 'areas',
      label: 'Service areas',
      value: areaCount,
      sub: areaCount === 1 ? 'PIN code' : 'PIN codes',
      to: '/provider/areas',
      Icon: MapPin,
    },
  ]

  return (
    <section className="ppr-banner" aria-label="Professional profile summary">
      <svg className="ppr-banner-arcs" viewBox="0 0 360 200" fill="none" aria-hidden="true">
        <circle cx="320" cy="30" r="120" stroke="rgba(101, 224, 204, 0.09)" strokeWidth="1.5" />
        <circle cx="320" cy="30" r="175" stroke="rgba(101, 224, 204, 0.05)" strokeWidth="1" />
        <circle cx="40" cy="210" r="95" stroke="rgba(101, 224, 204, 0.05)" strokeWidth="1" />
      </svg>

      <div className="ppr-banner-inner">
        <div className="ppr-banner-id">
          <div className="ppr-avatar-wrap" ref={pickerRef}>
            <div
              className="ppr-avatar-lg"
              style={{
                background: activeAvatar.bg,
                borderColor: activeAvatar.border,
                color: activeAvatar.fg,
              }}
              aria-hidden="true"
            >
              {initials}
            </div>
            <button
              type="button"
              className="ppr-avatar-cam"
              aria-label="Change demo avatar"
              aria-expanded={pickerOpen}
              onClick={() => setPickerOpen((v) => !v)}
            >
              <Camera size={14} strokeWidth={2.2} aria-hidden="true" />
            </button>

            {pickerOpen && (
              <div className="ppr-avatar-pop" role="dialog" aria-label="Choose a sample avatar">
                <span className="ppr-avatar-pop-title">Choose sample avatar</span>
                <div className="ppr-avatar-swatches">
                  {SAMPLE_AVATARS.map((preset) => {
                    const selected = activeAvatar.id === preset.id
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className={'ppr-avatar-swatch' + (selected ? ' is-selected' : '')}
                        style={{
                          background: preset.bg,
                          borderColor: preset.border,
                          color: preset.fg,
                        }}
                        title={preset.label}
                        aria-label={preset.label}
                        aria-pressed={selected}
                        onClick={() => {
                          onSelectAvatar?.(preset.id)
                          setPickerOpen(false)
                        }}
                      >
                        {selected ? <Check size={14} strokeWidth={2.8} /> : initials}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="ppr-id-meta">
            <div className="ppr-name-row">
              <h2>{provider?.name || 'Service Professional'}</h2>
              {kycStatus?.badgeLabel && (
                <span className="ppr-verify-pill">
                  <ShieldCheck size={13} aria-hidden="true" />
                  <span>{kycStatus.badgeLabel}</span>
                </span>
              )}
            </div>

            <p className="ppr-spec">{specialisation}</p>

            <div className="ppr-sub-row">
              <span className="ppr-loc">
                <MapPin size={14} aria-hidden="true" />
                <span>{locationLabel}</span>
              </span>
              <span className={'ppr-status-pill' + (isOnline ? ' is-online' : ' is-offline')}>
                <i aria-hidden="true" />
                <span>{isOnline ? 'Online · Accepting jobs' : 'Offline · Paused'}</span>
              </span>
            </div>
          </div>
        </div>

        <nav className="ppr-metrics" aria-label="Profile quick metrics">
          {stats.map(({ key, label, value, sub, to, Icon, gold }) => (
            <button
              key={key}
              type="button"
              className="ppr-metric"
              onClick={() => onNavigate?.(to)}
            >
              <span className="ppr-metric-lbl">
                <Icon
                  size={13}
                  fill={gold ? '#F5A623' : 'none'}
                  stroke={gold ? '#F5A623' : 'currentColor'}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </span>
              <strong className="tabular-nums">{value}</strong>
              <small className="tabular-nums">{sub}</small>
            </button>
          ))}
        </nav>
      </div>
    </section>
  )
}
