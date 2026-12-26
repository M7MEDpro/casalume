import { Phone } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { agency } from '../data/agency.ts'
import { AGENTS, areaName } from '../data/homes.ts'
import { addDays, hoursOf, lisbonNow, weekday } from '../data/rules.ts'
import { act, useStore } from '../data/store.ts'
import type { AgentId, Home, Status, Viewing } from '../data/types.ts'
import { longDay, money, num, photo, statusOf, things, wk } from '../lib/format.ts'
import { quick, settle } from '../lib/motion.ts'
import { useRoute } from '../lib/route.ts'
import { Field, Roll, Switch } from '../parts/bits.tsx'

export function Agent() {
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => { void agency.signedIn().then(setOk) }, [])
  const tab = useRoute().path[1] === 'homes' ? 'homes' : 'diary'
  if (ok === null) return <main id="main" className="wide page" />
  if (!ok) return <SignIn onDone={() => setOk(true)} />
  return (
    <main id="main" className="wide page agent">
      <div className="head"><h1>{tab === 'homes' ? 'Homes' : 'Diary'}</h1><Switch name="Page" value={tab} options={[['diary', 'Diary'], ['homes', 'Homes']]} onChange={(t) => { location.hash = t === 'homes' ? '/agent/homes' : '/agent' }} /></div>
      {tab === 'homes' ? <Stock /> : <Diary />}
    </main>
  )
}

function Diary() {
  const homes = useStore((s) => s.homes) ?? [], today = lisbonNow().day
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i)).filter((d) => weekday(d) !== 0)
  const [day, setDay] = useState(days[0]!), [all, setAll] = useState<Viewing[] | null>(null), [failed, setFailed] = useState(false)
  const load = () => { setFailed(false); agency.diary(days[0]!, days.at(-1)!).then(setAll, () => setFailed(true)) }
  useEffect(load, [])
  const on = (all ?? []).filter((v) => v.status === 'booked'), here = on.filter((v) => v.day === day)
  if (failed) return <div className="none"><h2>The diary didn’t load</h2><button className="btn" onClick={load}>Try again</button></div>
  return (
    <>
      <div className="days wide-days" role="group" aria-label="Day">{days.map((d) => <button key={d} aria-pressed={d === day} onClick={() => setDay(d)} aria-label={longDay(d)}>{d === day && <motion.i layoutId="diary" transition={settle} />}<span>{wk(d)}</span><b>{num(d)}</b><span>{on.filter((v) => v.day === d).length || 'None'}</span></button>)}</div>
      <p className="lead">{longDay(day)}, <Roll value={things(here.length, 'viewing')} /></p>
      <div className="grid-day" style={{ '--n': 3 } as React.CSSProperties}>
        <div className="names"><span />{(Object.keys(AGENTS) as AgentId[]).map((a) => <b key={a}>{AGENTS[a].name}</b>)}</div>
        {hoursOf(day).map((at) => <div className="hour" key={at}><time>{at}</time>{(Object.keys(AGENTS) as AgentId[]).map((a) => { const v = here.find((x) => x.agent === a && x.at === at), h = homes.find((x) => x.id === v?.homeId); return <div key={a} data-name={AGENTS[a].name}><AnimatePresence mode="wait" initial={false}>{v && h && <motion.a key={v.id} href={'#/home/' + h.id} className="visit" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={quick}><img src={photo(h.photos[0]!, true)} alt="" /><span><b>{h.street}</b>{v.name}<small><Phone size={13} aria-hidden />{v.phone}</small></span></motion.a>}</AnimatePresence></div> })}</div>)}
      </div>
    </>
  )
}

function Stock() {
  const homes = useStore((s) => s.homes) ?? []
  const [said, setSaid] = useState(''), [busy, setBusy] = useState('')
  const move = async (h: Home, status: Status) => {
    if (busy || status === h.status) return
    setBusy(h.id); setSaid('')
    try { const { cancelled } = await agency.setStatus(h.id, status); await act.load(); setSaid(cancelled ? `${h.street} is ${h.deal === 'rent' ? 'let' : 'sold'}. ${things(cancelled, 'viewing')} called off.` : '') } catch { setSaid('That didn’t save. Check your connection and try again.') } finally { setBusy('') }
  }
  return (
    <>
      <AnimatePresence>{said && <motion.p className="note" role="status" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>{said}</motion.p>}</AnimatePresence>
      <ul className="stock">{homes.map((h) => <li key={h.id} className={h.status}><img src={photo(h.photos[0]!, true)} alt="" /><a href={'#/home/' + h.id}><b>{h.street}</b><span className="soft">{areaName(h.area)}, {money(h.price)}{h.deal === 'rent' && ' a month'}</span></a><Switch name={`${h.street} is`} value={h.status} options={[['open', 'Free'], ['reserved', 'Reserved'], ['taken', statusOf({ ...h, status: 'taken' })]]} onChange={(s) => move(h, s)} /></li>)}</ul>
    </>
  )
}

function SignIn({ onDone }: { onDone(): void }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [bad, setBad] = useState(false), [busy, setBusy] = useState(false)
  return (
    <main id="main" className="wide page signin"><h1>For our agents</h1>
      <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); setBad(false); const ok = await agency.signIn(email, password).catch(() => false); setBusy(false); if (ok) onDone(); else setBad(true) }}>
        <Field label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /><Field label="Password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {bad && <p className="error" role="alert">That email and password don’t match.</p>}<button className="btn full" disabled={busy}>Sign in</button>
      </form></main>
  )
}
