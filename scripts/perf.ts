import { chromium } from '@playwright/test'
/** Frame times while scrolling the whole lift over six seconds. Run alone for reliable numbers. */
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=60,60'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
await page.addInitScript('globalThis.__name = (f) => f')
const t0 = Date.now()
await page.goto('http://localhost:3000/')
await page.waitForSelector('[data-status="ready"]', { timeout: 20000 })
const ready = Date.now() - t0
await page.waitForTimeout(1500)
const r = await page.evaluate(async () => {
  const gl = document.createElement('canvas').getContext('webgl2')!
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'
  const w = window as any, f0 = w.__frames, end = innerHeight * 3.4, dts: number[] = []
  await new Promise<void>((done) => {
    const start = performance.now(); let last = start
    const step = (n: number) => { dts.push(n - last); last = n; const p = (n - start) / 6000; scrollTo(0, end * Math.min(1, p)); p < 1 ? requestAnimationFrame(step) : done() }
    requestAnimationFrame(step)
  })
  dts.shift(); dts.sort((a, b) => a - b)
  const q = (x: number) => +dts[Math.floor(dts.length * x)].toFixed(1)
  return { gpu, frames: dts.length, drawn: w.__frames - f0, avgFps: +(1000 / (dts.reduce((a, b) => a + b, 0) / dts.length)).toFixed(1), medianMs: q(0.5), p95Ms: q(0.95), worstMs: q(0.999) }
})
console.log(JSON.stringify({ readyMs: ready, ...r }, null, 1))
await browser.close()
