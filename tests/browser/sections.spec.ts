import { expect, test, type Page } from '@playwright/test'

// Each auth page shows one sample section beside the form on wide screens, and only the form below that.
const PAGES = [['/auth/sign-in', 'analytics'], ['/auth/sign-up', 'progress']] as const

async function open(page: Page, path: string) {
  const problems: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()) })
  page.on('pageerror', (e) => problems.push(e.message))
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  return problems
}

test.describe('wide screen', () => {
  test.use({ viewport: { width: 1920, height: 1080 } })

  for (const [path, id] of PAGES) {
    test(`${path} shows its section with no page scrollbar`, async ({ page }) => {
      const problems = await open(page, path)
      await expect(page.locator(`#${id}-title`)).toBeInViewport()
      await expect(page.locator('section')).toHaveCount(1)
      await expect(page.locator('[data-sample-label]')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      expect(problems).toEqual([])
    })
  }

  test('reduced motion shows the section without animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, '/auth/sign-in')
    const reveal = await page.locator('.reveal').evaluate((e) => { const s = getComputedStyle(e); return [s.animationName, s.opacity] })
    expect(reveal).toEqual(['none', '1'])
  })

  test('dark mode keeps charts visible', async ({ page }) => {
    await open(page, '/auth/sign-in')
    await page.evaluate(() => localStorage.setItem('theme', 'dark'))
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    // Lines and axis text sit on a card, so check they stand out from that.
    for (const name of ['strength', 'volume']) {
      const c = await page.locator(`[data-chart="${name}"]`).evaluate((svg) => ({
        line: getComputedStyle(svg).color,
        text: getComputedStyle(svg.querySelector('text')!).fill,
        card: getComputedStyle(svg.closest('.bg-chalk')!).backgroundColor,
      }))
      expect(contrast(c.line, c.card), `${name} lines`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(c.text, c.card), `${name} axis text`).toBeGreaterThanOrEqual(4.5)
    }
  })
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  for (const [path] of PAGES) {
    test(`${path} shows only the form`, async ({ page }) => {
      const problems = await open(page, path)
      await expect(page.locator('section')).toBeHidden()
      await expect(page.getByLabel('Email')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      expect(problems).toEqual([])
    })
  }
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
