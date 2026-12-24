import { chromium } from '@playwright/test'
/** Screenshot the live page at given lift percentages: tsx scripts/shoot.ts <desktop|mobile> 0 20 40 … */
const [mode, ...stops] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
const page = await browser.newPage(mode === 'mobile' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 810 } })
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(`[${m.type()}]`, m.text().slice(0, 300)) })
page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 400)))
await page.goto('http://localhost:3000/')
await page.waitForSelector('[data-status="ready"]', { timeout: 20000 })
await page.waitForTimeout(1200)
const range = await page.evaluate(() => innerHeight * 3.4)
for (const s of stops) {
  await page.evaluate((y) => scrollTo(0, y), (range * Number(s)) / 100)
  await page.waitForTimeout(900)
  await page.screenshot({ path: `.review/${mode}-${s.padStart(3, '0')}.png` })
}
console.log(mode, JSON.stringify(await page.evaluate(() => (window as any).__lift)))
await browser.close()
