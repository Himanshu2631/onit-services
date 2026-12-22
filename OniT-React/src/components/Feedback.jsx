import { useState } from 'react'
import { Star } from 'lucide-react'
import { useApp } from '../store'
import { Dialog, Option, Art } from './UI'
import { labelOf, reference, validateFeedback } from '../lib/catalog'

export function Feedback({ job, staff = false }) {
  const { reviews, open } = useApp()
  const entry = reviews[job.id]
  const edit = () => open('rate', { job })
  if (!entry)
    return staff ? null : (
      <button className="outline-btn" onClick={edit}>
        Rate this visit
      </button>
    )
  return (
    <div className="box saved">
      <div className="flex flex-wrap justify-between gap-2">
        <b>
          {labelOf(job)} · #{reference(job)}
        </b>
        <b>
          {entry.stars} / 5 <Star className="text-amber-500" fill="currentColor" size={17} />
        </b>
      </div>
      <p className="whitespace-pre-wrap">{entry.comment}</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <small>Demo feedback · This browser only</small>
        {!staff && (
          <button className="action" onClick={edit}>
            Edit feedback
          </button>
        )}
      </div>
    </div>
  )
}

export function RateVisit() {
  const { reviews, rate, completed, modal, close } = useApp()
  const [job, select] = useState(modal.job)
  const initialPrefill =
    Number.isInteger(modal?.initialStars) && modal.initialStars >= 1 && modal.initialStars <= 5
      ? modal.initialStars
      : 0
  const [stars, score] = useState(reviews[job?.id]?.stars || initialPrefill)
  const [comment, write] = useState(reviews[job?.id]?.comment || '')
  const [error, warn] = useState('')
  const [saved, finish] = useState(false)
  if (!job)
    return (
      <Dialog title="Rate a completed visit">
        <small>
          Choose a sample booking. Your feedback stays separate from the published rating.
        </small>
        {completed.map((r) => (
          <Option
            key={r.id}
            title={labelOf(r)}
            note={'#' + reference(r) + (reviews[r.id] ? ' · Edit feedback' : ' · Completed')}
            icon={<Art i={r.i} />}
            onClick={() => {
              select(r)
              score(reviews[r.id]?.stars || initialPrefill)
              write(reviews[r.id]?.comment || '')
              warn('')
            }}
          />
        ))}
      </Dialog>
    )
  if (saved)
    return (
      <Dialog title="Feedback saved">
        <div className="info info-success">
          Your {stars}-star rating for #{reference(job)} is saved on this device. You can edit it
          from My bookings.
        </div>
        <button className="btn" onClick={close}>
          Done
        </button>
      </Dialog>
    )
  function submit(e) {
    e.preventDefault()
    const message = validateFeedback({ stars, comment })
    if (message) return warn(message)
    warn('')
    rate(job.id, { stars, comment: comment.trim() })
    finish(true)
  }
  const commentInvalid = Boolean(error && !comment.trim())
  return (
    <Dialog title="How was your visit?">
      <div className="flex items-center gap-3">
        <Art i={job.i} />
        <div>
          <strong>{labelOf(job)}</strong>
          <small>Completed · #{reference(job)}</small>
        </div>
      </div>
      <form className="stack" onSubmit={submit} noValidate>
        <div className="flex" role="group" aria-label="Choose a rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              className="p-2"
              key={n}
              type="button"
              aria-pressed={stars === n}
              aria-label={n + ' star' + (n > 1 ? 's' : '')}
              onClick={() => {
                score(n)
                warn('')
              }}
            >
              <Star
                size={31}
                className={n <= stars ? 'text-amber-500' : 'text-slate-300'}
                fill="currentColor"
              />
            </button>
          ))}
        </div>
        <b aria-live="polite">
          {['Select a star rating', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'][stars]}
        </b>
        <label className="grid gap-2 font-bold">
          <span className="flex items-baseline justify-between gap-2">
            Your feedback
            <small className="font-normal tabular-nums">{comment.length}/400</small>
          </span>
          <textarea
            rows="3"
            maxLength={400}
            placeholder="What went well? What could improve?"
            aria-invalid={commentInvalid}
            aria-describedby={error ? 'feedback-error' : undefined}
            value={comment}
            onChange={(e) => {
              write(e.target.value)
              if (error) warn('')
            }}
          />
        </label>
        <small>Use sample details. Nothing is sent to OniT or added to its published rating.</small>
        {error && (
          <p id="feedback-error" className="info info-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn">Save feedback</button>
      </form>
    </Dialog>
  )
}
