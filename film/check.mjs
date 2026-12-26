// The things a picture of the happy path misses. node film/check.mjs <url> [step,step]
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
const [url, only] = process.argv.slice(2)
mkdirSync('shots', { recursive: true })
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11'] })
const open = async (hash = '', o = {}, before) => {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o }), p = await c.newPage()
  if (before) await before(c)
  p.setDefaultTimeout(8000)
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ERR_FAILED|Failed to fetch|Reduced Motion/.test(m.text()) && console.log('console:', m.text().slice(0, 200))); p.on('pageerror', (e) => console.log('error:', e.message))
  await p.goto(`${url}#/${hash}`); await p.locator('main h1, main h2').first().waitFor(); await p.waitForTimeout(300); return p
}
const step = async (name, f) => { if (only && !only.split(',').includes(name)) return; try { console.log(name.padEnd(9), (await f()) ?? 'ok') } catch (e) { console.log(name, 'FAILED', e.message.slice(0, 500)) } }
const button = (p, n) => p.getByRole('button', { name: n })
const at = (p) => p.evaluate(() => { const e = document.activeElement; return `${e.tagName}:${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40)}` })
const hour = async (p) => { await p.locator('.hours button:not(:disabled)').first().click(); await p.locator('.book > .btn').click(); await p.waitForTimeout(350) }
const fill = async (p, email = 'nora@example.com') => { await p.getByLabel('Your name').fill('Nora Whitfield'); await p.getByLabel('Email').fill(email); await p.getByLabel('Phone').fill('+351 912 345 678') }
const demo = (p) => p.evaluate(() => JSON.parse(localStorage['casalume-demo'] ?? '{"viewings":[]}'))
await Promise.all([
  step('widths', async () => {
    const all = await Promise.all([[320, 1440], [375, 1280], [600, 1024], [768, 820]].map(async (sizes) => {
      const p = await open('home/salvador'), out = []
      await hour(p); await fill(p); await button(p, 'Book the viewing').click(); await p.getByRole('heading', { name: 'You’re booked' }).waitFor(); await p.keyboard.press('Escape')
      await p.evaluate(() => { localStorage['casalume-saved'] = '["graca","restelo"]' })
      for (const w of sizes) {
        await p.setViewportSize({ width: w, height: 900 })
        for (const h of ['', 'homes?for=rent&has=Balcony&beds=1', 'homes?for=sale&has=Pool', 'home/alto', 'home/janelas', 'home/seculo', 'saved', 'viewings', 'agent', 'agent/homes', 'home/none', 'nowhere']) {
          await p.goto(`${url}#/${h}`); await p.waitForTimeout(150)
          const o = await p.evaluate(() => Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) - document.documentElement.clientWidth); if (o > 0) out.push(`${w}/${h || 'front'}+${o}`)
        }
      }
      return out
    }))
    return all.flat().length ? 'overflows ' + all.flat().join(' ') : 'nothing scrolls sideways, 8 widths, 12 pages'
  }),
  step('book', async () => {
    const p = await open('home/graca'); await p.evaluate(() => scrollTo(0, 200)); await hour(p)
    await button(p, 'Book the viewing').click(); await p.waitForTimeout(200); const first = await at(p), errors = await p.locator('p.error').count()
    await fill(p); await button(p, 'Book the viewing').dblclick(); await p.getByRole('heading', { name: 'You’re booked' }).waitFor(); const n = (await demo(p)).viewings.length, y = await p.evaluate(() => scrollY)
    await p.keyboard.press('Escape'); await p.waitForTimeout(400); const says = await p.locator('.book p').first().textContent()
    return `empty form focuses ${first} with ${errors} errors; double click made ${n}; page stayed at ${y}; card says "${says}"`
  }),
  step('race', async () => {
    const p = await open('home/graca'); await hour(p); await fill(p)
    await p.evaluate(() => { const day = document.querySelector('.days [aria-pressed=true]').getAttribute('aria-label'), at = document.querySelector('.hours [aria-pressed=true]').textContent; const d = new Date(); d.setUTCHours(12); while (!day.startsWith(d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', ''))) d.setUTCDate(d.getUTCDate() + 1); localStorage['casalume-demo'] = JSON.stringify({ viewings: [{ id: 'x', homeId: 'belem', day: d.toISOString().slice(0, 10), at, name: 'A', email: 'a@b.co', phone: '912345678', agent: 'tomas', status: 'booked', because: null }], status: {}, gone: {} }) })
    await button(p, 'Book the viewing').click(); await p.getByRole('alert').waitFor(); const said = await p.getByRole('alert').textContent()
    await p.goto(url + '#/home/ferreira'); await p.waitForTimeout(300); await hour(p); await fill(p); await p.evaluate(() => { const s = JSON.parse(localStorage['casalume-demo']); s.status.ferreira = 'taken'; localStorage['casalume-demo'] = JSON.stringify(s) }); await button(p, 'Book the viewing').click(); await p.waitForTimeout(700)
    return `"${said}" then a home let meanwhile: "${await p.locator('.book').textContent()}"`.slice(0, 260)
  }),
  step('keyboard', async () => {
    const p = await open('homes?for=rent'), seen = []; await p.waitForTimeout(1500)
    for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); await p.waitForTimeout(170); seen.push(await p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e), w = e.closest('.pick') ? getComputedStyle(e.closest('.pick')).boxShadow : ''; return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || /2\.5px/.test(w) ? '' : e.outerHTML.slice(0, 70) })) }
    await p.goto(url + '#/home/salvador'); await p.waitForTimeout(300); await button(p, /^Photo 1/).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); const n = await p.locator('.turns span').textContent(); await p.keyboard.press('Escape'); await p.waitForTimeout(300); const back = await at(p)
    await p.locator('.hours button:not(:disabled)').first().focus(); await p.keyboard.press('Enter'); await p.locator('.book > .btn').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400); const inside = await at(p); for (let i = 0; i < 9; i++) await p.keyboard.press('Tab'); const held = await p.evaluate(() => !!document.activeElement.closest('.dialog')); await p.keyboard.press('Escape'); await p.waitForTimeout(300)
    return `no ring on ${seen.filter(Boolean).length} ${seen.filter(Boolean)[0] ?? ''}; photos ${n}, gives back ${back}; window opens on ${inside}, holds focus ${held}, gives back ${await at(p)}`
  }),
  step('search', async () => {
    const p = await open('homes?for=rent'), h = () => p.locator('h1').textContent()
    await button(p, 'Balcony').click(); await button(p, 'Lift').click(); await p.waitForTimeout(500); const a = await h(), u = p.url().split('#')[1]
    await p.locator('.card .about').first().click(); await p.waitForTimeout(400); await p.goBack(); await p.waitForTimeout(700); const c = await h()
    await p.goto(url + '#/homes?for=rent&ring=-9.136,38.708_-9.127,38.708_-9.127,38.721_-9.136,38.721'); await p.waitForTimeout(700); const r = await h(); await button(p, 'Clear my area').click(); await p.waitForTimeout(500)
    return `${a} at ${u}; after Back ${c}; shared area: ${r}; cleared ${await h()}`
  }),
  step('agent', async () => {
    const p = await open('home/ferreira'); await hour(p); await fill(p); await button(p, 'Book the viewing').click(); await p.getByRole('heading', { name: 'You’re booked' }).waitFor(); await p.keyboard.press('Escape')
    await p.goto(url + '#/agent/homes'); await p.waitForTimeout(400); await p.getByRole('group', { name: /Ferreira/ }).getByRole('button', { name: 'Let' }).click(); await p.getByRole('status').waitFor(); const s = await p.getByRole('status').textContent()
    await p.goto(url + '#/viewings'); await p.waitForTimeout(400); return `${s} The visitor sees: "${await p.locator('.ticket .error').textContent()}"`
  }),
  step('broken', async () => { const p = await open(); await p.evaluate(() => { localStorage['casalume-demo'] = '{no'; localStorage['casalume-saved'] = '{"a":1}'; localStorage['casalume-viewings'] = '7' }); await p.reload(); await p.waitForTimeout(600); return `after broken storage: ${await p.locator('h1').textContent()}` }),
  step('nomap', async () => { const p = await open('homes?for=rent', {}, (c) => c.route(/openfreemap/, (r) => r.abort())); await p.waitForTimeout(1500); return `"${await p.locator('.no-map').textContent()}" and ${await p.locator('.card').count()} homes in the list` }),
  step('calm', async () => { const p = await open('', { reducedMotion: 'reduce' }); await p.goto(url + '#/homes?for=rent'); await p.waitForTimeout(200); await p.locator('.card .about').first().click(); await p.waitForTimeout(120); return `moving after 120 ms, fades aside: ${await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getKeyframes().some((k) => 'transform' in k || 'clipPath' in k || 'height' in k)).length)}` }),
  step('contrast', async () => {
    const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }
    const r = (a, c) => { const [x, y] = [lum(a), lum(c)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
    return [['#16243f', '#fdfdfc'], ['#56627a', '#f0f4fa'], ['#ffffff', '#1c4e9c'], ['#2b2204', '#f7c548'], ['#40350d', '#f7c548'], ['#b8431f', '#f0f4fa'], ['#56627a', '#e4e9f1'], ['#6a758b', '#f0f4fa'], ['#d7e4f7', '#305698'], ['#ffffff', '#6b7690'], ['#b4c8e6', '#143a78'], ['#143a78', '#dbe8f9']].map(([a, c]) => `${a}/${c} ${r(a, c).toFixed(1)}`).join('  ')
  }),
])
await b.close()
