import type { Home } from '../data/types.ts'
const euro = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const money = (n: number) => euro.format(n)
/** For a pin on the map: €1,450 or €895k. */
export const short = (n: number) => (n >= 1e6 ? `€${(n / 1e6).toFixed(2).replace(/0$/, '')}m` : n >= 1e4 ? `€${Math.round(n / 1000)}k` : money(n))
const d = (day: string) => new Date(day + 'T12:00Z')
const say = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }); return (day: string) => f.format(d(day)) }
export const wk = say({ weekday: 'short' }), num = say({ day: 'numeric' }), mon = say({ month: 'short' })
export const day = say({ weekday: 'short', day: 'numeric', month: 'short' }), longDay = say({ weekday: 'long', day: 'numeric', month: 'long' })
export const photo = (id: string, small = false) => `./photos/${id}${small ? '-s' : ''}.webp`
export const things = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
export const bedsOf = (h: Home) => (h.beds ? things(h.beds, 'bedroom') : 'Studio')
export const floorOf = (h: Home) => (h.floor === null ? 'Whole house' : h.floor === 0 ? 'Ground floor' : `${h.floor}${['th', 'st', 'nd', 'rd'][h.floor] ?? 'th'} floor`)
export const statusOf = (h: Home) => (h.status === 'reserved' ? 'Reserved' : h.deal === 'rent' ? 'Let' : 'Sold')
