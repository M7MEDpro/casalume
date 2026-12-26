import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { HOMES } from '../../src/data/homes.ts'
import { addDays, daysOpen, hoursOf, lisbonNow, weekday } from '../../src/data/rules.ts'

const here = (p) => new URL(p, import.meta.url)
const agent = '00000000-0000-0000-0000-000000000001', stranger = '00000000-0000-0000-0000-000000000002'
let db
const as = (uid, sql, params) => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.uid', $1, true)`, [uid ?? ''])
  await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`)
  return (await tx.query(sql, params)).rows
})
const one = async (uid, sql, params) => Object.values((await as(uid, sql, params))[0])[0]
const refused = (p, why) => assert.rejects(p, (e) => { assert.deepEqual(JSON.parse(e.hint), why); return true })
const later = daysOpen().filter((d) => d > addDays(lisbonNow().day, 1)), week = later.filter((d) => hoursOf(d).length === 7)
let n = 0
const ask = (homeId, day, at, more = {}) => ({ id: crypto.randomUUID(), homeId, day, at, name: 'Ada', email: `ada${n++}@example.com`, phone: '+351 912 345 678', ...more })
const book = (r) => one(null, 'select book_viewing($1)', [r])
const busy = () => one(null, 'select busy_hours()')

before(async () => {
  db = new PGlite()
  await db.exec(readFileSync(here('auth_stub.sql'), 'utf8'))
  for (const f of readdirSync(here('../migrations')).sort()) await db.exec(readFileSync(here('../migrations/' + f), 'utf8'))
  await db.exec(readFileSync(here('../seed.sql'), 'utf8'))
  await db.query('insert into auth.users (id) values ($1), ($2)', [agent, stranger])
  await db.query(`update agents set user_id = $1 where id = 'ines'`, [agent])
})

test('the homes are the ones the demo shows', async () => {
  const by = (l) => [...l].sort((a, b) => a.id.localeCompare(b.id))
  assert.deepEqual(by(await one(null, 'select all_homes()')), by(JSON.parse(JSON.stringify(HOMES))))
})
test('a viewing takes the hour, and says nothing about who took it', async () => {
  const v = await book(ask('salvador', week[0], '10:00', { email: ' Ada@Example.com ' }))
  assert.deepEqual([v.email, v.agent, v.status, v.at], ['ada@example.com', 'ines', 'booked', '10:00'])
  assert.deepEqual(await busy(), [`ines ${week[0]} 10:00`])
})
test('an agent is never in two places at once, even for another home', async () => {
  await refused(book(ask('janelas', week[0], '10:00')), { why: 'slot' })
  await book(ask('graca', week[0], '10:00'))
})
test('sent twice is one viewing, and the id alone gives nothing away', async () => {
  const r = ask('salvador', week[0], '11:00'), a = await book(r), b = await book(r)
  assert.deepEqual(a, b)
  await refused(book({ ...r, email: 'someone@example.com' }), { why: 'details' })
})
test('one viewing of a home for each person, and one home at a time', async () => {
  const email = 'bea@example.com'
  await book(ask('salvador', week[1], '15:00', { email }))
  await refused(book(ask('salvador', week[2], '15:00', { email })), { why: 'already', day: week[1], at: '15:00' })
  await refused(book(ask('graca', week[1], '15:00', { email })), { why: 'clash' })
})
test('only the hours that are open', async () => {
  const sunday = Array.from({ length: 14 }, (_, i) => addDays(lisbonNow().day, i + 1)).find((d) => weekday(d) === 0)
  for (const [d, h] of [[sunday, '10:00'], [week[0], '13:00'], [week[0], '10:30'], [addDays(lisbonNow().day, -1), '10:00'], [addDays(lisbonNow().day, 40), '10:00'], [lisbonNow().day, '00:00']]) await refused(book(ask('salvador', d, h)), { why: 'slot' })
})
test('no viewings for a home that is reserved or gone', async () => {
  await refused(book(ask('flores', week[0], '12:00')), { why: 'closed', status: 'reserved' })
  await refused(book(ask('seculo', week[0], '12:00')), { why: 'closed', status: 'taken' })
})
test('missing details are refused', async () => {
  for (const x of [{ name: ' ' }, { email: 'nope' }, { phone: '12' }, { phone: null }]) await refused(book(ask('salvador', week[3], '10:00', x)), { why: 'details' })
  await refused(book(ask('castle', week[3], '10:00')), { why: 'details' })
})
test('cancelling gives the hour back', async () => {
  const r = ask('garrett', week[2], '16:00'); await book(r)
  assert.equal((await one(null, 'select cancel_viewing($1)', [r.id])).because, 'you')
  assert.equal((await one(null, 'select cancel_viewing($1)', [r.id])).status, 'cancelled')
  await book(ask('dom-pedro', week[2], '16:00'))
  assert.deepEqual((await one(null, 'select my_viewings($1)', [[r.id]])).map((v) => v.status), ['cancelled'])
})
test('letting a home calls off what is still to come', async () => {
  const a = ask('ferreira', week[3], '10:00'), b = ask('ferreira', week[3], '11:00'), other = ask('belem', week[3], '12:00')
  for (const r of [a, b, other]) await book(r)
  assert.equal(await one(agent, `select set_status('ferreira', 'taken')`), 2)
  assert.deepEqual((await one(null, 'select my_viewings($1)', [[a.id, b.id, other.id]])).map((v) => v.because), ['taken', 'taken', null])
  await refused(book(ask('ferreira', week[4], '10:00')), { why: 'closed', status: 'taken' })
})
test('only agents see the diary or change a home', async () => {
  for (const who of [null, stranger]) {
    await assert.rejects(as(who, `select diary('${week[0]}', '${week[4]}')`), /agents only|permission denied/)
    await assert.rejects(as(who, `select set_status('graca', 'taken')`), /agents only|permission denied/)
    await assert.rejects(as(who, 'select * from viewings'), /permission denied/)
    await assert.rejects(as(who, `update homes set price = 1`), /permission denied/)
  }
  assert.ok((await one(agent, `select diary('${week[0]}', '${week[4]}')`)).length > 4)
})
