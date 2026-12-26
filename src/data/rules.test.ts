import { describe, expect, it } from 'vitest'
import { DemoAgency } from './demo.ts'
import { HOMES } from './homes.ts'
import { addDays, canStart, daysOpen, freeHours, hoursOf, inRing, lisbonNow, moveIn, nextFree, passes, ringFromText, ringToText, slotKey, sorted, tidy, type Filters, type Point } from './rules.ts'
import type { Request } from './types.ts'

const home = (id: string) => HOMES.find((h) => h.id === id)!
const base: Filters = { deal: 'rent', beds: 0, has: [], ring: [] }
const monday = new Date('2027-01-04T09:30:00Z') // half past nine in Lisbon too

describe('the hours', () => {
  it('follow the week in Lisbon', () => { expect(hoursOf('2027-01-04')).toHaveLength(7); expect(hoursOf('2027-01-09')).toEqual(['10:00', '11:00', '12:00']); expect(hoursOf('2027-01-10')).toEqual([]) })
  it('need two hours of warning', () => { expect(canStart('2027-01-04', '11:00', monday)).toBe(false); expect(canStart('2027-01-04', '12:00', monday)).toBe(true) })
  it('stop three weeks out, and never offer a Sunday', () => { const d = daysOpen(monday); expect(d[0]).toBe('2027-01-04'); expect(d.at(-1)).toBe('2027-01-25'); expect(d).not.toContain('2027-01-10') })
  it('use Lisbon’s clock in summer', () => expect(lisbonNow(new Date('2027-07-01T23:30:00Z'))).toEqual({ day: '2027-07-02', at: '00:30' }))
  it('drop a day once its last hour is too close', () => expect(daysOpen(new Date('2027-01-04T16:30:00Z'))[0]).toBe('2027-01-05'))
  it('leave out what the agent has already promised', () => {
    const h = home('salvador'), busy = [slotKey('ines', '2027-01-05', '10:00'), slotKey('tomas', '2027-01-05', '11:00')]
    expect(freeHours(h, '2027-01-05', busy, monday)).toEqual(hoursOf('2027-01-05').slice(1))
    expect(freeHours({ ...h, status: 'reserved' }, '2027-01-05', [], monday)).toEqual([])
    expect(nextFree(h, [], monday)).toEqual({ day: '2027-01-04', at: '12:00' })
  })
})
describe('the search', () => {
  it('keeps to what was asked', () => { const l = HOMES.filter((h) => passes(h, { ...base, max: 1700, beds: 1, has: ['Balcony'] })); expect(l.map((h) => h.id).sort()).toEqual(['graca', 'salvador']) })
  it('puts what you can still see first', () => { const l = sorted(HOMES.filter((h) => h.deal === 'sale'), 'high'); expect(l[0]!.id).toBe('restelo'); expect(l.at(-1)!.status).toBe('taken') })
  it('keeps what is inside the line you drew', () => {
    const ring: Point[] = [[-9.136, 38.708], [-9.127, 38.708], [-9.127, 38.721], [-9.136, 38.721]]
    expect(HOMES.filter((h) => passes(h, { ...base, ring })).map((h) => h.id).sort()).toEqual(['cruzes', 'graca', 'salvador'])
    expect(inRing([-9.2, 38.7], ring)).toBe(false)
    expect(ringFromText(ringToText(ring))).toEqual(ring)
    expect(ringFromText('nonsense')).toEqual([])
  })
  it('tidies a line drawn by hand and keeps its shape', () => {
    const wobbly: Point[] = Array.from({ length: 400 }, (_, i) => [-9.14 + Math.cos(i / 63.6) * 0.012 + Math.sin(i * 7) * 0.00004, 38.713 + Math.sin(i / 63.6) * 0.008])
    const t = tidy(wobbly); expect(t.length).toBeLessThanOrEqual(44); expect(t.length).toBeGreaterThan(8)
    for (const h of HOMES) expect(inRing(h.at, t)).toBe(inRing(h.at, wobbly))
  })
})
describe('the money', () => it('adds up what you pay before the keys', () => expect(moveIn(home('salvador'))).toEqual({ first: 1475, deposit: 2900, total: 4375 })))

describe('the demo keeps the same rules as the database', () => {
  const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } }
  const open = (b = box()) => new DemoAgency(b, () => monday, 0)
  const free = async (a: DemoAgency, id: string, skip = 0) => { const busy = await a.busy(), h = home(id); return daysOpen(monday).flatMap((day) => freeHours(h, day, busy, monday).map((at) => ({ day, at })))[skip]! }
  const ask = (homeId: string, s: { day: string; at: string }, email = 'ada@example.com'): Request => ({ id: crypto.randomUUID(), homeId, ...s, name: 'Ada', email, phone: '912345678' })
  it('one hour, one viewing', async () => {
    const a = open(), s = await free(a, 'salvador'), r = ask('salvador', s)
    expect(await a.book(r)).toEqual(await a.book(r))
    await expect(a.book(ask('janelas', s, 'b@example.com'))).rejects.toMatchObject({ refusal: { why: 'slot' } })
    await expect(a.book(ask('salvador', await free(a, 'salvador', 3)))).rejects.toMatchObject({ refusal: { why: 'already', ...s } })
    await a.cancel(r.id); expect(await a.busy()).not.toContain(slotKey('ines', s.day, s.at))
  })
  it('a home that is let takes no more, and calls off the rest', async () => {
    const a = open(), r = ask('ferreira', await free(a, 'ferreira')); await a.book(r)
    const before = (await a.diary('2027-01-04', addDays('2027-01-04', 21))).filter((v) => v.homeId === 'ferreira' && v.status === 'booked' && `${v.day} ${v.at}` > '2027-01-04 09:30').length
    expect(await a.setStatus('ferreira', 'taken')).toEqual({ cancelled: before })
    expect((await a.mine([r.id]))[0]).toMatchObject({ status: 'cancelled', because: 'taken' })
    await expect(a.book(ask('ferreira', await free(a, 'graca'), 'c@example.com'))).rejects.toMatchObject({ refusal: { why: 'closed', status: 'taken' } })
  })
  it('starts again if its storage is broken', async () => { const b = box(); b.setItem('casalume-demo', '{no'); expect(await open(b).homes()).toHaveLength(HOMES.length) })
})
