import React, { useState, useRef, useId } from 'react'
import { Link } from 'react-router-dom'
import { roles } from './roles.js'
import './RolePicker.css'

const art = {
  customer: new URL('./art/customer.svg', import.meta.url).href,
  client: new URL('./art/client.svg', import.meta.url).href,
  oem: new URL('./art/oem.svg', import.meta.url).href,
  provider: new URL('./art/provider.svg', import.meta.url).href
}
function Choice({r, loginPath}) {
  const modal = useRef(null)
  const titleId = useId()
  const [done, setDone] = useState(false)
  const link = loginPath(r.id)
  return <article className="orp-tile" style={{'--ink':r.color,'--tint':r.bg}}>
    <div>
      <div className="orp-type">{r.role}</div>
      <h2 className="orp-title">{r.title}</h2>
      <p className="orp-copy">{r.desc}</p>
      <Link className="orp-go" aria-label={'Continue as '+r.role} to={link}>Continue <span aria-hidden="true">→</span></Link>
      <button type="button" className="orp-link" aria-haspopup="dialog" aria-label={'Preview '+r.role} onClick={()=>{setDone(false);modal.current.showModal()}}>Try a demo</button>
    </div>
    <img className="orp-art" src={art[r.id]} alt="" />
    <dialog ref={modal} aria-labelledby={titleId}>
      <div className="orp-modalhead"><div className="orp-type">{r.role} · Demo</div><button type="button" className="orp-close" aria-label="Close preview" onClick={()=>modal.current.close()}>×</button></div>
      <div className="orp-example">
        <img src={art[r.id]} alt=""/>
        <h2 id={titleId} className="orp-title">{r.sample}</h2><p>{r.info}</p>
        <div aria-live="polite">{done && <div className="orp-result"><strong>{r.result}</strong><p>{r.detail}</p></div>}</div>
        <button type="button" className="orp-try" onClick={()=>setDone(!done)}>{done?'Reset example':r.action}</button>
      </div>
      <Link className="orp-link" to={link}>Continue as {r.role} →</Link>
    </dialog>
  </article>
}
export default function RolePicker({loginPath = id => '/login/'+id}) {
  return <div className="orp">
    <div className="orp-heading"><h1>What brings you to <span>OniT?</span></h1><p>Choose what you want to do, or try a demo before signing in.</p></div>
    <div className="orp-grid">{roles.map(r=><Choice key={r.id} r={r} loginPath={loginPath}/>)}</div>
    <p className="orp-note">Demo access uses sample data. No real passwords or SMS needed.</p>
  </div>
}
