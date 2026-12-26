import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { agency } from '../data/agency.ts'
import { AGENTS } from '../data/homes.ts'
import { addDays, daysOpen, freeHours, goodEmail, goodPhone, hoursOf, lisbonNow, nextFree } from '../data/rules.ts'
import { act, useStore } from '../data/store.ts'
import { Refused, type Home, type Refusal, type Viewing } from '../data/types.ts'
import { longDay, mon, num, statusOf, wk } from '../lib/format.ts'
import { quick, settle } from '../lib/motion.ts'
import { Dialog, Field, Fit } from './bits.tsx'
import { Ticket } from './Ticket.tsx'

const say = (r: Refusal, h: Home) => r.why === 'slot' ? 'Someone just took that hour. Pick another one.' : r.why === 'closed' ? `This home is now ${r.status === 'reserved' ? 'reserved' : h.deal === 'rent' ? 'let' : 'sold'}, so there are no more viewings.`
  : r.why === 'already' ? `You already have a viewing here, on ${longDay(r.day)} at ${r.at}.` : r.why === 'clash' ? 'You have another viewing at that hour. Pick another one.' : 'Check your name, email and phone, and try again.'

/** Pick a day, pick an hour, say who you are. */
export function Book({ h }: { h: Home }) {
  const busy = useStore((s) => s.busy), mine = useStore((s) => s.mine)
  const days = useMemo(() => daysOpen(), [])
  const [day, setDay] = useState(() => nextFree(h, busy)?.day ?? days[0]!), [at, setAt] = useState<string | null>(null)
  const [open, setOpen] = useState(false), [done, setDone] = useState<Viewing | null>(null)
  const [who, setWho] = useState({ name: '', email: '', phone: '' }), [tried, setTried] = useState(false), [sending, setSending] = useState(false), [said, setSaid] = useState('')
  const id = useRef(crypto.randomUUID()), strip = useRef<HTMLDivElement>(null)
  const free = freeHours(h, day, busy), today = lisbonNow().day
  const now = lisbonNow(), mineHere = mine.find((v) => v.homeId === h.id && v.status === 'booked' && `${v.day} ${v.at}` > `${now.day} ${now.at}`)
  useEffect(() => { const el = strip.current?.querySelector<HTMLElement>('[data-on]'); if (el && strip.current) strip.current.scrollLeft = el.offsetLeft - 60 }, [])
  if (h.status !== 'open' && !done) return <div className="book shut-now"><h2>{statusOf(h)}</h2><p className="soft">{h.status === 'reserved' ? 'Someone has made an offer. Save it, and you’ll see here if it comes back.' : 'This one has gone, so there are no more viewings.'}</p><a className="btn full" href={`#/homes?for=${h.deal}&area=${h.area}`}>See others nearby</a></div>
  const errors = { name: who.name.trim() ? '' : 'Tell us your name', email: goodEmail(who.email) ? '' : 'Check the email, it needs an @ and a dot', phone: goodPhone(who.phone) ? '' : 'Add a number the agent can ring' }
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (sending || !at) return
    setTried(true); setSaid('')
    const bad = (Object.keys(errors) as (keyof typeof errors)[]).find((k) => errors[k])
    if (bad) { e.currentTarget.querySelector<HTMLInputElement>(`[name=${bad}]`)?.focus(); return }
    setSending(true)
    try { const v = await agency.book({ id: id.current, homeId: h.id, day, at, ...who }); setDone(v); act.booked(v); id.current = crypto.randomUUID() } catch (x) {
      if (x instanceof Refused) { await act.load(); if (x.refusal.why === 'slot' || x.refusal.why === 'clash') { setAt(null); setOpen(false) } setSaid(say(x.refusal, h)) } else setSaid('We couldn’t reach the agency. Nothing is booked yet. Try again.')
    } finally { setSending(false) }
  }
  return (
    <div className="book">
      <h2>See it for yourself</h2>
      {mineHere && !open ? <><p className="soft">You’re coming on {longDay(mineHere.day)} at {mineHere.at}.</p><a className="btn full" href="#/viewings">See my viewing</a></> : <>
        <div className="days" ref={strip} role="group" aria-label="Day">
          {days.map((d) => { const n = freeHours(h, d, busy).length, on = d === day; return (
            <button key={d} aria-pressed={on} data-on={on || undefined} disabled={!n} onClick={() => { setDay(d); setAt(null) }} aria-label={`${longDay(d)}, ${n ? `${n} hours free` : 'full'}`}>{on && <motion.i layoutId="day" transition={settle} />}<span>{d === today ? 'Today' : d === addDays(today, 1) ? 'Tmrw' : wk(d)}</span><b>{num(d)}</b><span>{n ? mon(d) : 'Full'}</span></button>) })}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={day} className="hours" role="group" aria-label={`Hours on ${longDay(day)}`} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.09 } }} transition={quick}>
            {hoursOf(day).map((t) => <button key={t} aria-pressed={t === at} disabled={!free.includes(t)} aria-label={free.includes(t) ? t : `${t}, taken`} onClick={() => setAt(t)}>{t}</button>)}
          </motion.div>
        </AnimatePresence>
        {said && !open && <p className="error" role="alert">{said}</p>}
        <button className="btn sun full tall" disabled={!at} onClick={() => { setSaid(''); setOpen(true) }}>{at ? `Book ${wk(day)} ${num(day)} at ${at}` : 'Pick an hour'}</button>
      </>}
      <p className="who"><i aria-hidden>{AGENTS[h.agent].name.split(' ').map((x) => x[0])}</i><span><b>{AGENTS[h.agent].name}</b> will show you round.<br />Speaks {AGENTS[h.agent].speaks}.</span></p>
      <Dialog open={open} title={done ? 'You’re booked' : 'Book a viewing'} onClose={() => { setOpen(false); setDone(null); if (done) setAt(null) }}>
        <Fit><AnimatePresence mode="popLayout" initial={false}>
          {done ? <motion.div key="done" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...settle, delay: 0.08 }}><h2 className="heading">You’re booked</h2><Ticket v={done} h={h}><a className="link" href="#/viewings">My viewings</a></Ticket></motion.div>
            : <motion.form key="ask" noValidate onSubmit={send} exit={{ opacity: 0, y: -14, transition: { duration: 0.14 } }}>
              <h2 className="heading">{h.street}</h2><p className="lead">{longDay(day)} {at && <>at <b>{at}</b></>}</p>
              <Field label="Your name" name="name" autoComplete="name" value={who.name} error={tried ? errors.name : ''} onChange={(e) => setWho({ ...who, name: e.target.value })} />
              <Field label="Email" name="email" type="email" autoComplete="email" value={who.email} error={tried ? errors.email : ''} onChange={(e) => setWho({ ...who, email: e.target.value })} />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" value={who.phone} error={tried ? errors.phone : ''} onChange={(e) => setWho({ ...who, phone: e.target.value })} />
              {said && <p className="error" role="alert">{said}</p>}
              <button className="btn sun full tall" disabled={sending}>{sending ? 'Booking' : 'Book the viewing'}</button><p className="soft small-print">Free, and you can cancel any time.</p>
            </motion.form>}
        </AnimatePresence></Fit>
      </Dialog>
    </div>
  )
}
