import { expect, test, type Page } from '@playwright/test'

type Lift = { p: number; bar: number[]; hand: number[]; foot: number[]; head: number[] }
const lift = (page: Page) => page.evaluate(() => (window as unknown as { __lift: Lift }).__lift)
const pinLength = (page: Page) => page.evaluate(() => document.querySelector('.pin-spacer')!.getBoundingClientRect().height - innerHeight)

async function open(page: Page) {
  const problems: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()) })
  page.on('pageerror', (e) => problems.push(e.message))
  await page.goto('/')
  await expect(page.locator('section[data-status="ready"]')).toBeVisible({ timeout: 20_000 })
  await expect.poll(() => lift(page)).toBeTruthy()
  return problems
}
/** Scroll to a fraction of the lift and wait for the smoothing to settle there. */
async function to(page: Page, p: number) {
  const len = await pinLength(page)
  await page.evaluate((y) => scrollTo(0, y), Math.round(len * p))
  await expect.poll(async () => Math.abs((await lift(page)).p - p), { timeout: 5000 }).toBeLessThan(0.002)
  return lift(page)
}

test('scrolling back up retraces the same lift', async ({ page }) => {
  const problems = await open(page)
  const stops = [0.2, 0.45, 0.6, 0.8, 1]
  const down: Lift[] = []
  for (const s of stops) down.push(await to(page, s))
  for (let i = stops.length - 1; i >= 0; i--) {
    const up = await to(page, stops[i])
    for (const k of ['bar', 'hand', 'foot', 'head'] as const) up[k].forEach((v, a) => expect(Math.abs(v - down[i][k][a]), `${k} at ${stops[i]}`).toBeLessThan(0.01))
  }
  expect(down[4].bar[1]).toBeGreaterThan(0.75)
  const start = await to(page, 0)
  expect(start.bar[1]).toBeCloseTo(0.225, 3)
  expect(problems).toEqual([])
})

test('the first wheel notch visibly moves the athlete', async ({ page, isMobile }) => {
  test.skip(isMobile, 'wheel input is desktop only')
  await open(page)
  const before = await lift(page)
  await page.mouse.move(700, 400)
  await page.mouse.wheel(0, 100)
  await expect.poll(async () => Math.hypot(...(await lift(page)).head.map((v, i) => v - before.head[i])), { timeout: 2000 }).toBeGreaterThan(0.03)
})

test('stays pinned during the lift, then releases without a jump', async ({ page }) => {
  await open(page)
  const top = () => page.evaluate(() => document.querySelector('section[data-status]')!.getBoundingClientRect().top)
  await to(page, 0.5)
  expect(Math.abs(await top())).toBeLessThan(1.5)
  const len = await pinLength(page)
  // Step through the release point: the hero must hold still, then move exactly with the scroll.
  // The page may end at the release (nothing below the hero), so stop where scrolling stops.
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  for (let d = -40; d <= 200 && len + d <= max; d += d < 40 ? 10 : 80) {
    await page.evaluate((y) => scrollTo(0, y), len + d)
    await expect.poll(async () => Math.abs((await top()) + Math.max(0, d)), { message: `offset ${d}px from release`, timeout: 2000 }).toBeLessThan(1.5)
  }
  // Smoothing may still be catching up; it must finish at lockout.
  await expect.poll(async () => (await lift(page)).bar[1], { timeout: 3000 }).toBeGreaterThan(0.75)
})

test('keeps its place when the window is resized', async ({ page }) => {
  await open(page)
  await to(page, 0.6)
  const v = page.viewportSize()!
  await page.setViewportSize({ width: v.width - 60, height: v.height })
  await page.waitForTimeout(900)
  expect(Math.abs((await lift(page)).p - 0.6)).toBeLessThan(0.03)
})

test('scrolling does not re-render React, and drawing stops when scrolling stops', async ({ page }) => {
  await open(page)
  await page.waitForTimeout(1200)
  const read = () => page.evaluate(() => { const w = window as unknown as { __renders: number; __frames: number }; return [w.__renders, w.__frames] })
  const [renders, frames] = await read()
  await to(page, 0.7)
  const [renders2, frames2] = await read()
  expect(renders2).toBe(renders)
  expect(frames2).toBeGreaterThan(frames)
  await page.waitForTimeout(800)
  const settled = (await read())[1]
  await page.waitForTimeout(600)
  expect((await read())[1]).toBe(settled)
})

test('reduced motion shows the finished lift without pinning', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  expect((await lift(page)).p).toBe(1)
  await expect(page.locator('.pin-spacer')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('shows the still image when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return /webgl/.test(type) ? null : (real as (...a: unknown[]) => unknown).call(this, type, ...rest)
    } as typeof real
  })
  await page.goto('/')
  const img = page.getByTestId('scene-fallback').locator('img')
  await expect(img).toBeVisible()
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300)
  await expect(page.locator('.pin-spacer')).toHaveCount(0)
})

test('shows the still image when the model fails to download', async ({ page }) => {
  await page.route('**/deadlift.glb', (r) => r.abort())
  await page.goto('/')
  await expect(page.getByTestId('scene-fallback').locator('img')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('.pin-spacer')).toHaveCount(0)
})

test('cleans up its scroll trigger when you leave the page', async ({ page }) => {
  await open(page)
  const n = () => page.evaluate(() => (window as unknown as { __triggers: () => number }).__triggers())
  expect(await n()).toBe(1)
  // Navigate inside the app. A full page load would also clear the trigger, so the marker proves there wasn't one.
  await page.evaluate(() => {
    const w = window as unknown as { __marker: boolean; next: { router: { push: (url: string) => void } } }
    w.__marker = true
    w.next.router.push('/blank')
  })
  await expect(page.getByText('Blank page for tests.')).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('section[data-status]')).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as { __marker?: boolean }).__marker)).toBe(true)
  expect(await n()).toBe(0)
})

