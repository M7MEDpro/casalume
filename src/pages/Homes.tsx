import { Check, List as Rows, Map as MapIcon, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { AREAS, areaName, FEATURES } from '../data/homes.ts'
import { passes, ringFromText, ringToText, sorted, type Filters, type Sort } from '../data/rules.ts'
import { useStore } from '../data/store.ts'
import type { AreaId, Home } from '../data/types.ts'
import { bedsOf, money, photo, things } from '../lib/format.ts'
import { calm, leaveFrom, settle } from '../lib/motion.ts'
import { go, useRoute } from '../lib/route.ts'
import { Pick, Roll, Switch } from '../parts/bits.tsx'
import { Card } from '../parts/Card.tsx'
import { Map } from '../parts/LazyMap.tsx'
import { PRICES } from './Front.tsx'

/** The search lives in the address, area and all, so it can be sent to whoever you're moving in with. */
const read = (q: URLSearchParams): Filters => ({ deal: q.get('for') === 'sale' ? 'sale' : 'rent', area: AREAS.find((a) => a.id === q.get('area'))?.id, max: Number(q.get('max')) || undefined, beds: Number(q.get('beds')) || 0, has: q.getAll('has').filter((x) => FEATURES.includes(x)), ring: ringFromText(q.get('ring')) })
const write = (f: Filters, sort: Sort) => {
  const p = new URLSearchParams({ for: f.deal })
  if (f.area) p.set('area', f.area); if (f.max) p.set('max', String(f.max)); if (f.beds) p.set('beds', String(f.beds))
  f.has.forEach((x) => p.append('has', x)); if (f.ring.length) p.set('ring', ringToText(f.ring)); if (sort !== 'new') p.set('sort', sort)
  return 'homes?' + p
}

export function Homes() {
  const { query } = useRoute()
  const homes = useStore((s) => s.homes) ?? []
  const f = read(query), sort = (['low', 'high', 'big'].includes(query.get('sort') ?? '') ? query.get('sort') : 'new') as Sort
  const set = (n: Partial<Filters>, s = sort) => go(write({ ...f, ...n }, s), true)
  const list = sorted(homes.filter((h) => passes(h, f)), sort)
  const [lit, setLit] = useState<string | null>(null), [picked, setPicked] = useState<string | null>(null), [map, setMap] = useState(false)
  const small = useSmall(), side = useRef<HTMLDivElement>(null)
  const pick = (id: string) => {
    if (small) { setPicked(id); return }
    setLit(id)
    side.current?.querySelector(`[data-home="${id}"]`)?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' })
  }
  const where = f.ring.length ? 'your area' : f.area ? areaName(f.area) : 'Lisbon'
  const none = { area: undefined, max: undefined, beds: 0, has: [], ring: [] }
  const narrowed = !!(f.area || f.max || f.beds || f.has.length || f.ring.length)
  const chosen = homes.find((h) => h.id === picked && list.includes(h))
  const chart = <Map homes={homes} shown={list.map((h) => h.id)} lit={lit ?? picked} onLit={setLit} onPick={pick} ring={f.ring} onRing={(ring) => { set({ ring }); setPicked(null) }} view={`${f.deal} ${f.area} ${f.ring.length > 0}`} />
  return (
    <main id="main" className={'search' + (small && map ? ' on-map' : '')}>
      <div className="filters">
        <Switch name="Rent or buy" value={f.deal} options={[['rent', 'Rent'], ['sale', 'Buy']]} onChange={(deal) => { set({ deal, max: undefined }); setPicked(null) }} />
        <Pick label="Where" value={f.area ?? ''} onChange={(e) => set({ area: (e.target.value || undefined) as AreaId | undefined, ring: [] })}><option value="">All of Lisbon</option>{AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Pick>
        <Pick label="Price" value={f.max ?? ''} onChange={(e) => set({ max: Number(e.target.value) || undefined })}><option value="">Any price</option>{PRICES[f.deal].map((p) => <option key={p} value={p}>Up to {money(p)}</option>)}</Pick>
        <Pick label="Bedrooms" value={f.beds} onChange={(e) => set({ beds: Number(e.target.value) })}><option value="0">Any</option>{[1, 2, 3, 4].map((b) => <option key={b} value={b}>{b} or more</option>)}</Pick>
        <div className="has" role="group" aria-label="It must have">{FEATURES.map((x) => { const on = f.has.includes(x); return <button key={x} aria-pressed={on} onClick={() => set({ has: on ? f.has.filter((y) => y !== x) : [...f.has, x] })}><AnimatePresence initial={false}>{on && <motion.span initial={{ width: 0, opacity: 0 }} animate={{ width: 20, opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={settle}><Check size={16} strokeWidth={2.6} /></motion.span>}</AnimatePresence>{x}</button> })}</div>
      </div>
      <div className="results" ref={side}>
        <div className="head"><h1 aria-live="polite"><Roll value={things(list.length, 'home')} /> {f.deal === 'rent' ? 'to rent' : 'to buy'} in {where}</h1>
          <Pick label="Sort" value={sort} onChange={(e) => set({}, e.target.value as Sort)}><option value="new">Newest</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option><option value="big">Largest</option></Pick></div>
        {narrowed && <button className="link clear" onClick={() => set(none)}><X size={16} />Clear the search</button>}
        {list.length ? <ul className="grid"><AnimatePresence mode="popLayout">{list.map((h) => <Card key={h.id} h={h} moves lit={h.id === lit} onLit={setLit} />)}</AnimatePresence></ul>
          : <div className="none"><h2>Nothing matches yet</h2><p className="soft">{f.ring.length ? 'Draw a wider area, or take one thing off the list.' : 'Take one thing off the list, or look at all of Lisbon.'}</p><button className="btn" onClick={() => set(none)}>Clear the search</button></div>}
      </div>
      {(!small || map) && <div className="side">{chart}<AnimatePresence>{small && chosen && <Peek key={chosen.id} h={chosen} onClose={() => setPicked(null)} />}</AnimatePresence></div>}
      {small && <button className="btn flip" onClick={() => { setMap(!map); setPicked(null) }}>{map ? <><Rows size={18} />List</> : <><MapIcon size={18} />Map</>}</button>}
    </main>
  )
}
const Peek = ({ h, onClose }: { h: Home; onClose(): void }) => (
  <motion.div className="peek" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0, transition: { duration: 0.14 } }} transition={settle}>
    <a href={'#/home/' + h.id} onClick={(e) => leaveFrom(h.id, e.currentTarget.querySelector('img'))}><img src={photo(h.photos[0]!, true)} alt="" /><span><b className="price">{money(h.price)}</b>{h.street}<small>{bedsOf(h)}, {h.m2} m²</small></span></a>
    <button className="icon" aria-label="Close" onClick={onClose}><X size={20} /></button>
  </motion.div>
)
function useSmall() {
  const q = '(max-width: 900px)', [s, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return s
}
