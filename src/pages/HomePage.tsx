import { Check, ChevronLeft, ChevronRight, Images } from 'lucide-react'
import { AnimatePresence, motion, useInView } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { areaName } from '../data/homes.ts'
import { moveIn, perMetre } from '../data/rules.ts'
import { useStore } from '../data/store.ts'
import type { Energy, Home } from '../data/types.ts'
import { bedsOf, money, photo, statusOf } from '../lib/format.ts'
import { cameFrom, EASE, grow, settle } from '../lib/motion.ts'
import { useRoute } from '../lib/route.ts'
import { Dialog, Facts } from '../parts/bits.tsx'
import { Book } from '../parts/Book.tsx'
import { Card, Save } from '../parts/Card.tsx'
import { Map } from '../parts/LazyMap.tsx'

export function HomePage() {
  const id = useRoute().path[1], homes = useStore((s) => s.homes) ?? [], h = homes.find((x) => x.id === id)
  if (!h) return <main id="main" className="wide none"><h1>We don’t have that home</h1><p className="soft">The link may be old.</p><a className="btn" href="#/homes?for=rent">See what’s free</a></main>
  const near = homes.filter((x) => x.id !== h.id && x.deal === h.deal && x.status === 'open').sort((a, b) => Math.hypot(a.at[0] - h.at[0], a.at[1] - h.at[1]) - Math.hypot(b.at[0] - h.at[0], b.at[1] - h.at[1])).slice(0, 4)
  return (
    <main id="main" className="wide one">
      <nav className="crumbs" aria-label="You are here"><ol><li><a href={`#/homes?for=${h.deal}`}>{h.deal === 'rent' ? 'Rent' : 'Buy'}</a></li><li><a href={`#/homes?for=${h.deal}&area=${h.area}`}>{areaName(h.area)}</a></li><li><span aria-current="page">{h.street}</span></li></ol></nav>
      <Gallery h={h} />
      <div className="two">
        <div className="tells">
          <div className="title"><div><h1>{h.street}</h1><p className="lead">{h.kind === 'Studio' ? 'Studio' : `${h.kind} with ${bedsOf(h)}`} in {areaName(h.area)}</p></div><Save h={h} big /></div>
          <p className="price big"><b>{money(h.price)}</b>{h.deal === 'rent' ? ' a month' : ` (${money(perMetre(h))} for each m²)`}</p>
          <Facts h={h} full />
          <p className="body">{h.about}</p>
          <section><h2>What it has</h2><ul className="ticks">{h.features.map((x) => <li key={x}><Check size={18} aria-hidden />{x}</li>)}</ul></section>
          <Costs h={h} />
          <EnergyScale h={h} />
          <section><h2>Where it is</h2><p className="soft">{h.street}, {areaName(h.area)}. Built in {h.year}.</p><div className="small-map"><Map homes={[h]} shown={[h.id]} still /></div></section>
        </div>
        <aside><Book h={h} /></aside>
      </div>
      {near.length > 1 && <section><h2>Close by</h2><ul className="grid four">{near.map((x) => <Card key={x.id} h={x} />)}</ul></section>}
    </main>
  )
}

function Costs({ h }: { h: Home }) {
  const m = moveIn(h)
  return h.deal === 'rent' ? (
    <section className="costs"><h2>What you pay before the keys</h2>
      <dl><dt>First month{h.charges > 0 && `, with ${money(h.charges)} for the building`}</dt><dd>{money(m.first)}</dd><dt>Deposit, two months’ rent, returned when you leave</dt><dd>{money(m.deposit)}</dd><dt className="sum">In all</dt><dd className="sum">{money(m.total)}</dd></dl></section>
  ) : (
    <section className="costs"><h2>What it costs to keep</h2><dl><dt>The building’s charges each month, for stairs, lift and cleaning</dt><dd>{h.charges ? money(h.charges) : 'None'}</dd><dt>Price for each square metre</dt><dd>{money(perMetre(h))}</dd></dl><p className="soft">Taxes and the notary depend on you, so ask before you make an offer.</p></section>
  )
}

const SCALE: [Energy, string][] = [['A+', '#1c8a4c'], ['A', '#3f9d47'], ['B', '#7db63e'], ['B-', '#aac83a'], ['C', '#e6cf36'], ['D', '#efaf34'], ['E', '#e88436'], ['F', '#d9553a']]
function EnergyScale({ h }: { h: Home }) {
  const box = useRef<HTMLElement>(null), seen = useInView(box, { once: true, amount: 0.6 })
  return (
    <section ref={box}><h2>Energy rating {h.energy}</h2>
      <ol className="energy" aria-label={`Rated ${h.energy}, on a scale from A+ to F`}>{SCALE.map(([e, c], i) => <motion.li key={e} aria-current={e === h.energy ? 'true' : undefined} style={{ background: c, transformOrigin: '0 50%' }} initial={{ scaleY: 0.25, opacity: 0.35 }} animate={seen ? { scaleY: e === h.energy ? 1.45 : 1, opacity: 1 } : {}} transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}><motion.span animate={seen ? { scaleY: e === h.energy ? 1 / 1.45 : 1 } : {}} transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}>{e}</motion.span></motion.li>)}</ol>
    </section>
  )
}

function Gallery({ h }: { h: Home }) {
  const [at, setAt] = useState<number | null>(null), [dir, setDir] = useState(1)
  const big = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => { const r = cameFrom(h.id); if (r && big.current) grow(big.current, r) }, [h.id])
  const turn = (n: number) => { setDir(n); setAt((a) => (a === null ? a : (a + n + h.photos.length) % h.photos.length)) }
  useEffect(() => {
    if (at === null) return
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1) }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [at === null])
  return (
    <div className={'gallery n' + Math.min(h.photos.length, 5)}>
      {h.photos.slice(0, 5).map((p, i) => <button key={p} ref={i ? undefined : big} className={i ? 'late' : ''} style={{ '--i': i } as React.CSSProperties} aria-label={`Photo ${i + 1} of ${h.photos.length}`} onClick={() => setAt(i)}><img src={photo(p)} alt="" /></button>)}
      {h.status !== 'open' && <em className={h.status}>{statusOf(h)}</em>}
      <button className="btn white small all" onClick={() => setAt(0)}><Images size={17} />All {h.photos.length} photos</button>
      <Dialog open={at !== null} title={`Photos of ${h.street}`} onClose={() => setAt(null)} className="viewer">
        <div className="stage"><AnimatePresence mode="popLayout" initial={false} custom={dir}>{at !== null && <motion.img key={at} src={photo(h.photos[at]!)} alt={`${h.street}, photo ${at + 1}`} custom={dir} variants={{ in: (d: number) => ({ x: `${d * 40}%`, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (d: number) => ({ x: `${d * -40}%`, opacity: 0 }) }} initial="in" animate="on" exit="out" transition={settle} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5} onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 70) turn(i.offset.x < 0 ? 1 : -1) }} />}</AnimatePresence></div>
        <div className="turns"><button className="icon" aria-label="Photo before" onClick={() => turn(-1)}><ChevronLeft /></button><span aria-live="polite">{(at ?? 0) + 1} of {h.photos.length}</span><button className="icon" aria-label="Next photo" onClick={() => turn(1)}><ChevronRight /></button></div>
      </Dialog>
    </div>
  )
}
