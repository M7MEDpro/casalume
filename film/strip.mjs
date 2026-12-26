// Frames of one movement, side by side, to look at slowly. node film/strip.mjs <url>
import { chromium } from 'playwright-core'
const url = process.argv[2]
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11'] })
const strips = {
  front: ['', async (p) => { await p.goto('about:blank'); await p.goto(url); return async () => {} }, 130],
  draw: ['homes?for=rent', async (p) => { await p.getByRole('button', { name: 'Draw my area' }).click(); const r = await p.locator('.draws').boundingBox(), at = (t) => [r.x + r.width * 0.8 + Math.cos(t) * 90, r.y + r.height * 0.52 + Math.sin(t) * 110]; await p.mouse.move(...at(0)); await p.mouse.down(); for (let i = 1; i < 62; i++) await p.mouse.move(...at(i / 10)); return async (i) => { if (i === 1) await p.mouse.up() } }, 90],
  open: ['homes?for=rent', async (p) => async (i) => { if (i === 0) await p.locator('.card .about').nth(1).click() }, 60],
  book: ['home/salvador', async (p) => { await p.locator('.days button:not(:disabled)').nth(1).click(); return async (i) => { if (i === 3) await p.locator('.hours button:not(:disabled)').first().click(); if (i === 4) await p.locator('.book > .btn').click(); if (i === 7) { await p.getByLabel('Your name').fill('Nora Whitfield'); await p.getByLabel('Email').fill('n@example.com'); await p.getByLabel('Phone').fill('912345678'); await p.getByRole('button', { name: 'Book the viewing' }).click() } } }, 70],
  ticket: ['home/graca', async (p) => { const run = (n) => p.clock.runFor(n); await p.locator('.hours button:not(:disabled)').first().click(); await run(300); await p.locator('.book > .btn').click(); await run(600); await p.getByLabel('Your name').fill('Nora Whitfield'); await p.getByLabel('Email').fill('n@example.com'); await p.getByLabel('Phone').fill('912345678'); await p.getByRole('button', { name: 'Book the viewing' }).click(); return async () => {} }, 130],
}
await Promise.all(Object.entries(strips).map(async ([name, [hash, f, gap]]) => {
  const p = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage()
  await p.goto(`${url}#/${hash}`); await p.waitForTimeout(2600)
  await p.clock.install(); await p.clock.pauseAt(Date.now() + 1000)
  const act = await f(p)
  const step = (ms) => p.evaluate((ms) => { const m = (window.__seen ??= new Map()); for (const a of document.getAnimations()) { if (!m.has(a)) { a.pause(); m.set(a, 0) } const t = m.get(a) + ms, end = a.effect.getComputedTiming().endTime; m.set(a, t); if (t >= end) { if (a.playState !== 'finished') a.finish() } else a.currentTime = t } }, ms)
  const run = async (ms) => { for (let t = 0; t < ms; t += 16.67) { await p.clock.runFor(16.67); await step(16.67) } }
  for (let i = 0; i < 10; i++) { await act(i); await run(gap); await p.screenshot({ path: `shots/${name}${i}.png` }) }
}))
await b.close()
