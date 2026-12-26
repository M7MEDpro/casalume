import { HOMES } from './homes.ts'
import { addDays, AHEAD, canStart, goodEmail, goodPhone, hoursOf, lisbonNow, slotKey } from './rules.ts'
import { Refused, type Agency, type AgentId, type Home, type Request, type Status, type Viewing } from './types.ts'

const KEY = 'casalume-demo'
interface Saved { viewings: Viewing[]; status: Record<string, Status>; gone: Record<string, Viewing['because']> }
const NAMES = ['Clara Nunes', 'Oliver Hart', 'Beatriz Faria', 'Jonas Weber', 'Leonor Pinto', 'Amélie Roux', 'Rui Tavares', 'Hannah Moss', 'Diogo Reis', 'Elena Costa', 'Sam Okafor', 'Teresa Lobo']
const mix = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ (h >>> 13)) >>> 0 }

/** Other people's viewings. Worked out from the date, so the diary is full on any day you open it. */
function others(day: string): Viewing[] {
  return (['ines', 'tomas', 'marta'] as AgentId[]).flatMap((agent) => hoursOf(day).flatMap((at): Viewing[] => {
    const n = mix(day + agent + at)
    if (n % 5 > 1) return []
    const homes = HOMES.filter((h) => h.agent === agent && h.status === 'open'), name = NAMES[n % NAMES.length]!
    return [{ id: `${agent}-${day}-${at}`, homeId: homes[(n >>> 5) % homes.length]!.id, day, at, name, email: name.toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').replace(' ', '.') + '@example.com', phone: '+351 912 000 ' + String(n % 1000).padStart(3, '0'), agent, status: 'booked', because: null }]
  }))
}

export class DemoAgency implements Agency {
  readonly demo = true
  constructor(private readonly box: Pick<Storage, 'getItem' | 'setItem'> = localStorage, private readonly now = () => new Date(), private readonly wait = 220) {}

  private read(): Saved {
    try { const s = JSON.parse(this.box.getItem(KEY) ?? '') as Saved; if (Array.isArray(s.viewings) && s.status && s.gone) return s } catch { /* start again */ }
    return { viewings: [], status: {}, gone: {} }
  }
  private write(s: Saved) { this.box.setItem(KEY, JSON.stringify(s)) }
  private pause() { return new Promise((r) => setTimeout(r, this.wait)) }
  private all(s: Saved, from: string, to: string) {
    const out: Viewing[] = s.viewings.filter((v) => v.day >= from && v.day <= to)
    for (let d = from; d <= to; d = addDays(d, 1)) for (const v of others(d)) out.push(v.id in s.gone ? { ...v, status: 'cancelled', because: s.gone[v.id]! } : v)
    return out
  }
  private today() { return lisbonNow(this.now()).day }
  private list(s: Saved): Home[] { return HOMES.map((h) => ({ ...h, status: s.status[h.id] ?? h.status })) }

  async homes() { return this.list(this.read()) }
  async busy() { const t = this.today(); return this.all(this.read(), t, addDays(t, AHEAD)).filter((v) => v.status === 'booked').map((v) => slotKey(v.agent, v.day, v.at)) }
  async book(r: Request) {
    await this.pause()
    const s = this.read(), again = s.viewings.find((v) => v.id === r.id)
    if (again) return again
    const home = this.list(s).find((h) => h.id === r.homeId), email = r.email.trim().toLowerCase()
    if (!home || !r.name.trim() || !goodEmail(email) || !goodPhone(r.phone)) throw new Refused({ why: 'details' })
    if (home.status !== 'open') throw new Refused({ why: 'closed', status: home.status })
    if (!canStart(r.day, r.at, this.now())) throw new Refused({ why: 'slot' })
    const now = lisbonNow(this.now()), ahead = this.all(s, now.day, addDays(now.day, AHEAD)).filter((v) => v.status === 'booked' && `${v.day} ${v.at}` >= `${now.day} ${now.at}`)
    const same = ahead.find((v) => v.homeId === r.homeId && v.email === email)
    if (same) throw new Refused({ why: 'already', day: same.day, at: same.at })
    if (ahead.some((v) => v.email === email && v.day === r.day && v.at === r.at)) throw new Refused({ why: 'clash' })
    if (ahead.some((v) => v.agent === home.agent && v.day === r.day && v.at === r.at)) throw new Refused({ why: 'slot' })
    const v: Viewing = { ...r, name: r.name.trim(), email, phone: r.phone.trim(), agent: home.agent, status: 'booked', because: null }
    this.write({ ...s, viewings: [...s.viewings, v] })
    return v
  }
  async mine(ids: string[]) { return this.read().viewings.filter((v) => ids.includes(v.id)) }
  async cancel(id: string) {
    await this.pause()
    const s = this.read(), v = s.viewings.find((x) => x.id === id)
    if (!v) throw new Error('no such viewing')
    if (v.status === 'cancelled') return v
    const off: Viewing = { ...v, status: 'cancelled', because: 'you' }
    this.write({ ...s, viewings: s.viewings.map((x) => (x === v ? off : x)) })
    return off
  }
  async diary(from: string, to: string) { return this.all(this.read(), from, to).sort((a, b) => `${a.day}${a.at}`.localeCompare(`${b.day}${b.at}`)) }
  async setStatus(homeId: string, status: Status) {
    await this.pause()
    const s = this.read(), t = lisbonNow(this.now())
    s.status[homeId] = status
    let cancelled = 0
    if (status === 'taken') for (const v of this.all(s, t.day, addDays(t.day, AHEAD))) if (v.homeId === homeId && v.status === 'booked' && `${v.day} ${v.at}` > `${t.day} ${t.at}`) {
      cancelled++
      const own = s.viewings.find((x) => x.id === v.id)
      if (own) Object.assign(own, { status: 'cancelled', because: 'taken' }); else s.gone[v.id] = 'taken'
    }
    this.write(s)
    return { cancelled }
  }
  async signedIn() { return true }
  async signIn() { return true }
}
