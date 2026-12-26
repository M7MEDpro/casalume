import { CalendarCheck, Heart } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../data/store.ts'
import { lisbonNow } from '../data/rules.ts'
import { settle } from '../lib/motion.ts'
import { useRoute } from '../lib/route.ts'
import { Roll } from './bits.tsx'
import { Tiles } from './Tiles.tsx'

export const Mark = () => <svg className="mark" viewBox="0 0 34 40" aria-hidden><path d="M1 39V17a16 16 0 0 1 32 0v22z" fill="var(--tile)" /><path d="M10 39V19a7 7 0 0 1 14 0v20z" fill="var(--sun)" /></svg>

export function Header() {
  const { path, query } = useRoute()
  const saved = useStore((s) => s.saved.length), mine = useStore((s) => s.mine)
  const now = lisbonNow(), ahead = mine.filter((v) => v.status === 'booked' && `${v.day} ${v.at}` > `${now.day} ${now.at}`).length
  const [beat, setBeat] = useState(0)
  const was = useRef(saved)
  useEffect(() => { if (saved > was.current) setBeat((b) => b + 1); was.current = saved }, [saved])
  const here = path[0] === 'homes' ? (query.get('for') === 'sale' ? 'sale' : 'rent') : path[0]
  const links: [string, string, React.ReactNode][] = [['rent', 'homes?for=rent', 'Rent'], ['sale', 'homes?for=sale', 'Buy']]
  return (
    <header className="top"><div className="wide bar">
      <a className="logo" href="#/"><Mark />Casalume</a>
      <nav aria-label="Main">
        {links.map(([id, to, name]) => <a key={id} href={'#/' + to} aria-current={here === id ? 'page' : undefined}>{name}{here === id && <motion.i layoutId="here" transition={settle} />}</a>)}
        <span className="gap" />
        <a href="#/viewings" aria-current={here === 'viewings' ? 'page' : undefined} aria-label={`My viewings, ${ahead}`}><CalendarCheck size={20} aria-hidden /><span className="word">My viewings</span>{ahead > 0 && <b><Roll value={String(ahead)} /></b>}{here === 'viewings' && <motion.i layoutId="here" transition={settle} />}</a>
        <a href="#/saved" data-saved aria-current={here === 'saved' ? 'page' : undefined} aria-label={`Saved homes, ${saved}`}><motion.span key={beat} className="beat" animate={beat ? { scale: [1, 1.32, 1] } : {}} transition={{ duration: 0.38, ease: 'easeOut' }}><Heart size={20} aria-hidden /></motion.span><span className="word">Saved</span>{saved > 0 && <b><Roll value={String(saved)} /></b>}{here === 'saved' && <motion.i layoutId="here" transition={settle} />}</a>
      </nav>
    </div></header>
  )
}

export const Footer = () => (
  <footer className="foot">
    <Tiles across={92} down={2} className="strip" />
    <div className="wide">
      <div><b>Viewings</b><p>Monday to Friday from 10 to 7, Saturday morning. Book up to three weeks ahead and cancel any time.</p></div>
      <div><b>Before the keys</b><p>To rent, you pay the first month and a deposit of two. Every home shows the total.</p></div>
      <div><b>Casalume</b><p><a href="#/homes?for=rent">Homes to rent</a><br /><a href="#/homes?for=sale">Homes to buy</a><br /><a href="#/agent">For our agents</a></p></div>
      <p className="soft">Casalume is an invented agency and the homes are invented too. The streets are real.</p>
    </div>
  </footer>
)
