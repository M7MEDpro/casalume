// Walks the whole site once and photographs it. node film/walk.mjs <url> [width]
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
const [url, w = '1440'] = process.argv.slice(2), small = +w < 700
mkdirSync('shots', { recursive: true })
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11'] })
const c = await b.newContext({ viewport: { width: +w, height: small ? 844 : 900 }, hasTouch: small })
const p = await c.newPage(); p.setDefaultTimeout(7000)
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 200))); p.on('pageerror', (e) => console.log('error', e.message))
let n = 0; const snap = async (name, full) => p.screenshot({ path: `shots/w${w}-${String(n++).padStart(2, '0')}-${name}.png`, fullPage: !!full })
await p.goto(`${url}#/homes?for=rent`); await p.waitForTimeout(2600)
if (small) { await p.getByRole('button', { name: 'Map' }).click(); await p.waitForTimeout(2200); await snap('map') }
await p.getByRole('button', { name: 'Draw my area' }).click()
const r = await p.locator('.draws').boundingBox(), cx = r.x + r.width * (small ? 0.72 : 0.84), cy = r.y + r.height * 0.52
const at = (t) => [cx + Math.cos(t) * r.width * (small ? 0.2 : 0.13), cy + Math.sin(t) * r.height * (small ? .1 : 0.13)]
await p.mouse.move(...at(0)); await p.mouse.down(); for (let i = 1; i < 60; i++) { await p.mouse.move(...at(i / 9.6)); if (i === 45) await snap('drawing') } await p.mouse.up(); await p.waitForTimeout(900); await snap('area')
if (small) { await p.waitForTimeout(700); await p.getByRole('button', { name: /^Rua da Graça, / }).click(); await p.waitForTimeout(500); await snap('peek'); await p.locator('.peek a').click() } else { await p.locator('.card').first().hover(); await p.waitForTimeout(400); await snap('hover'); await p.locator('.card .about').first().click() }
await p.waitForTimeout(900); await snap('home')
await p.getByRole('button', { name: /^Photo 1/ }).click(); await p.waitForTimeout(500); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(600); await snap('photos'); await p.keyboard.press('Escape'); await p.waitForTimeout(300)
await p.locator('.days button:not(:disabled)').nth(2).click(); await p.waitForTimeout(400); await p.locator('.hours button:not(:disabled)').nth(1).click(); await p.waitForTimeout(200); await p.locator('.book').scrollIntoViewIfNeeded(); await snap('hour')
await p.locator('.book > .btn').click(); await p.waitForTimeout(400); await p.getByRole('button', { name: 'Book the viewing' }).click(); await p.waitForTimeout(300); await snap('errors')
await p.getByLabel('Your name').fill('Nora Whitfield'); await p.getByLabel('Email').fill('nora@example.com'); await p.getByLabel('Phone').fill('+351 912 345 678'); await p.getByRole('button', { name: 'Book the viewing' }).click()
await p.getByRole('heading', { name: 'You’re booked' }).waitFor(); await p.waitForTimeout(1500); await snap('booked')
await p.getByRole('link', { name: 'My viewings', exact: true }).last().click(); await p.waitForTimeout(1300); await snap('viewings')
await p.getByRole('button', { name: 'Cancel' }).click(); await p.waitForTimeout(300); await snap('sure'); await p.getByRole('button', { name: 'Yes, cancel it' }).click(); await p.waitForTimeout(900); await snap('cancelled')
await p.goto(url + '#/saved'); await p.waitForTimeout(1300); await snap('saved')
await p.goto(url + '#/agent'); await p.waitForTimeout(700); await p.locator('.days button').nth(2).click(); await p.waitForTimeout(500); await snap('diary')
await p.goto(url + '#/agent/homes'); await p.waitForTimeout(500); await p.getByRole('group', { name: /Ferreira/ }).getByRole('button', { name: 'Let' }).click(); await p.waitForTimeout(900); await snap('status')
await b.close()
