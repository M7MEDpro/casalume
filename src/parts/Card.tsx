import { ChevronLeft, ChevronRight, Heart, MapPin } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState } from 'react'
import { areaName } from '../data/homes.ts'
import { act, useStore } from '../data/store.ts'
import type { Home } from '../data/types.ts'
import { bedsOf, money, photo, statusOf } from '../lib/format.ts'
import { leaveFrom, settle } from '../lib/motion.ts'
import { Facts } from './bits.tsx'

export function Save({ h, big }: { h: Home; big?: boolean }) {
  const on = useStore((s) => s.saved.includes(h.id))
  const [beat, setBeat] = useState(0)
  return (
    <button className={'heart' + (big ? ' big' : '')} aria-pressed={on} aria-label={`Save ${h.street}`} onClick={() => { if (!on) setBeat((b) => b + 1); act.save(h.id) }}>
      <motion.span key={beat} animate={beat ? { scale: [0.7, 1.22, 1] } : {}} transition={{ duration: 0.42, times: [0, 0.45, 1] }}><Heart size={21} /></motion.span>
      <AnimatePresence>{beat > 0 && on && <motion.i key={beat} initial={{ scale: 0.5, opacity: 0.9 }} animate={{ scale: 1.7, opacity: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }} />}</AnimatePresence>
      {big && <span>{on ? 'Saved' : 'Save'}</span>}
    </button>
  )
}

export function Card({ h, moves, lit, onLit }: { h: Home; moves?: boolean; lit?: boolean; onLit?(id: string | null): void }) {
  const [at, setAt] = useState(0)
  const strip = useRef<HTMLDivElement>(null)
  const go = (n: number) => { const s = strip.current; s?.scrollTo({ left: n * s.clientWidth, behavior: 'smooth' }) }
  const open = () => leaveFrom(h.id, at === 0 ? strip.current : null)
  return (
    <motion.li className={'card' + (lit ? ' lit' : '')} data-home={h.id} layout={moves ? 'position' : false} initial={moves ? { opacity: 0, scale: 0.95 } : false} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.93, transition: { duration: 0.16 } }} transition={settle}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onLit?.(h.id)} onPointerLeave={() => onLit?.(null)} onFocus={() => onLit?.(h.id)} onBlur={() => onLit?.(null)}>
      <div className="pic">
        <div className="strip-of" ref={strip} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} tabIndex={-1}>
          {h.photos.map((p, i) => <a key={p} href={'#/home/' + h.id} tabIndex={-1} aria-hidden onClick={open}><img src={photo(p, true)} alt="" width={720} height={540} loading={i ? 'lazy' : undefined} draggable={false} /></a>)}
        </div>
        {h.status !== 'open' && <em className={h.status}>{statusOf(h)}</em>}
        <Save h={h} />
        {at > 0 && <button className="arrow back" aria-label="Photo before" onClick={() => go(at - 1)}><ChevronLeft size={20} /></button>}
        {at < h.photos.length - 1 && <button className="arrow on" aria-label="Next photo" onClick={() => go(at + 1)}><ChevronRight size={20} /></button>}
        <div className="dots" aria-hidden>{h.photos.map((p, i) => <i key={p} className={i === at ? 'on' : ''} />)}</div>
      </div>
      <a className="about" href={'#/home/' + h.id} onClick={open}>
        <p className="price"><b>{money(h.price)}</b>{h.deal === 'rent' && ' a month'}</p>
        <h3><span className="sr">{h.kind}, {bedsOf(h)}, </span>{h.street}</h3>
        <p className="soft where"><MapPin size={15} aria-hidden />{areaName(h.area)}</p>
        <Facts h={h} />
      </a>
    </motion.li>
  )
}
