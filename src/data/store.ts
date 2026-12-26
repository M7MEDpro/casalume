import { useSyncExternalStore } from 'react'
import { agency } from './agency.ts'
import type { Home, Viewing } from './types.ts'

interface State { homes: Home[] | null; busy: string[]; failed: boolean; saved: string[]; mine: Viewing[]; asked: boolean }
const SAVED = 'casalume-saved', MINE = 'casalume-viewings'
const list = (key: string): string[] => { try { const l = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown; return Array.isArray(l) ? l.filter((x) => typeof x === 'string') : [] } catch { return [] } }
let state: State = { homes: null, busy: [], failed: false, saved: list(SAVED), mine: [], asked: false }
const ears = new Set<() => void>()
const set = (s: Partial<State>) => { state = { ...state, ...s }; ears.forEach((f) => f()) }
// Another tab saved a home or booked something.
addEventListener('storage', (e) => { if (e.key === SAVED) set({ saved: list(SAVED) }); if (e.key === MINE || e.key === 'casalume-demo') void act.load() })

export const useStore = <T,>(pick: (s: State) => T) => useSyncExternalStore((f) => (ears.add(f), () => ears.delete(f)), () => pick(state))
export const act = {
  async load() {
    try {
      const ids = list(MINE)
      const [homes, busy, mine] = await Promise.all([agency.homes(), agency.busy(), ids.length ? agency.mine(ids) : []])
      set({ homes, busy, mine: mine.sort((a, b) => `${a.day}${a.at}`.localeCompare(`${b.day}${b.at}`)), failed: false, asked: true })
    } catch { set({ failed: true }) }
  },
  save(id: string) {
    const saved = state.saved.includes(id) ? state.saved.filter((x) => x !== id) : [...state.saved, id]
    localStorage.setItem(SAVED, JSON.stringify(saved)); set({ saved })
  },
  booked(v: Viewing) { localStorage.setItem(MINE, JSON.stringify([...new Set([...list(MINE), v.id])])); void act.load() },
}
