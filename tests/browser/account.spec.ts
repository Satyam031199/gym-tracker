import { expect, test, type Page } from '@playwright/test'

/**
 * End-to-end check of Neon Auth, Postgres and Object Storage through the real app.
 * Creates two throwaway accounts on @example.com. Their sets are deleted here; remove the accounts afterwards (see the report).
 */
test.skip(({ isMobile }) => isMobile, 'one run is enough: it creates real accounts')
if (process.env.E2E_BASE_URL) test.use({ baseURL: process.env.E2E_BASE_URL })
test.describe.configure({ mode: 'serial' })

const run = Date.now().toString(36)
const alice = { name: 'E2E Alice', email: `e2e-alice-${run}@example.com`, password: `Test-${run}-pass!` }
const bob = { name: 'E2E Bob', email: `e2e-bob-${run}@example.com`, password: `Test-${run}-pass!` }
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', 'base64')

async function signUp(page: Page, u: typeof alice) {
  await page.goto('/auth/sign-up')
  await page.getByLabel('Name').fill(u.name)
  await page.getByLabel('Email').fill(u.email)
  await page.getByLabel('Password').fill(u.password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/log$/, { timeout: 20_000 })
}
async function signIn(page: Page, u: typeof alice, password = u.password) {
  await page.goto('/auth/sign-in')
  await page.getByLabel('Email').fill(u.email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}
async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/auth\/sign-in$/)
}

test('auth API is mounted', async ({ request }) => {
  const res = await request.get('/api/auth/get-session')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('application/json')
})

test('signed-out visitors are sent to sign-in, and the hero stays public', async ({ page }) => {
  await page.goto('/log')
  await expect(page).toHaveURL(/\/auth\/sign-in$/)
  const home = await page.goto('/')
  expect(home?.status()).toBe(200)
  const model = await page.request.get('/models/deadlift.glb')
  expect(model.status()).toBe(200)
})

test('sign up, log a set with a photo, sign out and back in, then delete it', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))

  await signUp(page, alice)
  await expect(page.getByText(alice.email)).toBeVisible()

  // The form opens in a dialog, which closes once the set is saved.
  const dialog = page.getByRole('dialog', { name: 'Log a set' })
  await page.getByRole('button', { name: 'Log a set' }).click()
  await expect(dialog.getByLabel('Exercise')).toBeFocused()
  await dialog.getByLabel('Exercise').fill('E2E deadlift')
  await dialog.getByLabel('Weight (kg)').fill('180')
  await dialog.getByLabel('Reps').fill('1')
  await dialog.getByLabel(/Photo/).setInputFiles({ name: 'bar.png', mimeType: 'image/png', buffer: png })
  await dialog.getByRole('button', { name: 'Log set' }).click()
  await expect(page.getByText('Set logged.')).toBeVisible({ timeout: 20_000 })
  await expect(dialog).toBeHidden()
  const row = page.locator('[data-set]', { hasText: 'E2E deadlift' })
  await expect(row).toContainText('180 kg × 1')

  // The private photo loads through its signed link.
  const img = row.getByRole('img', { name: 'Photo for E2E deadlift' })
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth), { timeout: 15_000 }).toBe(1)
  expect(await img.getAttribute('src')).toMatch(/X-Amz-Signature=/)

  // A file that is not an image is refused, whatever it is called, and the dialog stays open to fix it.
  await page.getByRole('button', { name: 'Log a set' }).click()
  await dialog.getByLabel('Exercise').fill('Bad photo')
  await dialog.getByLabel('Weight (kg)').fill('10')
  await dialog.getByLabel('Reps').fill('1')
  await dialog.getByLabel(/Photo/).setInputFiles({ name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('<svg/>') })
  await dialog.getByRole('button', { name: 'Log set' }).click()
  await expect(dialog.getByText('Photos must be JPEG, PNG or WebP.')).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  // The session survives a reload.
  await page.reload()
  await expect(row).toBeVisible()

  await signOut(page)
  await page.goto('/log')
  await expect(page).toHaveURL(/\/auth\/sign-in$/)

  await signIn(page, alice, 'wrong-password-123')
  await expect(page.locator('form [role=alert]')).toHaveText('Invalid email or password.')

  await signIn(page, alice)
  await expect(page).toHaveURL(/\/log$/)
  await expect(row).toBeVisible()
  await signOut(page)

  // Bob cannot see Alice's set.
  await signUp(page, bob)
  await expect(page.getByText('No sets yet.')).toBeVisible()
  await expect(page.getByText('E2E deadlift')).toHaveCount(0)
  await signOut(page)

  // Alice deletes it.
  await signIn(page, alice)
  await row.getByRole('button', { name: /Delete/ }).click()
  await expect(page.getByText('No sets yet.')).toBeVisible({ timeout: 15_000 })
  expect(problems).toEqual([])
})
