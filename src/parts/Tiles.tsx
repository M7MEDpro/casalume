import { motion } from 'motion/react'
import { useState } from 'react'
import { calm, EASE } from '../lib/motion.ts'

/** One azulejo. Four of them make a flower, so each one turns to meet its neighbours. */
export const Tile = ({ tone = 'full' }: { tone?: 'full' | 'quiet' }) => tone === 'full' ? (
  <svg viewBox="0 0 40 40" aria-hidden><path d="M0 0h40v40H0z" fill="#fff" /><path d="M40 0v24A24 24 0 0 1 16 0z" fill="#1c4e9c" /><path d="M40 0v14A14 14 0 0 1 26 0z" fill="#f7c548" /><path d="M0 40V22c10 0 18 8 18 18z" fill="#8fb4e6" /><path d="M0 40v-9c5 0 9 4 9 9z" fill="#1c4e9c" /><path d="M0 0h9L0 9z" fill="#1c4e9c" /></svg>
) : (
  <svg viewBox="0 0 40 40" aria-hidden><path d="M40 0v24A24 24 0 0 1 16 0z" fill="#22478a" /><path d="M40 0v14A14 14 0 0 1 26 0z" fill="#305698" /><path d="M0 40V22c10 0 18 8 18 18z" fill="#1d4283" /></svg>
)

/** A wall of them. They turn into place one after another when the page opens, and once more under the pointer. */
export function Tiles({ across, down, tone, className = '', late = 0 }: { across: number; down: number; tone?: 'full' | 'quiet'; className?: string; late?: number }) {
  const [turns, setTurns] = useState<Record<number, number>>({})
  return (
    <div className={`tiles ${className}`} style={{ '--across': across, '--down': down } as React.CSSProperties} aria-hidden>
      {Array.from({ length: across * down }, (_, i) => {
        const x = i % across, y = Math.floor(i / across)
        const home = [[0, 270], [90, 180]][y % 2]![x % 2]! + 0
        return (
          <motion.i key={i} onPointerEnter={() => !calm() && setTurns((t) => ({ ...t, [i]: (t[i] ?? 0) + 360 }))}
            initial={{ rotate: home - 180, opacity: 0 }} animate={{ rotate: home + (turns[i] ?? 0), opacity: 1 }}
            transition={turns[i] ? { duration: 0.9, ease: EASE } : { duration: 0.85, delay: late + (x + y) * 0.045, ease: EASE, opacity: { duration: 0.3, delay: late + (x + y) * 0.045 } }}><Tile tone={tone} /></motion.i>
        )
      })}
    </div>
  )
}
