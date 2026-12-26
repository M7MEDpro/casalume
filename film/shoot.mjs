// Films the site one frame at a time on a clock that only moves when told to,
// so the footage is a true 60 frames a second however long a frame takes.
//   npm run dev -- --port 5322 &   node film/shoot.mjs http://localhost:5322/ [set]
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const from = process.argv[2]
const url = 'https://casalume.example/'
const only = process.argv[3]
const out = 'footage'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=d3d11', '--font-render-hinting=none'],
})
const FRAME = 1000 / 60

async function set(name, { width, height, dpr, touch }, play) {
  if (only && only !== name) return
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: !!touch })
  await context.clock.install({ time: new Date('2026-12-28T09:05:00') })
  await context.route(`${url}**`, async (r) => r.fulfill({ response: await r.fetch({ url: r.request().url().replace(url, from) }) }))
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => console.log(name, 'error', e.message))
  let ready = false
  const load = async (hash = '') => {
    ready = false
    await page.goto('about:blank')
    await page.goto(url + hash)
    await page.evaluate((touch) => {
      const c = document.createElement('div')
      c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;pointer-events:none;will-change:transform'
      c.innerHTML = touch
        ? '<div style="width:46px;height:46px;margin:-23px;border-radius:50%;background:#16243f33;border:1.5px solid #16243f88"></div>'
        : '<svg width="30" height="36" viewBox="0 0 30 36" style="filter:drop-shadow(0 3px 5px #0005)"><path d="M3 2v26l7-6 5 11 5-2.4-5-10.6h9z" fill="#16243f" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>'
      document.body.append(c)
      const seen = new Map()
      const over = new WeakSet() // one that fills forwards is still listed once it has ended
      // CSS transitions run on the compositor's own clock. Hold each by hand.
      window.__step = (ms, x, y, on) => {
        for (const a of document.getAnimations()) {
          if (over.has(a)) continue
          if (!seen.has(a)) { a.pause(); seen.set(a, 0) }
          const t = seen.get(a) + ms
          seen.set(a, t)
          const end = a.effect.getComputedTiming().endTime
          if (t >= end) { a.finish(); seen.delete(a); over.add(a) } else a.currentTime = t
        }
        c.style.transform = `translate(${x}px,${y}px)`
        c.style.opacity = on ? 1 : 0
      }
    }, touch)
    ready = true
  }

  let ff = null
  let mouse = [width * 0.6, height * 0.62]
  let on = !touch
  const frame = async () => {
    await page.clock.runFor(FRAME)
    if (ready) await page.evaluate(([ms, x, y, on]) => window.__step(ms, x, y, on), [FRAME, ...mouse, on])
    if (!ff) return
    const jpg = await page.screenshot({ type: 'jpeg', quality: 96 })
    if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r))
  }
  const hold = async (s) => { for (let i = 0; i < Math.round(s * 60); i++) await frame() }
  const roll = async (shot, f) => {
    ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13', '-g', '15', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', `${out}/${name}_${shot}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
    const done = new Promise((r) => ff.once('close', r))
    await f()
    ff.stdin.end()
    ff = null
    await done
    console.log(name, shot)
  }
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
  const glide = async (x, y, s) => {
    const [a, b] = mouse
    const n = Math.round(s * 60)
    for (let i = 1; i <= n; i++) {
      const k = ease(i / n)
      mouse = [a + (x - a) * k, b + (y - b) * k + Math.sin(k * Math.PI) * -14]
      await page.mouse.move(...mouse)
      await frame()
    }
  }
  const mid = async (l) => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2] }
  const press = async (s = 0.08) => { await page.mouse.down(); await hold(s); await page.mouse.up() }
  /** Goes to something and clicks it, or touches it. */
  const click = async (l, s = 0.5) => {
    const p = await mid(l)
    if (touch) { mouse = p; on = true; await page.mouse.move(...p); await hold(0.06); await press(); on = false } else { await glide(...p, s); await press() }
  }
  const type = async (l, text, each = 2) => {
    await l.focus()
    for (const c of text) { await page.keyboard.type(c); for (let i = 0; i < each; i++) await frame() }
  }
  const button = (n, exact) => page.getByRole('button', { name: n, exact })
  try {
    await page.clock.pauseAt(new Date(new Date('2026-12-28T09:05:00').getTime() + 5000))
    await play({ context, page, load, roll, hold, glide, mid, press, click, type, button, at: (x, y) => (mouse = [x, y]), label: (n) => page.getByLabel(n, { exact: true }) })
  } catch (e) { console.log(name, 'FAILED', e.message.slice(0, 500)) }
  await context.close()
}

const wide = { width: 1440, height: 900, dpr: 1.75 }
const phone = { width: 390, height: 844, dpr: 2.5, touch: true }
/** Rolls the page the way a hand does. */
const roam = async (page, hold, by, secs) => { const from = await page.evaluate(() => scrollY), n = Math.round(secs * 60); for (let i = 1; i <= n; i++) { const t = i / n, k = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), from + by * k); await hold(1 / 60) } }
/** Map tiles come from the network, on real time. Give them some, and move the clock so they show. */
const settle = async (page, hold, times = 8) => { for (let i = 0; i < times; i++) { await page.waitForTimeout(260); await hold(0.12) } }
/** A loop drawn by hand: not quite round, and it doesn't quite meet. */
const loop = async (page, { at, hold }, [x, y, w, h], secs) => {
  const spot = (t) => { const a = -2.2 + t * 6.05, r = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.cos(a * 5); return [x + Math.cos(a) * w * r, y + Math.sin(a) * h * r] }
  at(...spot(0)); await page.mouse.move(...spot(0)); await page.mouse.down()
  const n = Math.round(secs * 60)
  for (let i = 1; i <= n; i++) { const p = spot(i / n); at(...p); await page.mouse.move(...p); await hold(1 / 60) }
  await page.mouse.up()
}
const who = async (page) => { await page.getByLabel('Your name').fill('Nora Whitfield'); await page.getByLabel('Email').fill('nora@example.com'); await page.getByLabel('Phone').fill('+351 912 000 418') }

await Promise.all([
  set('map', wide, async (t) => {
    const { page, load, roll, hold, click, button, at, glide } = t
    at(1010, 420); await load('#/homes?for=rent'); await settle(page, hold, 10)
    const r = await page.locator('.map').boundingBox(), ring = [r.x + r.width * 0.845, r.y + r.height * 0.525, 96, 92]
    // Once without the camera, so every tile is already here.
    await button('Draw my area').click(); await loop(page, t, ring, 0.5); await settle(page, hold); await button('Clear my area').click(); await settle(page, hold, 5)
    at(1010, 420)
    await roll('draw', async () => { await hold(0.3); await click(button('Draw my area'), 0.4); await hold(0.15); await glide(ring[0] - 60, ring[1] - 80, 0.35); await loop(page, t, ring, 1.7); await hold(1.7) })
    await roll('pick', async () => { await glide(260, 420, 0.6); await hold(0.5); await click(page.locator('.card .about').first(), 0.35); await hold(1.9) })
  }),
  set('home', wide, async ({ page, load, roll, hold, click, button, at, glide }) => {
    at(700, 500); await load('#/home/salvador'); await settle(page, hold, 3)
    await roll('costs', async () => { await hold(0.3); await roam(page, hold, 640, 1.3); await hold(1.3) })
    await page.evaluate(() => scrollTo({ top: 250, behavior: 'instant' })); await hold(0.3); at(1000, 700)
    await roll('hour', async () => { await click(page.locator('.days button:not(:disabled)').nth(2), 0.4); await hold(0.35); await click(page.locator('.hours button:not(:disabled)').nth(1), 0.4); await hold(0.3); await click(page.locator('.book > .btn'), 0.35); await hold(0.7) })
    await who(page); await hold(0.2)
    await roll('booked', async () => { await click(button('Book the viewing'), 0.4); await hold(3) })
  }),
  set('front', wide, async ({ page, load, roll, hold, at }) => {
    at(1330, 640); await load()
    await roll('front', async () => { await hold(2.2) })
    await load('#/agent'); at(900, 600); await hold(1)
    await roll('diary', async () => { await hold(0.3); const d = await page.locator('.days button').nth(1).boundingBox(); at(d.x + 40, d.y + 60); await page.locator('.days button').nth(1).click(); await hold(0.8); const e = await page.locator('.days button').nth(3).boundingBox(); at(e.x + 40, e.y + 60); await page.locator('.days button').nth(3).click(); await hold(1.2) })
  }),
  set('phone', phone, async (t) => {
    const { page, load, roll, hold, click, button } = t
    await load('#/homes?for=rent'); await hold(0.5); await button('Map').click(); await settle(page, hold, 9)
    const r = await page.locator('.map').boundingBox(), ring = [r.x + r.width * 0.71, r.y + r.height * 0.5, 78, 74]
    await button('Draw my area').click(); await loop(page, t, ring, 0.5); await settle(page, hold); await button('Clear my area').click(); await settle(page, hold, 5)
    await roll('draw', async () => { await click(button('Draw my area')); await hold(0.1); await loop(page, t, ring, 1.2); await hold(1.2); await click(page.getByRole('button', { name: /^Rua da Graça, / })); await hold(1.2) })
    await load('#/home/graca'); await settle(page, hold, 2); await roll('home', async () => { await hold(0.5); await roam(page, hold, 260, 1); await hold(0.5) })
    await page.locator('.hours button:not(:disabled)').nth(1).click(); await page.locator('.book > .btn').click(); await hold(0.5); await who(page); await page.evaluate(() => document.activeElement.blur()); await hold(0.2)
    await roll('booked', async () => { await hold(0.2); await click(button('Book the viewing')); await hold(2.6) })
  }),
])
await browser.close()
