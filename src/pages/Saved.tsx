import { AnimatePresence } from 'motion/react'
import { useStore } from '../data/store.ts'
import { Card } from '../parts/Card.tsx'
import { Tiles } from '../parts/Tiles.tsx'

export function Saved() {
  const saved = useStore((s) => s.saved), homes = useStore((s) => s.homes) ?? []
  const list = saved.flatMap((id) => homes.find((h) => h.id === id) ?? []).reverse()
  return (
    <main id="main" className="wide page">
      <h1>Saved homes</h1>
      {list.length ? <ul className="grid three"><AnimatePresence mode="popLayout">{list.map((h) => <Card key={h.id} h={h} moves />)}</AnimatePresence></ul>
        : <div className="empty"><Tiles across={4} down={4} /><div><h2>Nothing saved yet</h2><p className="soft">Press the heart on a home and it waits for you here, on this device.</p><a className="btn" href="#/homes?for=rent">Look at homes</a></div></div>}
    </main>
  )
}
