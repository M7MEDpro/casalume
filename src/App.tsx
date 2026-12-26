import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import { act, useStore } from './data/store.ts'
import { useRoute } from './lib/route.ts'
import { Agent } from './pages/Agent.tsx'
import { Front } from './pages/Front.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { Homes } from './pages/Homes.tsx'
import { Saved } from './pages/Saved.tsx'
import { Viewings } from './pages/Viewings.tsx'
import { Footer, Header } from './parts/Header.tsx'

const PAGES: Record<string, React.FC> = { '': Front, homes: Homes, home: HomePage, saved: Saved, viewings: Viewings, agent: Agent }
export function App() {
  const { path } = useRoute()
  const ready = useStore((s) => s.homes), failed = useStore((s) => s.failed)
  const where = path.slice(0, 2).join('/')
  useEffect(() => { void act.load() }, [])
  useEffect(() => { scrollTo(0, 0); document.title = (document.querySelector('main h1')?.textContent ?? 'Homes in Lisbon') + ' | Casalume' }, [where, !!ready])
  const Page = PAGES[path[0] ?? ''] ?? Missing
  const wide = path[0] === 'homes'
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); const m = document.getElementById('main'); m?.setAttribute('tabindex', '-1'); m?.focus() }}>Skip to the page</a>
      <Header />
      {ready ? <Page key={where} /> : failed
        ? <main id="main" className="wide none"><h1>The homes didn’t load</h1><p className="soft">Check your connection. What you saved is safe.</p><button className="btn" onClick={() => act.load()}>Try again</button></main>
        : <main id="main" className="wide wait" aria-label="Loading">{Array.from({ length: 6 }, (_, i) => <div key={i} />)}</main>}
      {!wide && <Footer />}
    </MotionConfig>
  )
}
const Missing = () => <main id="main" className="wide none"><h1>That page isn’t here</h1><a className="btn" href="#/">Go to the front page</a></main>
