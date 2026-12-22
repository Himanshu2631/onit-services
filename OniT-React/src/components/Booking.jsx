import { useMemo, useState } from 'react'
import { MapPin, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react'
import { Dialog, Option, Art, Row } from './UI'
import { useApp } from '../store'
import { classify, infer } from '../lib/classifier'
import {
  jobDate,
  services,
  tasks,
  prices,
  areas,
  pins,
  slots,
  days,
  availableSlots,
  visitDate,
  priorVisit,
  expiredPriorVisit,
  stepForCategory,
  daysLeft,
  labelOf,
  reference,
  breakdown,
} from '../lib/catalog'

export default function Booking() {
  const { modal, area, records, makeCase, go } = useApp()
  const { q = '', previous } = modal
  const detection = useMemo(() => classify(q), [q])
  const [i, setService] = useState(previous?.i ?? modal.i ?? detection.category)
  const [task, setTask] = useState(previous?.task ?? (i < 0 ? 0 : infer(i, q)))
  const [step, setStep] = useState(
    i < 0 ? 'browse' : previous || detection.repeat ? 'repeat' : 'task',
  )
  const [date, setDate] = useState(availableSlots(0).length ? 0 : 1)
  const [time, setTime] = useState(availableSlots(date)[0])
  const [submitted, setSubmitted] = useState(null)
  const location = previous?.area ?? modal.location ?? area
  const prior = previous?.i === i ? previous : priorVisit(records, i, location)
  const expiredPrior = !prior && i >= 0 ? expiredPriorVisit(records, i, location) : undefined
  const remaining = prior ? daysLeft(prior) : null
  const linked =
    prior && records.find((r) => !r.done && r.type === 1 && (r.priorId ?? 204) === prior.id)
  function selectCategory(k) {
    setService(k)
    setTask(infer(k, q))
    setStep(
      stepForCategory({
        category: k,
        detectedCategory: detection.category,
        repeat: detection.repeat,
        hasPrior: Boolean(priorVisit(records, k, location)),
      }),
    )
  }
  function submit(type) {
    const link = type === 1 ? { priorId: prior.id, originalTech: prior.tech } : {}
    const newCase = makeCase({
      type,
      i,
      q,
      area: location,
      day: date,
      time,
      dayLabel: visitDate(date),
      task: type === 1 ? prior.task : task,
      ...link,
    })
    setSubmitted(newCase)
    setStep('sent')
  }
  const message = q && <p className="quote">{q}</p>
  if (step === 'browse')
    return (
      <Dialog title={q ? 'Which service fits best?' : 'Choose a service'}>
        {message}
        {services.map((s, k) => (
          <Option
            key={s}
            title={s}
            note={tasks[k].join(' · ')}
            icon={<Art i={k} />}
            onClick={() => selectCategory(k)}
          />
        ))}
      </Dialog>
    )
  if (step === 'sent')
    return (
      <Dialog title={submitted.type ? 'Review requested' : 'Visit requested'}>
        <div className="info">
          <CheckCircle2 /> <b>Case #{submitted.id}</b> · {services[i]}
        </div>
        <p>
          {submitted.type === 1
            ? 'Linked to repair #' +
              reference(prior) +
              '. Support will check the original job before confirming coverage. No fee collected.'
            : submitted.type
              ? 'Support will look for the original job. No fee collected.'
              : 'Your preferred time is pending technician assignment. No payment was taken.'}
        </p>
        <button className="btn" onClick={() => go('desk')}>
          Open support desk
        </button>
        <button className="outline-btn" onClick={() => go('bookings')}>
          View my bookings
        </button>
      </Dialog>
    )
  if (step === 'repeat')
    return (
      <Dialog title={prior ? 'Is this the same issue?' : 'Possible repeat issue'}>
        {message}
        {prior ? (
          <>
            <div className="box">
              <Row title={labelOf(prior)} value="Completed" />
              <p>
                #{reference(prior)} · {areas[location]} · {jobDate(prior)}
              </p>
              <small>Technician · {prior.tech}</small>
            </div>
            <div className={remaining === 0 ? 'info info-warning' : 'info'}>
              <ShieldCheck />{' '}
              <b>{remaining === 0 ? 'Warranty review window ended' : 'Possible warranty follow-up'}</b>
              <br />
              {remaining > 0
                ? remaining + ' days left in the sample review window. '
                : remaining === 0
                  ? 'Outside the 30-day sample review window. '
                  : ''}
              Support must confirm coverage. No payment now.
            </div>
            {linked ? (
              <button className="btn" onClick={() => go('bookings')}>
                View existing case #{linked.id}
              </button>
            ) : (
              <button className="btn" onClick={() => submit(1)}>
                Request warranty review
              </button>
            )}
          </>
        ) : (
          <>
            <p>
              {expiredPrior
                ? 'Your earlier ' +
                  services[i].toLowerCase() +
                  ' visit (#' +
                  reference(expiredPrior) +
                  ') is outside the 30-day sample review window. Support can still review it manually before you book.'
                : 'No matching past repair for ' +
                  services[i] +
                  ' in ' +
                  areas[location] +
                  '. Support can check the original reference before you book.'}
            </p>
            <button className="btn" onClick={() => submit(2)}>
              Request manual review
            </button>
          </>
        )}
        <button className="outline-btn" onClick={() => setStep('task')}>
          Different issue · new visit
        </button>
        {!previous && (
          <button className="action" onClick={() => setStep('browse')}>
            Change service
          </button>
        )}
      </Dialog>
    )
  if (step === 'task')
    return (
      <Dialog title={services[i]}>
        {q && (
          <div className="info">
            <Sparkles /> <b>Suggested service</b>
            {message}
          </div>
        )}
        <div className="flex justify-between gap-2">
          <b>Choose the work</b>
          <button className="action" onClick={() => setStep('browse')}>
            Change service
          </button>
        </div>
        {tasks[i].map((name, k) => (
          <Option
            key={name}
            title={name}
            note={
              '₹' +
              prices[i][k] +
              (i === 3 || (i === 0 && k > 0) ? ' · service fee' : ' · visit and assessment')
            }
            selected={task === k}
            onClick={() => setTask(k)}
          />
        ))}
        <small>Parts and extra work require a separate quote and approval.</small>
        <button className="btn" onClick={() => setStep('time')}>
          Choose time
        </button>
        {prior && prior.i === i && (
          <button className="action" onClick={() => setStep('repeat')}>
            Check previous visit
          </button>
        )}
      </Dialog>
    )
  if (step === 'time')
    return (
      <Dialog title="Choose a visit time">
        <div className="flex justify-between">
          <b>{tasks[i][task]}</b>
          <button className="action" onClick={() => setStep('task')}>
            Edit
          </button>
        </div>
        <p>
          <MapPin /> {areas[location]} · {pins[location]}
        </p>
        <div className="choices">
          {days.map(
            (label, k) =>
              availableSlots(k).length > 0 && (
                <button
                  key={k}
                  aria-pressed={date === k}
                  onClick={() => {
                    setDate(k)
                    setTime(availableSlots(k)[0])
                  }}
                >
                  {label}
                </button>
              ),
          )}
        </div>
        <div className="choices">
          {availableSlots(date).map((k) => (
            <button key={k} aria-pressed={time === k} onClick={() => setTime(k)}>
              {slots[k]}
            </button>
          ))}
        </div>
        <small>Sample availability. A technician must confirm the requested time.</small>
        <button className="btn" onClick={() => setStep('review')}>
          Review booking
        </button>
      </Dialog>
    )
  const { total, advance, due } = breakdown(i, task)
  return (
    <Dialog title="Review your visit">
      <div className="box">
        <b>{tasks[i][task]}</b>
        <span>
          {days[date]} · {slots[time]}
        </span>
        <span>
          Sample home · {areas[location]} {pins[location]}
        </span>
        <button className="action" onClick={() => setStep('time')}>
          Edit time
        </button>
      </div>
      <div className="box">
        <Row title="Total service fee" value={'₹' + total} />
        <Row title="Booking advance" value={'₹' + advance} />
        <hr />
        <Row title="Remaining at visit" value={'₹' + due} />
        <small>The advance counts towards the total. Extra work requires approval.</small>
      </div>
      <details>
        <summary>Sample cancellation and refund terms</summary>
        <p>Cancelling before assignment returns the full simulated advance.</p>
      </details>
      <div className="info">Demo only · No real booking or payment.</div>
      <button className="btn" onClick={() => submit(0)}>
        Confirm demo booking
      </button>
      <button className="action" onClick={() => setStep('task')}>
        Edit service
      </button>
    </Dialog>
  )
}
