import { ArrowUpRight, Search } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { AREAS, areaName } from '../data/homes.ts'
import { addDays, daysOpen, freeHours, hoursOf, lisbonNow, passes, sorted } from '../data/rules.ts'
import { useStore } from '../data/store.ts'
import type { AreaId, Deal, Home } from '../data/types.ts'
import { day, money, photo, things } from '../lib/format.ts'
import { EASE, leaveFrom } from '../lib/motion.ts'
import { go } from '../lib/route.ts'
import { Pick, Roll, Switch } from '../parts/bits.tsx'
import { Card } from '../parts/Card.tsx'
import { warm } from '../parts/LazyMap.tsx'
import { Tiles } from '../parts/Tiles.tsx'

export const PRICES: Record<Deal, number[]> = { rent: [1250, 1500, 1750, 2000, 2500, 3000, 5000], sale: [400000, 500000, 750000, 1000000, 1500000] }

export function Front() {
  useEffect(warm, [])
  const homes = useStore((s) => s.homes) ?? [], busy = useStore((s) => s.busy)
  const [deal, setDeal] = useState<Deal>('rent'), [area, setArea] = useState(''), [max, setMax] = useState(''), [beds, setBeds] = useState('0')
  const n = homes.filter((h) => passes(h, { deal, area: (area || undefined) as AreaId | undefined, max: Number(max) || undefined, beds: Number(beds), has: [], ring: [] })).length
  const today = lisbonNow().day
  const soon = soonest(homes, busy)
  const search = () => { const q = new URLSearchParams({ for: deal }); if (area) q.set('area', area); if (max) q.set('max', max); if (beds !== '0') q.set('beds', beds); go('homes?' + q) }
  return (
    <main id="main">
      <section className="hero">
        <Tiles across={26} down={10} tone="quiet" className="behind" />
        <div className="wide">
          <div className="words"><h1>Find a home in Lisbon, and see it this week</h1><p>Draw your area on the map. Pick a free hour. An agent meets you at the door.</p></div>
          <div className="arches" aria-hidden>
            {['live-round', 'out-yellow', 'view-table'].map((p, i) => <motion.div key={p} initial={{ clipPath: 'inset(100% 0% 0% 0% round 200px 200px 0px 0px)' }} animate={{ clipPath: 'inset(0% 0% 0% 0% round 200px 200px 0px 0px)' }} transition={{ duration: 0.95, delay: 0.12 + i * 0.13, ease: EASE }}><motion.img src={photo(p)} alt="" initial={{ scale: 1.18 }} animate={{ scale: 1 }} transition={{ duration: 1.5, delay: 0.12 + i * 0.13, ease: EASE }} /></motion.div>)}
          </div>
        </div>
      </section>
      <form className="wide finder" onSubmit={(e) => { e.preventDefault(); search() }}>
        <Switch name="Rent or buy" value={deal} options={[['rent', 'Rent'], ['sale', 'Buy']]} onChange={(d) => { setDeal(d); setMax('') }} />
        <Pick label="Where" value={area} onChange={(e) => setArea(e.target.value)}><option value="">All of Lisbon</option>{AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Pick>
        <Pick label="Price" value={max} onChange={(e) => setMax(e.target.value)}><option value="">Any price</option>{PRICES[deal].map((p) => <option key={p} value={p}>Up to {money(p)}</option>)}</Pick>
        <Pick label="Bedrooms" value={beds} onChange={(e) => setBeds(e.target.value)}><option value="0">Any</option>{[1, 2, 3, 4].map((b) => <option key={b} value={b}>{b} or more</option>)}</Pick>
        <button className="btn sun"><Search size={19} aria-hidden /><Roll value={n ? `See ${things(n, 'home')}` : 'No homes yet'} /></button>
      </form>
      <section className="wide"><h2>Pick a neighbourhood</h2>
        <ul className="areas">{AREAS.map((a) => { const l = homes.filter((h) => h.area === a.id), rent = l.filter((h) => h.deal === 'rent').length; return <li key={a.id}><a href={`#/homes?for=${rent ? 'rent' : 'sale'}&area=${a.id}`}><span><img src={photo(a.photo, true)} alt="" loading="lazy" /></span><b>{a.name}</b><small>{a.line}</small></a></li> })}</ul>
      </section>
      <section className="soon"><div className="wide">
        <div><h2>The next free viewings</h2><p>These hours are open right now. Book one and it’s yours.</p><a className="btn" href="#/homes?for=rent">See all homes</a></div>
        <ul>{soon.map(({ h, s }) => <li key={h.id}><a href={'#/home/' + h.id} onClick={(e) => leaveFrom(h.id, e.currentTarget.querySelector('img'))}><img src={photo(h.photos[0]!, true)} alt="" /><span><b>{h.street}</b>{areaName(h.area)}, {money(h.price)}</span><time>{s.day === today ? 'Today' : s.day === addDays(today, 1) ? 'Tomorrow' : day(s.day)}<b>{s.at}</b></time><ArrowUpRight size={20} aria-hidden /></a></li>)}</ul>
      </div></section>
      <section className="wide"><h2>New on the market</h2><ul className="grid four">{sorted(homes, 'new').slice(0, 4).map((h) => <Card key={h.id} h={h} />)}</ul></section>
    </main>
  )
}

/** Five different hours for five different homes. One agent can only be at one of them. */
function soonest(homes: Home[], busy: string[]) {
  const out: { h: Home; s: { day: string; at: string } }[] = [], list = sorted(homes, 'new')
  for (const day of daysOpen()) for (const at of hoursOf(day)) {
    const h = list.find((h) => !out.some((o) => o.h === h || (o.s.day === day && o.s.at === at && o.h.agent === h.agent)) && freeHours(h, day, busy).includes(at))
    if (h) out.push({ h, s: { day, at } })
    if (out.length === 5) return out
  }
  return out
}
