import { chromium } from '@playwright/test'
import sharp from 'sharp'
/** Render the fallback stills from the live scene (needs `npm run dev`). Transparent, so one set suits both themes. */
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
await Promise.all(([['desktop', 1600, 900, 1.25], ['tablet', 1200, 900, 1.25], ['mobile', 390, 844, 2]] as const).map(async ([name, width, height, deviceScaleFactor]) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor, reducedMotion: 'reduce' })
  await page.goto('http://localhost:3000/')
  await page.waitForSelector('[data-status="ready"]', { timeout: 20000 })
  await page.addStyleTag({ content: 'header,[data-hero-copy]{display:none!important} html,.studio{background:none!important}' })
  await page.waitForTimeout(1600)
  await sharp(await page.screenshot({ omitBackground: true })).webp({ quality: 94 }).toFile(`public/images/deadlift-${name}.webp`)
}))
await browser.close()
