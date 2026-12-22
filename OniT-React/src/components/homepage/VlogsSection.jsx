import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Info,
  Play,
  Share2,
} from 'lucide-react'
import {
  VLOG_CATEGORIES,
  VLOG_ITEMS,
  getAvailableVlogCategories,
  isPlayableVlog,
  resolveActiveVlog,
} from '../../data/company'

function VlogPlayer({ item }) {
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  if (item.youtubeEmbedUrl) {
    return (
      <div className="vg-player-frame">
        <iframe
          key={item.id}
          src={item.youtubeEmbedUrl}
          title={item.title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    )
  }

  if (item.videoSrc) {
    return (
      <div className="vg-player-shell">
        <div className="vg-player-frame">
          <video
            key={item.id}
            className="vg-video"
            controls
            playsInline
            preload="none"
            poster={item.poster || item.thumbArt}
            src={item.videoSrc}
            aria-label={item.title}
            onWaiting={() => setLoading(true)}
            onSeeking={() => setLoading(true)}
            onCanPlay={() => setLoading(false)}
            onPlaying={() => setLoading(false)}
            onSeeked={() => setLoading(false)}
            onPause={() => setLoading(false)}
            onError={() => {
              setLoading(false)
              setFailed(true)
            }}
          />
          {loading && !failed && (
            <div className="vg-loading-pill" role="status" aria-live="polite">
              Loading video…
            </div>
          )}
        </div>

        {failed && (
          <div className="vg-error-banner" role="alert">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>Video unavailable right now. You can still follow the written steps below.</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="vg-empty-player" role="status">
      <p>No approved video source has been configured for this entry yet.</p>
    </div>
  )
}

export default function VlogsSection({ compact = false, items = VLOG_ITEMS }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [shareState, setShareState] = useState({ id: '', text: '' })

  const playableItems = items.filter(isPlayableVlog)
  const visibleCategories = getAvailableVlogCategories(playableItems, VLOG_CATEGORIES)
  const activeCategory = visibleCategories.includes(selectedCategory) ? selectedCategory : 'All'

  const filteredItems =
    activeCategory === 'All'
      ? playableItems
      : playableItems.filter((item) => item.category === activeCategory)

  const requestedId = searchParams.get('video') || searchParams.get('guide') || ''
  const activeItem = resolveActiveVlog(filteredItems, requestedId)
  const watchNextItems = activeItem
    ? playableItems.filter((item) => item.id !== activeItem.id)
    : []

  function selectVideo(id) {
    setShareState({ id: '', text: '' })
    setSearchParams({ video: id }, { replace: false })
  }

  function selectCategory(cat) {
    setSelectedCategory(cat)
    setShareState({ id: '', text: '' })
    const nextList =
      cat === 'All' ? playableItems : playableItems.filter((item) => item.category === cat)
    if (nextList.length && !nextList.some((i) => i.id === activeItem?.id)) {
      setSearchParams({ video: nextList[0].id }, { replace: true })
    }
  }

  async function handleShare(item) {
    const shareUrl =
      typeof window !== 'undefined'
        ? new URL(`/vlogs?video=${encodeURIComponent(item.id)}`, window.location.origin).href
        : ''
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: item.title, url: shareUrl })
        return
      }
      await navigator.clipboard.writeText(shareUrl)
      setShareState({ id: item.id, text: 'Link copied' })
      window.setTimeout(() => setShareState({ id: '', text: '' }), 2200)
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setShareState({ id: item.id, text: shareUrl })
      }
    }
  }

  // Homepage compact discovery strip ("OniT Vlogs")
  if (compact) {
    const latest = playableItems.slice(0, 3)

    return (
      <section className="hm-section vg-home-section" aria-labelledby="latest-vlogs-heading">
        <div className="hm-section-head vg-home-head">
          <div>
            <h2 id="latest-vlogs-heading">OniT Vlogs</h2>
            <p className="hm-section-sub">
              Quick guides to booking, tracking and managing your services.
            </p>
          </div>
          <Link to="/vlogs" className="action inline-flex items-center gap-1.5 shrink-0">
            View all videos
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="vg-home-grid">
          {latest.map((item) => (
            <Link
              key={item.id}
              to={`/vlogs?video=${encodeURIComponent(item.id)}`}
              className="vg-home-card"
            >
              <div className="vg-home-thumb">
                <img
                  src={item.poster || item.thumbArt}
                  alt=""
                  loading="lazy"
                  width="640"
                  height="360"
                />
                <span className="vg-play-badge" aria-hidden="true">
                  <Play size={16} fill="currentColor" />
                </span>
                {item.duration && (
                  <span className="vg-duration-pill tabular-nums">{item.duration}</span>
                )}
              </div>
              <div className="vg-home-meta">
                <span className="vg-home-cat">
                  {item.category}
                  {item.isDemo ? ' · Demo' : ''}
                </span>
                <h3 className="vg-home-title">{item.title}</h3>
              </div>
            </Link>
          ))}
        </div>
      </section>
    )
  }

  // Dedicated /vlogs page (65% player / 35% Watch Next sidebar)
  return (
    <section className="vg-page" aria-labelledby="vlogs-page-heading">
      <header className="vg-page-header">
        <div>
          <h1 id="vlogs-page-heading">OniT Vlogs</h1>
          <p className="vg-page-sub">
            Learn how to book, track and follow up on a home service visit.
          </p>
        </div>
        <div className="vg-demo-disclosure" role="note">
          <Info size={14} className="text-brand shrink-0" aria-hidden="true" />
          <span>Silent demo walkthroughs using sample data — not official OniT videos.</span>
        </div>
      </header>

      {/* Hide categories with no available videos while preserving config for future content */}
      {visibleCategories.length > 2 && (
        <div className="vg-filters" role="tablist" aria-label="Filter videos by category">
          {visibleCategories.map((cat) => {
            const active = activeCategory === cat
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                className={'vg-filter-pill' + (active ? ' is-active' : '')}
                onClick={() => selectCategory(cat)}
              >
                {cat}
              </button>
            )
          })}
        </div>
      )}

      {activeItem ? (
        <div className="vg-layout">
          {/* Primary 65% Column — Player + Metadata + Share + Expandable Steps */}
          <div className="vg-main-col">
            <VlogPlayer key={activeItem.id} item={activeItem} />

            <div className="vg-info-card">
              <div className="vg-info-head">
                <div className="min-w-0">
                  <div className="vg-meta-kicker">
                    <span className="vg-cat-label">{activeItem.category}</span>
                    {activeItem.isDemo && <span className="vg-demo-tag">Demo guide</span>}
                    {activeItem.durationLabel && (
                      <span className="vg-dur-text">
                        {activeItem.durationLabel}
                        {activeItem.silent ? ' · Silent' : ''}
                      </span>
                    )}
                  </div>
                  <h2 className="vg-active-title">{activeItem.title}</h2>
                  <p className="vg-active-desc">{activeItem.description}</p>
                </div>

                <button
                  type="button"
                  className="outline-btn vg-share-btn shrink-0"
                  onClick={() => handleShare(activeItem)}
                >
                  {shareState.id === activeItem.id && shareState.text === 'Link copied' ? (
                    <>
                      <Check size={15} aria-hidden="true" />
                      <span>Link copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 size={15} aria-hidden="true" />
                      <span>Share</span>
                    </>
                  )}
                </button>
              </div>

              {shareState.id === activeItem.id && shareState.text && shareState.text !== 'Link copied' && (
                <p className="vg-share-fallback" role="status">
                  {shareState.text}
                </p>
              )}

              {Array.isArray(activeItem.steps) && activeItem.steps.length > 0 && (
                <details key={'steps-' + activeItem.id} className="vg-steps" open>
                  <summary className="vg-steps-summary">
                    <span>Written instructions</span>
                    <ChevronDown size={16} className="vg-steps-chevron" aria-hidden="true" />
                  </summary>
                  <ol className="vg-steps-list">
                    {activeItem.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
          </div>

          {/* Secondary 35% Column — Watch Next Sidebar */}
          <aside className="vg-sidebar" aria-label="Watch next">
            <h2 className="vg-side-title">Watch next</h2>
            <div className="vg-next-list">
              {watchNextItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="vg-next-item"
                  onClick={() => selectVideo(item.id)}
                >
                  <span className="vg-next-thumb">
                    <img
                      src={item.poster || item.thumbArt}
                      alt=""
                      loading="lazy"
                      width="320"
                      height="180"
                    />
                    {item.duration && (
                      <span className="vg-duration-pill is-sm tabular-nums">{item.duration}</span>
                    )}
                  </span>
                  <span className="vg-next-meta">
                    <small>
                      {item.category}
                      {item.isDemo ? ' · Demo' : ''}
                    </small>
                    <strong>{item.title}</strong>
                  </span>
                </button>
              ))}
            </div>

            <p className="vg-side-note">
              Independent prototype walkthroughs using sample data. Approved company videos can be
              configured in <code>src/data/company.js</code>.
            </p>
          </aside>
        </div>
      ) : (
        <div className="vg-empty-state">
          <p>No videos are available in this category yet.</p>
        </div>
      )}
    </section>
  )
}
