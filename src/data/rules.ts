import type { AreaId, Deal, Home } from './types.ts'

/** Everything here is worked out on Lisbon time, wherever the page is open. */
const lisbon = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon', dateStyle: 'short', timeStyle: 'short' })
export const lisbonNow = (now = new Date()) => { const [day = '', at = ''] = lisbon.format(now).split(' '); return { day, at } }
export const addDays = (day: string, n: number) => new Date(Date.parse(day + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10)
export const weekday = (day: string) => new Date(day + 'T12:00Z').getUTCDay()

export const AHEAD = 21
const WEEK = ['10:00', '11:00', '12:00', '15:00', '16:00', '17:00', '18:00'], SATURDAY = ['10:00', '11:00', '12:00']
export const hoursOf = (day: string) => (weekday(day) === 0 ? [] : weekday(day) === 6 ? SATURDAY : WEEK)
/** Two hours is the least an agent needs to get there. */
export function canStart(day: string, at: string, now = new Date()) {
  const n = lisbonNow(now), soon = lisbonNow(new Date(now.getTime() + 2 * 36e5))
  return hoursOf(day).includes(at) && day <= addDays(n.day, AHEAD) && `${day} ${at}` >= `${soon.day} ${soon.at}`
}
export const daysOpen = (now = new Date()) => Array.from({ length: AHEAD + 1 }, (_, i) => addDays(lisbonNow(now).day, i)).filter((d) => hoursOf(d).some((h) => canStart(d, h, now)))
export const slotKey = (agent: string, day: string, at: string) => `${agent} ${day} ${at}`
export function freeHours(home: Home, day: string, busy: string[], now = new Date()) {
  return home.status === 'open' ? hoursOf(day).filter((h) => canStart(day, h, now) && !busy.includes(slotKey(home.agent, day, h))) : []
}
export function nextFree(home: Home, busy: string[], now = new Date()) {
  for (const day of daysOpen(now)) { const [at] = freeHours(home, day, busy, now); if (at) return { day, at } }
  return null
}

export type Point = [lng: number, lat: number]
export type Sort = 'new' | 'low' | 'high' | 'big'
export interface Filters { deal: Deal; area?: AreaId; max?: number; beds: number; has: string[]; ring: Point[] }

export function inRing([x, y]: Point, ring: Point[]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i]!, [bx, by] = ring[j]!
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  }
  return inside
}
export const passes = (h: Home, f: Filters) =>
  h.deal === f.deal && (!f.area || h.area === f.area) && (!f.max || h.price <= f.max) && h.beds >= f.beds && f.has.every((x) => h.features.includes(x)) && (f.ring.length < 3 || inRing(h.at, f.ring))
const rank = { open: 0, reserved: 1, taken: 2 }
/** What you can still go and see comes first, however the rest is sorted. */
export const sorted = (l: Home[], by: Sort) => [...l].sort((a, b) => rank[a.status] - rank[b.status] || (by === 'low' ? a.price - b.price : by === 'high' ? b.price - a.price : by === 'big' ? b.m2 - a.m2 : b.listed.localeCompare(a.listed)))

/** A line drawn by hand has hundreds of points. Keep the ones that shape it. */
export function tidy(points: Point[], most = 44): Point[] {
  const far = (p: Point, a: Point, b: Point) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return l ? Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / l : Math.hypot(p[0] - a[0], p[1] - a[1]) }
  const cut = (l: Point[], e: number): Point[] => {
    if (l.length < 3) return l
    let at = 0, top = 0
    for (let i = 1; i < l.length - 1; i++) { const d = far(l[i]!, l[0]!, l[l.length - 1]!); if (d > top) { top = d; at = i } }
    return top > e ? [...cut(l.slice(0, at + 1), e).slice(0, -1), ...cut(l.slice(at), e)] : [l[0]!, l[l.length - 1]!]
  }
  let e = 0.00008, out = cut(points, e)
  while (out.length > most) { e *= 1.25; out = cut(points, e) }
  return out.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4])
}
export const ringToText = (r: Point[]) => r.map((p) => p.join(',')).join('_')
export const ringFromText = (s: string | null): Point[] => {
  const r = (s ?? '').split('_').map((p) => p.split(',').map(Number)).filter((p): p is Point => p.length === 2 && p.every(Number.isFinite))
  return r.length >= 3 ? r.slice(0, 60) : []
}

/** What you hand over before you get the keys. The law allows two months as a deposit. */
export const DEPOSIT = 2
export const moveIn = (h: Home) => ({ first: h.price + h.charges, deposit: h.price * DEPOSIT, total: h.price + h.charges + h.price * DEPOSIT })
export const perMetre = (h: Home) => Math.round(h.price / h.m2)
export const goodEmail = (s: string) => /^\S+@\S+\.\S{2,}$/.test(s.trim())
export const goodPhone = (s: string) => s.replace(/\D/g, '').length >= 9
