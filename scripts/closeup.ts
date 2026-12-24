import { chromium } from '@playwright/test'
import sharp from 'sharp'
/** Tight crops at 3x around the hands, head and hips, to inspect skinning. */
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 2 })
await page.goto('http://localhost:3000/')
await page.waitForSelector('[data-status="ready"]', { timeout: 20000 })
await page.addStyleTag({ content: 'header,[data-hero-copy],[data-cue]{display:none!important}' })
await page.waitForTimeout(1200)
const shots: Buffer[] = []
for (const s of [0, 32, 50, 72, 100]) {
  await page.evaluate((y) => scrollTo(0, y), (810 * 3.4 * s) / 100)
  await page.waitForTimeout(900)
  shots.push(await sharp(await page.screenshot({ clip: { x: 700, y: 90, width: 520, height: 690 } })).resize(780).toBuffer())
}
const h = Math.round((690 / 520) * 780)
await sharp({ create: { width: 780 * 5, height: h, channels: 3, background: '#000' } }).composite(shots.map((input, i) => ({ input, left: 780 * i, top: 0 }))).png().toFile('.review/close.png')
await browser.close()
