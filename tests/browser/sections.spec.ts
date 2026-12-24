import { expect, test, type Page } from '@playwright/test'
import { site } from '../../src/config/site'

const IDS = ['tracking', 'analytics', 'library', 'progress', 'get-started']

async function open(page: Page) {
  const problems: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()) })
  page.on('pageerror', (e) => problems.push(e.message))
  await page.goto('/')
  // The hero is ready only once React has hydrated, so the sections below respond to input.
  await expect(page.locator('section[data-status="ready"]')).toBeVisible({ timeout: 20_000 })
  return problems
}

function sectionTests() {
  test('each section is reachable and labelled', async ({ page }) => {
    await open(page)
    const { width } = page.viewportSize()!
    for (const id of IDS) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded()
      const heading = page.locator(`#${id}-title`)
      await heading.scrollIntoViewIfNeeded()
      await expect(heading, id).toBeVisible()
      await expect(heading, id).toBeInViewport()
      const box = (await heading.boundingBox())!
      expect(box.x, `${id} heading left edge`).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width, `${id} heading right edge`).toBeLessThanOrEqual(width)
      expect(await heading.evaluate((h) => h.scrollWidth - h.clientWidth), `${id} heading overflow`).toBeLessThanOrEqual(0)
    }
    await expect(page.locator('[data-sample-label]')).toHaveCount(4)
  })

  test('no horizontal scroll', async ({ page }) => {
    await open(page)
    const { width } = page.viewportSize()!
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    // The body clips sideways overflow, so also check that nothing in the sections sticks out and gets cut off.
    const cutOff = await page.evaluate(([ids, w]) => (ids as string[]).flatMap((id) => [...document.querySelectorAll(`#${id} *`)]
      .filter((e) => !e.closest('.sr-only'))
      .filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.left < -0.5 || b.right > (w as number) + 0.5) })
      .map((e) => `#${id} ${e.tagName} ${e.textContent?.slice(0, 40)}`)), [IDS, width] as const)
    expect(cutOff).toEqual([])
  })
}

sectionTests()

for (const [name, width, height] of [['phone on its side', 844, 390], ['iPad on its side', 1024, 768]] as const) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } })
    sectionTests()
  })
}

test('logger adds, ticks and removes', async ({ page }) => {
  await open(page)
  const logger = page.locator('#tracking')
  const rows = logger.getByRole('listitem')
  const kg = logger.getByLabel('Weight (kg)')
  const reps = logger.getByLabel('Reps')
  const alert = logger.getByRole('alert')
  const start = await rows.count()

  await kg.fill('185')
  await reps.fill('1')
  await page.evaluate(() => { (window as unknown as { __marker: boolean }).__marker = true })
  const url = page.url()
  const before = await page.evaluate(() => scrollY)
  await reps.press('Enter')
  await expect(rows).toHaveCount(start + 1)
  await expect(rows.last()).toContainText('185 kg × 1 rep')
  expect(await page.evaluate(() => scrollY)).toBe(before)
  expect(page.url()).toBe(url)
  expect(await page.evaluate(() => (window as unknown as { __marker?: boolean }).__marker)).toBe(true)

  const tick = logger.getByRole('button', { name: `Mark set ${start + 1} done` })
  await expect(tick).toHaveAttribute('aria-pressed', 'false')
  await tick.click()
  await expect(tick).toHaveAttribute('aria-pressed', 'true')
  await logger.getByRole('button', { name: `Remove set ${start + 1}` }).click()
  await expect(rows).toHaveCount(start)
  // The pressed button has gone, so focus moves to the previous row's tick button rather than the page body.
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false)
  await expect(logger.getByRole('button', { name: `Mark set ${start} done` })).toBeFocused()

  await reps.fill('5')
  await reps.press('Enter')
  await expect(alert).not.toBeEmpty()
  await expect(rows).toHaveCount(start)

  // Removing the first row focuses the one that takes its place; removing the last leaves the weight field.
  await logger.getByRole('button', { name: 'Remove set 1', exact: true }).click()
  await expect(logger.getByRole('button', { name: 'Mark set 1 done' })).toBeFocused()
  for (let left = start - 1; left > 0; left--) await logger.getByRole('button', { name: 'Remove set 1', exact: true }).click()
  await expect(rows).toHaveCount(0)
  await expect(kg).toBeFocused()
})

test('library search and empty state', async ({ page }) => {
  await open(page)
  const library = page.locator('#library')
  const search = library.getByLabel('Search exercises')
  const results = library.locator('ul button')
  const detail = library.locator('h3')

  await search.fill('row')
  await expect(results).toHaveText(['Barbell row', 'Seated cable row'])
  await search.fill('  ROW ')
  await expect(results).toHaveText(['Barbell row', 'Seated cable row'])
  await search.fill('zzz')
  await expect(library.getByRole('status')).toContainText('No exercises match')
  await expect(results).toHaveCount(0)
  await expect(detail).toHaveCount(0)

  await search.fill('')
  const muscle = library.getByRole('group', { name: 'Muscle' })
  const all = muscle.getByRole('button', { name: 'All' })
  const chest = muscle.getByRole('button', { name: 'Chest' })
  await expect(all).toHaveAttribute('aria-pressed', 'true')
  await chest.click()
  await expect(chest).toHaveAttribute('aria-pressed', 'true')
  await expect(all).toHaveAttribute('aria-pressed', 'false')

  const fly = results.filter({ hasText: 'Cable fly' })
  await fly.click()
  await expect(fly).toHaveAttribute('aria-current', 'true')
  await expect(library.locator('[aria-current="true"]')).toHaveCount(1)
  await expect(detail).toHaveText('Cable fly')
  // On a phone the panel sits under the list, so it may need scrolling to.
  await detail.scrollIntoViewIfNeeded()
  await expect(detail).toBeInViewport()
})

/** WCAG contrast ratio between two `rgb()` colours. */
function contrast(a: string, b: string) {
  const luminance = (colour: string) => {
    const [r, g, bl] = colour.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

test('dark mode keeps charts visible', async ({ page }) => {
  await open(page)
  await page.evaluate(() => localStorage.setItem('theme', 'dark'))
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const chart = page.locator('[data-chart="strength"]')
  await chart.scrollIntoViewIfNeeded()
  const colour = await chart.evaluate((e) => getComputedStyle(e).color)
  expect(colour).not.toBe(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor))
  // Lines and axis text sit on a card, so check they stand out from that too.
  for (const name of ['strength', 'volume', 'records']) {
    const c = await page.locator(`[data-chart="${name}"]`).evaluate((svg) => ({
      line: getComputedStyle(svg).color,
      text: getComputedStyle(svg.querySelector('text')!).fill,
      card: getComputedStyle(svg.closest('.bg-chalk')!).backgroundColor,
    }))
    expect(contrast(c.line, c.card), `${name} lines`).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c.text, c.card), `${name} axis text`).toBeGreaterThanOrEqual(4.5)
  }
})

test('reduced motion shows sections without animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const reveals = await page.locator('.reveal').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return [s.animationName, s.opacity] }))
  expect(reveals).toEqual(IDS.map(() => ['none', '1']))
})

test('no console errors', async ({ page }) => {
  const problems = await open(page)
  for (const id of IDS) {
    await page.locator(`#${id}-title`).scrollIntoViewIfNeeded()
    await expect(page.locator(`#${id}-title`)).toBeInViewport()
  }
  await expect(page.locator('#get-started').getByRole('link', { name: 'Start tracking' })).toHaveAttribute('href', site.ctaHref)
  await expect(page.getByRole('contentinfo')).toContainText(site.name)
  expect(problems).toEqual([])
})
