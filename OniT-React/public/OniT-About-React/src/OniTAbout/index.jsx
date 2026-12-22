import React, { useId, useRef, useState } from 'react'
import { House, Building2, Factory, Wrench, ArrowLeft, ArrowRight, Plus, Minus, Check } from 'lucide-react'
import { services, roles, images, cycle, progress, stages, filters, cases } from './content.mjs'
import Story from './Story'
import './about.css'

const icons = [House, Building2, Factory, Wrench]
const photo = i => import.meta.env.BASE_URL + 'onit-about/' + images[i] + '.webp'

function Choices({ items, value, onChange }) {
  return <div className="ota-choices">{items.map((label,i) =>
    <button key={label} type="button" aria-pressed={value === i} onClick={() => onChange(i)}>{label}</button>
  )}</div>
}

function Examples({ role }) {
  const [step, setStep] = useState(3)
  const [filter, setFilter] = useState(0)
  const [ticket, setTicket] = useState(0)
  const [online, setOnline] = useState(true)
  const [accepted, setAccepted] = useState(false)
  return <div className="ota-panel">
    <div className="ota-flex ota-top"><b>{roles[role][6]}</b><span className="ota-sample">Sample data</span></div>
    {role === 0 && <>
      <div className="ota-flex"><b>Electrician · #CU-206</b><span className="ota-sample">{stages[step]}</span></div>
      <small>Switch or socket repair · Indirapuram</small>
      <div className="ota-meter" aria-hidden="true">{stages.map((s,i) => <i key={s} className={i<=step?'ota-done':''}/>)}</div>
      <div className="ota-hint" role="status">{progress[step]}</div>
      <div className="ota-flex ota-actions"><small>Step {step+1} of {stages.length}</small>
        <button type="button" className="ota-solid" onClick={() => setStep(cycle(step+1,stages.length))}>{step===4?'Replay visit':'Show next update'} →</button>
      </div>
    </>}
    {role === 1 && <>
      <small>Service requests across 3 sites</small>
      <Choices items={filters} value={filter} onChange={setFilter}/>
      <div aria-live="polite">
        <h4>{['48 total requests','7 active tickets','38 completed visits'][filter]}</h4>
        <div className="ota-hint">{['7 active · 38 completed · 3 cancelled','3 requests awaiting assignment. Urgent ticket #CL-305 needs attention.','Example · #CL-302 · Wiring inspection completed at Sector 62 HQ.'][filter]}</div>
      </div>
      <small>₹598 outstanding · ₹349 overdue</small>
    </>}
    {role === 2 && <>
      <small>Choose a service ticket to inspect coverage</small>
      <Choices items={cases.map(c => c[0])} value={ticket} onChange={setTicket}/>
      <div aria-live="polite"><h4>{cases[ticket][1]}</h4><div className="ota-hint">{cases[ticket][2]}</div></div>
      <small>Final coverage depends on inspection.</small>
    </>}
    {role === 3 && <>
      <div className="ota-flex"><b>Availability</b>
        <button type="button" className="ota-solid" role="switch" aria-label="Available for jobs" aria-checked={online} onClick={() => setOnline(!online)}>{online?'● Online':'○ Offline'}</button>
      </div>
      <div className="ota-hint" role="status">{accepted?'Pickup accepted · Your assignment stays visible even when you go offline.':online?'New request · Appliance pickup · Indirapuram · Two-person handling':'New job offers are paused while you’re offline.'}</div>
      <div className="ota-flex ota-actions"><small>Demo assignment</small>
        {(online || accepted) && <button type="button" className="ota-link" onClick={() => setAccepted(!accepted)}>{accepted?'Reset example':'Accept pickup →'}</button>}
      </div>
    </>}
  </div>
}

export default function OniTAbout({ showStory = true }) {
  const id = useId()
  const [service, setService] = useState(0)
  const [role, setRole] = useState(0)
  const target = useRef(null)
  const tabs = useRef([])
  const r = roles[role]
  function select(i, scroll=false) {
    setRole(i)
    tabs.current[i]?.focus({ preventScroll: scroll })
    if (scroll) target.current?.scrollIntoView({ block:'start' })
  }
  function onKey(e) {
    const i = { ArrowLeft:role-1, ArrowRight:role+1, Home:0, End:roles.length-1 }[e.key]
    if (typeof i === 'number') { e.preventDefault(); select(cycle(i,roles.length)) }
  }
  return <div className="oni-experience">
    {showStory && <Story/>}
    <section><div className="ota-wrap ota-split">
      <div>
        <div className="ota-caps">WHAT WE DO</div>
        <h2>From quick fixes to <span className="ota-t">ongoing care.</span></h2>
        {services.map(([label,body,caption,cta,who],i) => {
          const open = service === i
          return <div className={open?'ota-entry ota-open':'ota-entry'} key={caption}>
            <button className="ota-control" type="button" aria-expanded={open} aria-disabled={open}
              aria-controls={id+'detail'+i} onClick={() => setService(i)}>
              <small>0{i+1}</small>{label}{open?<Minus/>:<Plus/>}
            </button>
            <div className="ota-detail" id={id+'detail'+i} inert={!open} aria-hidden={!open}>
              <div>
                {open && <img src={photo(i)} alt="" width="768" height="512"/>}
                <p>{body}</p>
                <button className="ota-action" type="button" onClick={() => select(who,true)}>{cta}<ArrowRight/></button>
              </div>
            </div>
          </div>
        })}
      </div>
      <div className="ota-photo">
        {images.map((s,i) => <img src={photo(i)} className={service===i?'ota-on':''} alt="" key={s} loading="lazy"/>)}
        <div className="ota-overlay ota-flex">
          <div aria-live="polite"><small>0{service+1} / 04</small><strong>{services[service][2]}</strong></div>
          <div className="ota-flex">
            <button aria-label="Previous service" type="button" onClick={() => setService(cycle(service-1,services.length))}><ArrowLeft/></button>
            <button aria-label="Next service" type="button" onClick={() => setService(cycle(service+1,services.length))}><ArrowRight/></button>
          </div>
        </div>
      </div>
    </div></section>
    <section ref={target} className="ota-people"><div className="ota-wrap">
      <div className="ota-caps">WHO WE SERVE</div>
      <h2>One platform. <span className="ota-t">Four perspectives.</span></h2>
      <div className="ota-tabs" role="tablist" aria-label="Choose a role" onKeyDown={onKey}>
        {roles.map(([key,label],i) => {
          const Icon = icons[i]
          return <button key={key} ref={el => {tabs.current[i]=el}} type="button" role="tab"
            aria-selected={role===i} id={id+'tab'+i} aria-controls={id+'demo'} tabIndex={role===i?0:-1}
            onClick={() => setRole(i)}><Icon/>{label}</button>
        })}
      </div>
      <div className="ota-demo" id={id+'demo'} role="tabpanel" aria-labelledby={id+'tab'+role}>
        <div className="ota-anim" key={role}><h3>{r[2]}</h3><p>{r[3]}</p>
          {r.slice(4,6).map(s => <div key={s} className="ota-item"><Check/>{s}</div>)}
        </div>
        <Examples role={role}/>
      </div>
    </div></section>
  </div>
}
