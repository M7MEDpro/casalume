import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { agency } from '../data/agency.ts'
import { lisbonNow } from '../data/rules.ts'
import { act, useStore } from '../data/store.ts'
import { quick, settle } from '../lib/motion.ts'
import { Ticket } from '../parts/Ticket.tsx'
import { Tiles } from '../parts/Tiles.tsx'

export function Viewings() {
  const mine = useStore((s) => s.mine), homes = useStore((s) => s.homes) ?? []
  const [asking, setAsking] = useState<string | null>(null), [busy, setBusy] = useState(false), [said, setSaid] = useState('')
  const now = lisbonNow(), past = (v: { day: string; at: string }) => `${v.day} ${v.at}` < `${now.day} ${now.at}`
  const list = [...mine].sort((a, b) => Number(a.status === 'cancelled' || past(a)) - Number(b.status === 'cancelled' || past(b)))
  const cancel = async (id: string) => {
    if (busy) return
    setBusy(true); setSaid('')
    try { await agency.cancel(id); await act.load(); setAsking(null); requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true })) } catch { setSaid('We couldn’t reach the agency, so it’s still booked. Try again.') } finally { setBusy(false) }
  }
  return (
    <main id="main" className="wide page">
      <h1>My viewings</h1>
      {said && <p className="error" role="alert">{said}</p>}
      {list.length ? <ul className="tickets"><AnimatePresence>{list.map((v) => { const h = homes.find((h) => h.id === v.homeId); return h && (
        <motion.li key={v.id} id={v.id} tabIndex={-1} aria-label={`${h.street}, ${v.status === 'cancelled' ? 'cancelled' : v.at}`} layout transition={settle}><Ticket v={v} h={h}>{!past(v) && (asking === v.id
          ? <motion.span className="sure" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={quick}><button className="btn red small" autoFocus disabled={busy} onClick={() => cancel(v.id)}>{busy ? 'Cancelling' : 'Yes, cancel it'}</button><button className="link" onClick={() => setAsking(null)}>Keep it</button></motion.span>
          : <button className="link" onClick={() => setAsking(v.id)}>Cancel</button>)}</Ticket></motion.li>) })}</AnimatePresence></ul>
        : <div className="empty"><Tiles across={4} down={4} /><div><h2>No viewings yet</h2><p className="soft">Open a home, pick a free hour, and your ticket shows up here.</p><a className="btn" href="#/homes?for=rent">Look at homes</a></div></div>}
    </main>
  )
}
