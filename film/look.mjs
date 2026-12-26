// A quick look at any page. node film/look.mjs <url> <name:hash:width[:full]>...
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
const [url, ...all] = process.argv.slice(2)
mkdirSync('shots', { recursive: true })
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11'] })
await Promise.all(all.map(async (a) => {
  const [name, hash, w = '1440', full] = a.split(':')
  const p = await (await b.newContext({ viewport: { width: +w, height: +w < 700 ? 844 : 900 } })).newPage()
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(name, m.text().slice(0, 300))); p.on('pageerror', (e) => console.log(name, 'error', e.message))
  if (process.env.SEED) await p.addInitScript((s) => Object.assign(localStorage, JSON.parse(s)), process.env.SEED)
  await p.goto(`${url}#/${hash}`); await p.waitForTimeout(+(process.env.WAIT ?? 1400)); await p.screenshot({ path: `shots/${name}.png`, fullPage: !!full })
}))
await b.close()
