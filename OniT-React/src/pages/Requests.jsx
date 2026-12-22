import { useState } from 'react'
import { ClipboardList, CheckCircle2, Clock, UserCheck, XCircle } from 'lucide-react'
import { useApp } from '../store'
import { Dialog, Art, Option } from '../components/UI'
import { Feedback } from '../components/Feedback'
import { rank } from '../lib/dispatch'
import {
  jobDate,
  labelOf,
  reference,
  stage,
  stageTone,
  areas,
  pins,
  prices,
  slots,
  seed,
  samples,
} from '../lib/catalog'

export function Requests({ staff }) {
  const { records, open } = useApp()
  const [filter, setFilter] = useState(0)
  const groups = [records, records.filter((r) => !r.done), records.filter((r) => r.done)]
  const jobs = groups[filter]
  return (
    <section className="max-w-4xl mx-auto py-4">
      <h2 className="mb-2">{staff ? 'Support desk' : 'My bookings'}</h2>
      <p className="text-muted mb-6">
        {staff
          ? 'Review requests and assign local technicians. Changes appear in My bookings.'
          : 'Track your visits, leave feedback or get help with an earlier repair.'}
      </p>
      {staff && (
        <div className="choices mb-5">
          {['All', 'Open', 'Closed'].map((name, k) => (
            <button key={name} onClick={() => setFilter(k)} aria-pressed={k === filter}>
              {name} ({groups[k].length})
            </button>
          ))}
        </div>
      )}
      <div className="stack">
        {jobs.map((r) => (
          <Job key={r.id} job={r} staff={staff} />
        ))}
        {staff && !jobs.length && (
          <div className="box text-center justify-items-center py-10">
            <span className="symbol">
              <ClipboardList />
            </span>
            <h3>No requests here yet</h3>
            <p>Try a repeat AC complaint to see how it reaches support.</p>
            <button
              className="btn mt-2"
              onClick={() => open('booking', { location: 0, q: samples[0] })}
            >
              Try a repeat AC issue
            </button>
          </div>
        )}
        {!staff && (
          <>
            <h3 className="mt-4">Past service</h3>
            <Job job={seed} />
          </>
        )}
      </div>
    </section>
  )
}
function Job({ job: r, staff }) {
  const { open, update } = useApp()
  const tone = stageTone(r)
  const Status = r.cancel ? XCircle : r.done ? CheckCircle2 : r.tech ? UserCheck : Clock
  return (
    <article className="box request">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b>
          #{reference(r)} ·{' '}
          {r.seed ? 'Past visit' : ['New visit', 'Warranty review', 'Manual review'][r.type]}
        </b>
        <span className={'badge badge-' + tone}>
          <Status size={16} aria-hidden="true" />
          {stage(r)}
        </span>
      </div>
      <div className="flex gap-3 items-center">
        <Art i={r.i} />
        <div>
          <h3>{labelOf(r)}</h3>
          <small>
            {areas[r.area]} · {pins[r.area]}
            {r.type === 1 ? ' · Related booking #' + (r.priorId > 204 ? r.priorId : 'AC-204') : ''}
          </small>
        </div>
      </div>
      {r.q && <p className="quote">{r.q}</p>}
      <p>
        {r.seed
          ? '8 days ago · 30-day sample service warranty'
          : r.type
            ? r.tech
              ? 'Follow-up inspection approved · ₹0 advance'
              : r.cancel
                ? 'No charge'
                : 'No advance collected'
            : (r.finishedAt ? jobDate(r) : r.dayLabel + ' · ' + slots[r.time]) +
              ' · ₹' +
              prices[r.i][r.task] +
              ' total' +
              (r.cancel ? ' · advance reversed (demo)' : '')}
      </p>
      {r.tech && (
        <div className="info">
          <b>{r.tech}</b> · {r.done ? 'Visit completed' : 'Assigned technician'}
          {r.type ? ' · Further work subject to review' : ''}
        </div>
      )}
      {staff && !!r.type && !r.done && !r.tech && (
        <small>
          Check the earlier complaint before authorising a no-charge inspection. Repair coverage
          still needs verification.
        </small>
      )}
      {!r.done &&
        staff &&
        (r.tech ? (
          <button
            className="btn"
            onClick={() => update(r.id, { done: true, finishedAt: Date.now() })}
          >
            Mark completed
          </button>
        ) : (
          <button className="btn" onClick={() => open('assign', { job: r })}>
            {r.type ? 'Review and assign' : 'Assign technician'}
          </button>
        ))}
      {!r.done && !staff && !r.tech && (
        <button className="outline-btn" onClick={() => open('cancel', { job: r })}>
          {r.type ? 'Withdraw request' : 'Cancel visit'}
        </button>
      )}
      {r.done && !r.cancel && <Feedback job={r} staff={staff} />}
      {!staff && r.done && !r.cancel && (
        <button
          className="action"
          onClick={() => open('booking', { previous: r, q: 'Same issue after my last visit' })}
        >
          Get help with this {r.seed ? 'AC repair' : 'visit'}
        </button>
      )}
    </article>
  )
}

export function Assign() {
  const { modal, records, go, close, update } = useApp()
  const r = modal.job
  const pool = rank(r, records)
  const [selected, pick] = useState(0)
  const [approved, approve] = useState(false)
  const [assigned, setAssigned] = useState('')
  if (assigned)
    return (
      <Dialog title="Technician assigned">
        <div className="info">
          <CheckCircle2 /> {assigned} · Case #{r.id}
        </div>
        <p>The customer’s booking now shows the assignment.</p>
        <button className="btn" onClick={() => go('bookings')}>
          View my bookings
        </button>
        <button className="outline-btn" onClick={close}>
          Back to support desk
        </button>
      </Dialog>
    )
  if (!pool.length)
    return (
      <Dialog title="All technicians busy">
        This request stays open. Complete an assigned visit to free capacity and try again.
      </Dialog>
    )
  function assign() {
    if (r.type && !approved) return
    const tech = pool[selected].name
    update(r.id, { tech })
    setAssigned(tech)
  }
  return (
    <Dialog title={'Assign case #' + r.id}>
      <p>
        <b>{labelOf(r)}</b> · {areas[r.area]}
      </p>
      {r.type === 1 && (
        <div className="info">
          Review the match with booking #{r.priorId > 204 ? r.priorId : 'AC-204'} before approving a
          follow-up.
        </div>
      )}
      {pool.map((t, k) => (
        <Option
          key={t.name}
          title={t.name + (k === 0 ? ' · Recommended' : '')}
          note={
            t.km +
            ' km · ' +
            t.jobs +
            ' open job' +
            (t.jobs === 1 ? '' : 's') +
            (t.same ? ' · Original technician' : '')
          }
          selected={k === selected}
          onClick={() => pick(k)}
        />
      ))}
      <details>
        <summary>Why this order?</summary>
        <p>
          Only trained technicians with fewer than four open jobs qualify. The lowest score comes
          first. Score = kilometres + 1.2 × open jobs − 2 for the original technician. All values
          are illustrative.
        </p>
      </details>
      {!!r.type && (
        <label className="flex gap-3 items-start">
          <input
            type="checkbox"
            className="mt-1 size-5 accent-brand shrink-0"
            checked={approved}
            onChange={(e) => approve(e.target.checked)}
          />
          I reviewed the case and approve an inspection with no advance.
        </label>
      )}
      <button className="btn" disabled={!!r.type && !approved} onClick={assign}>
        Assign {pool[selected].name}
      </button>
    </Dialog>
  )
}