test('one message is on screen at every stage of the lift, in both directions', async ({ page }) => {
  await open(page)
  const headings = ['Train Smarter. Track Everything.', 'Know your numbers.', 'Make every rep count.', '180 kg. One rep. Logged.']
  const stops = [[0, 0], [0.25, 1], [0.38, 1], [0.6, 2], [0.75, 2], [0.95, 3], [0.6, 2], [0.25, 1], [0, 0]]
  for (const [p, shown] of stops) {
    await to(page, p)
    for (const [i, name] of headings.entries()) await expect(page.getByRole('heading', { name }), `${name} at ${p}`).toHaveCount(i === shown ? 1 : 0)
  }
})

for (const [name, width, height] of [['phone on its side', 844, 390], ['iPad on its side', 1024, 768], ['laptop', 1440, 810]] as const) {
  test(`${name}: nothing is cut off and text stays clear of the barbell`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    for (const p of [0, 0.25, 0.6, 1]) {
      await to(page, p)
      const { left, right, bottom } = await barbellBox(page)
      expect(right, `bar right edge at ${p}`).toBeLessThanOrEqual(width)
      expect(bottom, `plates at ${p}`).toBeLessThanOrEqual(height)
      const text = await page.evaluate(() => [...document.querySelectorAll('section[data-status] :is(h1,h2),[data-hero-copy] *,[data-stage] *')]
        .filter((e) => getComputedStyle(e).visibility === 'visible' && e.tagName !== 'BR')
        .map((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return { right: b.right, top: b.top, bottom: b.bottom } }))
      expect(text.length).toBeGreaterThan(0)
      for (const t of text) {
        expect(t.right, `text right edge at ${p}`).toBeLessThan(left)
        expect(t.top).toBeGreaterThan(0)
        expect(t.bottom).toBeLessThan(height)
      }
    }
  })
}

// Heights are what Safari leaves for the page once its toolbars are showing, not the full screen DevTools uses.
for (const [name, width, height] of [['iPhone 15 in Safari', 393, 659], ['iPhone SE in Safari', 375, 553], ['iPhone 15 full screen', 393, 852], ['iPhone 15 Pro Max in Safari', 430, 739]] as const) {
  test(`${name}: the athlete stays between the header and the text`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    const header = await page.evaluate(() => document.querySelector('section[data-status] header')!.getBoundingClientRect().bottom)
    for (const p of [0, 0.25, 0.6, 1]) {
      await to(page, p)
      const { left, right, bottom } = await barbellBox(page)
      expect(left, `bar left edge at ${p}`).toBeGreaterThanOrEqual(0)
      expect(right, `bar right edge at ${p}`).toBeLessThanOrEqual(width)
      expect(await headY(page), `head at ${p}`).toBeGreaterThan(header)
      const textTop = await page.evaluate(() => Math.min(...[...document.querySelectorAll('[data-hero-copy] *,[data-stage] *')]
        .filter((e) => getComputedStyle(e).visibility === 'visible' && e.tagName !== 'BR')
        .map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().top })))
      expect(bottom, `plates at ${p}`).toBeLessThan(textTop)
    }
  })
}

/** Screen-space height of the athlete's head bone. */
function headY(page: Page) {
  return page.evaluate(() => {
    const w = window as any
    const cam = w.__camera
    cam.updateMatrixWorld()
    const v = w.__scene.getObjectByName('Bip01_Head').getWorldPosition(cam.position.clone()).project(cam)
    return ((1 - v.y) / 2) * innerHeight
  })
}

/** Screen-space bounds of the rendered barbell. */
function barbellBox(page: Page) {
  return page.evaluate(() => {
    const w = window as any
    const cam = w.__camera, bar = w.__scene.getObjectByName('Barbell')
    cam.updateMatrixWorld()
    const v = cam.position.clone(), box = { left: Infinity, right: -Infinity, bottom: -Infinity }
    bar.traverse((o: any) => {
      const pos = o.geometry?.attributes.position
      if (!pos) return
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).project(cam)
        const x = ((v.x + 1) / 2) * innerWidth, y = ((1 - v.y) / 2) * innerHeight
        box.left = Math.min(box.left, x); box.right = Math.max(box.right, x); box.bottom = Math.max(box.bottom, y)
      }
    })
    return box
  })
}

test('dark mode switches mid-lift without losing the pose or message, and is remembered', async ({ page }) => {
  const problems = await open(page)
  const backdrop = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
  const toggle = page.getByRole('switch', { name: 'Dark mode' })
  await expect(toggle).not.toBeChecked()
  const light = await backdrop()
  await to(page, 0.6)
  // Let the scroll smoothing finish, so any movement after this is caused by the switch.
  let last = -1
  await expect.poll(async () => { const { p } = await lift(page), still = p === last; last = p; return still }, { intervals: [250] }).toBe(true)
  const before = await lift(page)
  await toggle.click()
  await expect(toggle).toBeChecked()
  expect(await backdrop()).not.toBe(light)
  await expect(page.getByRole('heading', { name: 'Make every rep count.' })).toBeVisible()
  expect((await lift(page)).bar[1]).toBeCloseTo(before.bar[1], 3)
  await page.reload()
  await expect(toggle).toBeChecked()
  await toggle.click()
  expect(await backdrop()).toBe(light)
  expect(problems).toEqual([])
})
