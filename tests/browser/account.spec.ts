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

test('sign up, log a set, sign out and back in, then delete it', async ({ page }) => {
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
  await dialog.getByRole('button', { name: 'Log set' }).click()
  await expect(page.getByText('Set logged.')).toBeVisible({ timeout: 20_000 })
  await expect(dialog).toBeHidden()
  const row = page.locator('[data-set]', { hasText: 'E2E deadlift' })
  await expect(row).toContainText('180 kg × 1')

  // The session survives a reload.
  await page.reload()
  await expect(row).toBeVisible()

  // Hold the sign-out request so the loading state can be seen.
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/api/auth/sign-out', async (route) => { await held; await route.continue() })
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('button', { name: 'Signing out…' })).toBeDisabled()
  release()
  await expect(page).toHaveURL(/\/auth\/sign-in$/)
  await page.unroute('**/api/auth/sign-out')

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

  // Alice corrects it, then deletes it.
  await signIn(page, alice)
  await row.getByRole('button', { name: /Edit/ }).click()
  const editDialog = page.getByRole('dialog', { name: 'Edit set' })
  await expect(editDialog.getByLabel('Weight (kg)')).toHaveValue('180')
  await editDialog.getByLabel('Weight (kg)').fill('182.5')
  await editDialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(editDialog).toBeHidden({ timeout: 20_000 })
  await expect(row).toContainText('182.5 kg × 1')

  // Cancelling keeps the set; confirming removes it.
  const confirm = page.getByRole('dialog', { name: 'Delete this set?' })
  await row.getByRole('button', { name: /Delete/ }).click()
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await expect(row).toBeVisible()
  await row.getByRole('button', { name: /Delete/ }).click()
  await confirm.getByRole('button', { name: 'Delete set' }).click()
  await expect(page.getByText('No sets yet.')).toBeVisible({ timeout: 15_000 })
  expect(problems).toEqual([])
})

test('body heatmap: sample, period toggle, tagging new exercises', async ({ page }) => {
  test.setTimeout(120_000)
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  await signIn(page, bob)
  await expect(page).toHaveURL(/\/log$/, { timeout: 20_000 })

  // Bob has no sets, so the card shows the sample log, which needs no tagging.
  const card = page.locator('section[aria-labelledby=muscles]')
  await expect(card.locator('[data-muscle-list] li').first()).toBeVisible()
  await expect(card.locator('[data-untagged]')).toHaveCount(0)
  await card.getByRole('button', { name: 'Last 30 days' }).click()
  await expect(card.getByRole('button', { name: 'Last 30 days' })).toHaveAttribute('aria-pressed', 'true')
  await expect(card.getByText('Sets per muscle, last 30 days')).toBeVisible()

  const dialog = page.getByRole('dialog', { name: 'Log a set' })
  async function log(name: string, muscles?: string[]) {
    await page.getByRole('button', { name: 'Log a set' }).click()
    await dialog.getByLabel('Exercise').fill(name)
    await dialog.getByLabel('Weight (kg)').fill('60')
    await dialog.getByLabel('Reps').fill('5')
    if (muscles) {
      await dialog.getByRole('button', { name: 'Add muscles' }).click()
      const main = dialog.getByRole('group', { name: /Main muscles/ })
      for (const m of muscles) await main.getByText(m, { exact: true }).click()
    }
    await dialog.getByRole('button', { name: 'Log set' }).click()
    await expect(dialog).toBeHidden({ timeout: 20_000 })
  }

  // A built-in name offers no muscle prompt; a new one does.
  await page.getByRole('button', { name: 'Log a set' }).click()
  await dialog.getByLabel('Exercise').fill('Bench press')
  await expect(dialog.locator('[data-muscle-prompt]')).toHaveCount(0)
  await dialog.getByLabel('Exercise').fill('E2E sled push')
  await expect(dialog.locator('[data-muscle-prompt]')).toBeVisible()
  await dialog.getByRole('button', { name: 'Close' }).click()

  await log('E2E sled push', ['Quads'])
  await log('E2E carry')
  await expect(card.locator('[data-muscle=quads]').first()).not.toHaveAttribute('data-level', '0')
  await expect(card.locator('[data-muscle=calves]').first()).toHaveAttribute('data-level', '0')

  // The set logged without muscles is listed as not counted until it is tagged.
  const untagged = card.locator('[data-untagged]')
  await expect(untagged).toContainText('E2E carry')
  await untagged.getByRole('button', { name: /Tag E2E carry/ }).click()
  const tagDialog = page.getByRole('dialog', { name: 'Muscles for E2E carry' })
  await tagDialog.getByRole('group', { name: /Main muscles/ }).getByText('Forearms', { exact: true }).click()
  await tagDialog.getByRole('button', { name: 'Save muscles' }).click()
  await expect(untagged).toHaveCount(0, { timeout: 15_000 })
  await expect(card.locator('[data-muscle=forearms]').first()).not.toHaveAttribute('data-level', '0')

  // Clean up the sets; the tags go with the throwaway account.
  for (const name of ['E2E carry', 'E2E sled push']) {
    await page.locator('[data-set]', { hasText: name }).getByRole('button', { name: /Delete/ }).click()
    await page.getByRole('dialog', { name: 'Delete this set?' }).getByRole('button', { name: 'Delete set' }).click()
    await expect(page.locator('[data-set]', { hasText: name })).toHaveCount(0, { timeout: 15_000 })
  }
  expect(problems).toEqual([])
})
